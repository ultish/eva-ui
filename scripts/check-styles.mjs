#!/usr/bin/env node
// Compares computed styles of the local Eva reference CSS with the compiled
// demo CSS. No Ember app, no request to www.ff.bio. Each headless Chrome holds two
// iframes, so each side has its own :root and the stylesheets cannot leak.
//
//   pnpm check:styles [component ...] [--update] [--deadline <seconds>] [--serial]
//
// The themes are read at once, one Chrome each; --serial (or EVA_SERIAL=1) reads
// them one at a time. The run stops after a limit that grows with the number of
// components and is longer when serial (style-limit.mjs); --deadline replaces it.
//
// The accepted reading is fixtures/style/oracle/<component>.json. A drift
// exits 1. --update rewrites the oracle after an intentional change.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { eachTheme, serial } from './themes.mjs';
import { styleCheckLimit } from './style-limit.mjs';
import { reportsGap } from './gap-props.mjs';
import { COMPONENTS, THEMES, fixtureHtml } from '../fixtures/style/parts.mjs';
import { holdAwake } from './awake.mjs';

holdAwake();

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DEMO = path.join(ROOT, 'demo-app');
const BUILD = path.join(DEMO, '.style-check');
const ORACLE = path.join(ROOT, 'fixtures/style/oracle');
const REFERENCE = path.join(ROOT, 'reference/evangelion-react/styles');
const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: '390', width: 390, height: 844, isMobile: true, hasTouch: true },
];
// Used values. Width and height are left out: glyph advances differ by OS.
const PROPS = [
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
  'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle',
  'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
  'borderRadius', 'backgroundColor', 'color', 'fontFamily', 'fontSize',
  'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'opacity',
  'boxShadow', 'minHeight', 'touchAction', 'transitionProperty',
  'transitionDuration', 'cursor', 'whiteSpace', 'rowGap', 'columnGap', 'userSelect',
];
const REDUCED = ['animationName', 'animationDuration', 'transitionDuration'];
/* source(none) plus an explicit @source: daisyUI only emits a component when
 * its class appears in a scanned file. parts.mjs is that file. Scanning the
 * Ember app as well would compile every gallery utility for no gain. */
const ENTRY = `@import "tailwindcss" source(none);
@source "../../fixtures/style";
@plugin "daisyui";
@import "eva-daisyui";
`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    update: { type: 'boolean', default: false },
    deadline: { type: 'string' },
    serial: { type: 'boolean', default: false },
  },
});
const names = positionals.length ? positionals : COMPONENTS.map((c) => c.name);
const unknown = names.filter((name) => !COMPONENTS.some((c) => c.name === name));
const given = values.deadline === undefined ? undefined : Number(values.deadline);
if (unknown.length || (given !== undefined && !(given > 0))) {
  console.error(
    `usage: pnpm check:styles [component ...] [--update] [--deadline <seconds>] [--serial]\ncomponents: ${COMPONENTS.map((c) => c.name).join(', ')}`,
  );
  process.exit(2);
}
const selected = COMPONENTS.filter((c) => names.includes(c.name));

function normalize(prop, value) {
  if (prop.startsWith('attr.')) return value;
  let text = String(value).trim().replace(/\s+/g, ' ');
  if (prop === 'fontFamily') {
    const parts = text
      .split(',')
      .map((part) => part.trim().replace(/^["']|["']$/g, '').toLowerCase());
    const seen = new Set();
    const unique = [];
    for (const part of parts) {
      if (seen.has(part)) break;
      seen.add(part);
      unique.push(part);
    }
    return unique.join(', ');
  }
  text = text.replace(
    /(?:rgba?|color|lab|lch|oklab|oklch)\([^)]*\)/gi,
    canonColor,
  );
  text = text.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 1000) / 1000));
  text = text.replace(/\b0px\b/g, '0');
  if (prop === 'boxShadow') return visibleShadow(text);
  return text;
}

/** Drops shadow layers that paint nothing. daisyUI keeps a transparent inset
 *  layer so a later comma-combined shadow stays valid; Eva writes `none`. */
function visibleShadow(value) {
  if (value === 'none') return 'none';
  const layers = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (char === '(') depth++;
    else if (char === ')') depth--;
    else if (char === ',' && depth === 0) {
      layers.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  layers.push(value.slice(start).trim());
  const visible = layers.filter((layer) => {
    // color() is what color-mix() computes to
    const colors = layer.match(/(?:rgba?|color|oklab|oklch|lab|lch)\([^)]*\)|transparent/gi) ?? [];
    return colors.some((color) => color !== 'transparent' && !/(?:, | \/ )0\)$/.test(color));
  });
  return visible.length ? visible.join(', ') : 'none';
}

function canonColor(raw) {
  const name = raw.slice(0, raw.indexOf('(')).toLowerCase();
  let body = raw.slice(raw.indexOf('(') + 1, -1).trim();
  let alpha;
  const slash = body.indexOf('/');
  if (slash !== -1) {
    alpha = body.slice(slash + 1).trim();
    body = body.slice(0, slash).trim();
  }
  const parts = body.includes(',')
    ? body.split(',').map((part) => part.trim())
    : body.split(/\s+/);
  if ((name === 'rgb' || name === 'rgba') && parts.length >= 3) {
    if (parts.length === 4 && alpha == null) alpha = parts.pop();
    const [r, g, b] = parts.slice(0, 3).map((n) => String(Math.round(Number(n))));
    if (alpha == null || alpha === '1' || alpha === '100%') return `rgb(${r}, ${g}, ${b})`;
    const a = alpha.endsWith('%') ? Number(alpha.slice(0, -1)) / 100 : Number(alpha);
    return `rgba(${r}, ${g}, ${b}, ${Math.round(a * 1000) / 1000})`;
  }
  return raw.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 1000) / 1000));
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, stable(value[key])]),
    );
  }
  return value;
}

function flatten(oracle, actual, trail, out) {
  const left = oracle ?? null;
  const right = actual ?? null;
  if (left === null || right === null || typeof left !== 'object') {
    if (left !== right) out.push({ path: trail.join(' '), oracle: left, actual: right });
    return;
  }
  for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
    flatten(left[key], right[key], trail.concat(key), out);
  }
}

const pressable = selected.filter((component) => component.parts.some((part) => part.press || part.states));

function documents(cssName) {
  const meta = Object.fromEntries(
    selected.map((c) => [
      c.name,
      Object.fromEntries(
        c.parts.map(({ part, pseudo, props, shadow, focus, referenceFrom, states }) => [part, { pseudo, props, shadow, focus, referenceFrom, states }]),
      ),
    ]),
  );
  const syncCSS = selected.some(({ name }) => ['sync-block', 'offset-strips', 'scope', 'phase-plot', 'stat-tile', 'status-plate'].includes(name))
    ? '<link rel="stylesheet" href="/reference/evangelion-sync.css">'
    : '';
  const topoCSS = selected.some(({ name }) => name === 'topo-map')
    ? '<link rel="stylesheet" href="/reference/evangelion-topo-map.css">'
    : '';
  const flowCSS = selected.some(({ name }) => name === 'flow')
    ? '<link rel="stylesheet" href="/reference/evangelion-flow.css">'
    : '';
  const sysmapCSS = selected.some(({ name }) => name === 'system-map')
    ? '<link rel="stylesheet" href="/reference/evangelion-system-map.css">'
    : '';
  const hexCSS = selected.some(({ name }) => name === 'hex-field')
    ? '<link rel="stylesheet" href="/reference/evangelion-hex-field.css">'
    : '';
  const waveCSS = selected.some(({ name }) => name === 'waveform')
    ? '<link rel="stylesheet" href="/reference/evangelion-waveform.css">'
    : '';
  const chartCSS = selected.some(({ name }) => ['area-chart', 'bar-chart', 'line-chart'].includes(name))
    ? '<link rel="stylesheet" href="/reference/evangelion-area-chart.css">\n<link rel="stylesheet" href="/reference/evangelion-charts.css">'
    : '';
  const spec = JSON.stringify({ themes: THEMES, meta });
  const group = (list, side) =>
    list
      .map(
        (component) =>
          `<div data-component="${component.name}">${fixtureHtml(component, side)}</div>`,
      )
      .join('');
  const shell = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">`;
  // One pair of fixture pages and the parent that drives them.
  const build = (list, prefix) => ({
    [`/${prefix}reference.html`]: `${shell}
<link rel="stylesheet" href="/faces.css">
<link rel="stylesheet" href="/reference/fonts.css">
<link rel="stylesheet" href="/reference/evangelion.css">
<link rel="stylesheet" href="/reference/evangelion-themes.css">
<link rel="stylesheet" href="/reference/evangelion-meter.css">
<link rel="stylesheet" href="/reference/evangelion-alert-flash.css">
<link rel="stylesheet" href="/reference/evangelion-emergency.css">
<link rel="stylesheet" href="/reference/evangelion-connectors.css">
${syncCSS}
${topoCSS}
${flowCSS}
${hexCSS}
${sysmapCSS}
${waveCSS}
${chartCSS}
<body><div class="eva-root"><div class="eu-shell" id="shell">${group(list, 'reference')}</div></div>`,
    [`/${prefix}demo.html`]: `${shell}
<link rel="stylesheet" href="/assets/${cssName}">
<body><div id="theme">${group(list, 'demo')}</div>`,
    [`/${prefix}`]: `${shell}
<title>style check</title>
<style>html, body { margin: 0; } iframe { display: block; width: 100%; height: 480px; border: 0; }</style>
<iframe id="reference" src="/${prefix}reference.html"></iframe>
<iframe id="demo" src="/${prefix}demo.html"></iframe>
<script type="module">
try {
const SPEC = ${spec};
const frames = { reference: document.getElementById('reference'), demo: document.getElementById('demo') };
await Promise.all(Object.values(frames).map((frame) => new Promise((resolve) => {
  const ready = () => {
    const doc = frame.contentDocument;
    if (doc && doc.readyState === 'complete' && doc.URL.includes('.html')) resolve();
  };
  frame.addEventListener('load', ready);
  ready();
})));
await Promise.all(Object.values(frames).map((frame) => frame.contentDocument.fonts.ready));
const doc = (side) => frames[side].contentDocument;

async function applyTheme(id, width) {
  const theme = SPEC.themes.find((item) => item.id === id);
  const shell = doc('reference').getElementById('shell');
  shell.dataset.theme = theme.reference;
  shell.toggleAttribute('data-fui', theme.fui);
  doc('demo').getElementById('theme').dataset.theme = id;
  for (const side of ['reference', 'demo']) {
    for (const fixture of doc(side).querySelectorAll('[data-style-layout]')) {
      const template = [...fixture.querySelectorAll('template')].find((candidate) =>
        candidate.dataset.styleViewport === width &&
        (!candidate.dataset.styleThemes || candidate.dataset.styleThemes.split(' ').includes(theme.reference)),
      );
      const output = fixture.querySelector('[data-style-output]');
      output.replaceChildren(...(template ? [template.content.cloneNode(true)] : []));
    }
  }
  // A theme brings faces the page has not loaded yet, and fonts.ready settles
  // at once until a layout has asked for them. Text sizes read before that are
  // the fallback font's.
  await Promise.all(Object.keys(frames).map((side) => {
    doc(side).body.getBoundingClientRect();
    return doc(side).fonts.ready;
  }));
}
function stylesOf(props) {
  const out = {};
  for (const side of ['reference', 'demo']) {
    const view = frames[side].contentWindow;
    for (const el of doc(side).querySelectorAll('[data-part]')) {
      const component = el.closest('[data-component]').dataset.component;
      for (const part of el.dataset.part.split(' ')) {
        const { pseudo, props: extra = [], referenceFrom } = SPEC.meta[component][part];
        const style = view.getComputedStyle(el, pseudo?.[side]);
        const inner = side === 'reference' && referenceFrom;
        const styleFor = (prop) => inner && inner.props.includes(prop)
          ? view.getComputedStyle(el.querySelector(inner.selector))
          : style;
        out[component] ??= {};
        out[component][part] ??= {};
        if (out[component][part][side]) throw new Error('duplicate marker: ' + component + ' ' + part + ' ' + side);
        out[component][part][side] = Object.fromEntries(
          [...props, ...extra].map((prop) => [
            prop,
            // the border box: the reference pages have no box-sizing reset
            prop.startsWith('attr.') ? el.getAttribute(prop.slice(5)) :
              prop === 'boxHeight' ? el.offsetHeight + 'px' : styleFor(prop)[prop],
          ]),
        );
      }
    }
  }
  return out;
}
function focused() {
  const frame = document.activeElement;
  if (!frame || !frame.contentDocument) return null;
  const el = frame.contentDocument.activeElement;
  const name = el && el.dataset && (el.dataset.focusPart || el.dataset.part);
  if (!name) return null;
  // only parts that ask for a ring count towards the Tab loop's target
  const component = el.closest('[data-component]').dataset.component;
  if (!SPEC.meta[component][name].focus) return null;
  // an input hidden inside a box shows its ring on the box marked data-ring
  const ring = el.tagName === 'INPUT' && el.closest('[data-ring]') || el;
  const style = frame.contentWindow.getComputedStyle(ring);
  return {
    side: frame.id,
    component,
    part: name,
    outline: style.outlineStyle + ' ' + style.outlineWidth + ' ' + style.outlineColor + ' +' + style.outlineOffset,
    state: stateOf(frame.id, component, name),
  };
}
function stateOf(side, component, part) {
  const states = SPEC.meta[component][part].states;
  if (!states) return null;
  const el = doc(side).querySelector('[data-component="' + component + '"] [data-part~="' + part + '"]');
  const style = frames[side].contentWindow.getComputedStyle(states.target ? el.querySelector(states.target) : el);
  return Object.fromEntries(states.props.map((prop) => [prop, style[prop]]));
}
function media() {
  const view = frames.demo.contentWindow;
  return 'pointer:coarse=' + view.matchMedia('(pointer: coarse)').matches +
    ' max-width:600px=' + view.matchMedia('(max-width: 600px)').matches;
}
async function settle() {
  const pending = [];
  for (const side of ['reference', 'demo']) {
    for (const el of doc(side).querySelectorAll('*')) {
      for (const animation of el.getAnimations()) {
        // a scroll-driven animation (the page's scroll-state flag) never finishes
        const timed = animation.timeline?.constructor.name === 'DocumentTimeline';
        if (timed && animation.effect.getComputedTiming().endTime !== Infinity) {
          pending.push(animation.finished.catch(() => {}));
        }
      }
    }
  }
  await Promise.race([
    Promise.all(pending),
    new Promise((resolve) => setTimeout(resolve, 1000)),
  ]);
}
function only(side, component) {
  for (const group of doc(side).querySelectorAll('[data-component]')) {
    group.style.visibility = !component || group.dataset.component === component ? '' : 'hidden';
  }
}
function centre(side, component, part) {
  const el = doc(side).querySelector('[data-component="' + component + '"] [data-part~="' + part + '"]');
  frames[side].scrollIntoView();
  el.scrollIntoView({ block: 'center' });
  const rect = el.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  // An open popup of another component must not take the mouse from this part.
  // Hide the others only then: the toggle restyles the whole page, which takes
  // seconds a press once the fixtures are large.
  if (!el.contains(doc(side).elementFromPoint(x, y))) only(side, component);
  const frame = frames[side].getBoundingClientRect();
  return { x: frame.left + x, y: frame.top + y };
}
function scaleOf(side, component, part) {
  const el = doc(side).querySelector('[data-component="' + component + '"] [data-part~="' + part + '"]');
  only(side);
  if (!el.matches(':active')) return 'not active';
  const view = frames[side].contentWindow;
  const style = view.getComputedStyle(el);
  if (component === 'flow') {
    const scale = style.scale === 'none' ? 1 : parseFloat(style.scale);
    const matrix = new view.DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);
    return (scale * Math.hypot(matrix.a, matrix.b)).toFixed(3);
  }
  return style.scale;
}
window.__styleCheck = { centre, scaleOf, stateOf, only, applyTheme, stylesOf, focused, media, settle, ready: true };
} catch (error) {
  window.__bootError = String(error && error.stack || error);
  console.error(window.__bootError);
}
</script>`,
  });
  // The presses get pages of their own with only the parts that are pressed. On
  // the full page every press paid for all the others: a fixed overlay covers
  // the part, so they are hidden and shown again, and settle() waits on their
  // animations.
  return { ...build(selected, ''), ...(pressable.length ? build(pressable, 'press-') : {}) };
}

async function buildDemoCss() {
  const require = createRequire(path.join(DEMO, 'package.json'));
  const { build } = require('vite');
  const tailwindcss = require('@tailwindcss/vite').default;
  await mkdir(BUILD, { recursive: true });
  await writeFile(path.join(BUILD, 'entry.css'), ENTRY);
  await writeFile(
    path.join(BUILD, 'index.html'),
    '<!doctype html><link rel="stylesheet" href="./entry.css">',
  );
  await build({
    root: BUILD,
    configFile: false,
    plugins: [tailwindcss()],
    logLevel: 'warn',
    build: {
      outDir: path.join(BUILD, 'dist'),
      emptyOutDir: true,
      rollupOptions: { input: path.join(BUILD, 'index.html') },
    },
  });
  const assets = path.join(BUILD, 'dist', 'assets');
  const cssName = (await readdir(assets)).find((name) => name.endsWith('.css'));
  if (!cssName) throw new Error('the style build produced no CSS');
  const css = await readFile(path.join(assets, cssName), 'utf8');
  if (!css.includes('.btn-primary')) {
    throw new Error('compiled CSS has no .btn-primary');
  }
  const faces = css.match(/@font-face\{[^}]+\}/g);
  if (!faces) throw new Error('compiled CSS has no @font-face');
  await writeFile(path.join(BUILD, 'dist', 'faces.css'), faces.join('\n'));
  return cssName;
}

function startServer(cssName) {
  const pages = documents(cssName);
  const dist = path.join(BUILD, 'dist');
  const allowed = [dist, REFERENCE, path.join(ROOT, 'fixtures/style')];
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      if (url.pathname === '/favicon.ico') {
        response.writeHead(204).end();
        return;
      }
      if (Object.hasOwn(pages, url.pathname)) {
        response.setHeader('content-type', 'text/html; charset=utf-8');
        response.end(pages[url.pathname]);
        return;
      }
      let file;
      if (url.pathname === '/faces.css') file = path.join(dist, 'faces.css');
      else if (url.pathname.startsWith('/assets/')) file = path.join(dist, url.pathname);
      else if (url.pathname === '/reference/fonts.css') {
        file = path.join(ROOT, 'fixtures/style/reference-fonts.css');
      } else if (url.pathname.startsWith('/reference/')) {
        file = path.join(REFERENCE, path.basename(url.pathname));
      } else {
        response.writeHead(404).end();
        return;
      }
      const resolved = path.resolve(file);
      if (!allowed.some((root) => resolved.startsWith(root + path.sep) || resolved === root)) {
        response.writeHead(403).end();
        return;
      }
      const body = await readFile(resolved);
      const type = resolved.endsWith('.css')
        ? 'text/css'
        : resolved.endsWith('.woff2')
          ? 'font/woff2'
          : 'font/woff';
      response.setHeader('content-type', type);
      response.end(body);
    } catch (error) {
      console.error('missing', request.url);
      response.writeHead(404).end(error.message);
    }
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        url: `http://127.0.0.1:${port}/`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

/** Computed styles of nodes inside a browser shadow tree (a range's track and
 *  thumb), which getComputedStyle cannot reach. */
async function shadowStyles(client, props) {
  const { root } = await client.send('DOM.getDocument', { depth: -1, pierce: true });
  const attrs = (node) => {
    const out = {};
    for (let i = 0; i < (node.attributes?.length ?? 0); i += 2) out[node.attributes[i]] = node.attributes[i + 1];
    return out;
  };
  const find = (node, test) => {
    if (test(attrs(node))) return node;
    for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? []), node.contentDocument].filter(Boolean)) {
      const hit = find(child, test);
      if (hit) return hit;
    }
  };
  const demo = find(root, (a) => a.id === 'demo')?.contentDocument;
  const out = {};
  for (const component of selected) {
    for (const part of component.parts.filter((p) => p.shadow)) {
      const group = find(demo, (a) => a['data-component'] === component.name);
      const host = find(group, (a) => a['data-part'] === part.part);
      const node = find(host, (a) => a.id === part.shadow || a.pseudo === part.shadow);
      if (!node) throw new Error(`no ${part.shadow} in ${component.name} ${part.part}`);
      const { computedStyle } = await client.send('CSS.getComputedStyleForNode', { nodeId: node.nodeId });
      const style = Object.fromEntries(computedStyle.map(({ name, value }) => [name, value]));
      out[component.name] ??= {};
      out[component.name][part.part] = Object.fromEntries(
        [...props, ...(part.props ?? [])].map((prop) => {
          const css = prop === 'borderRadius' ? 'border-top-left-radius' : prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
          // the protocol lists only the longhands of white-space
          if (prop === 'whiteSpace') {
            const wrap = style['text-wrap-mode'];
            const collapse = style['white-space-collapse'];
            if (collapse === 'collapse') return [prop, wrap === 'wrap' ? 'normal' : 'nowrap'];
            return [prop, wrap === 'wrap' ? 'pre-wrap' : 'pre'];
          }
          return [prop, style[css] ?? ''];
        }),
      );
    }
  }
  return out;
}

async function readStyles(page, client, props) {
  const out = await page.evaluate((list) => window.__styleCheck.stylesOf(list), props);
  for (const [component, parts] of Object.entries(await shadowStyles(client, props))) {
    for (const [part, style] of Object.entries(parts)) out[component][part].demo = style;
  }
  return out;
}

/** `scale` of each pressable part while the mouse holds it down. */
async function pressed(page) {
  const out = {};
  for (const component of pressable) {
    for (const part of component.parts.filter((p) => p.press)) {
      for (const side of ['reference', 'demo']) {
        const args = [side, component.name, part.part];
        out[component.name] ??= {};
        out[component.name][part.part] ??= {};
        // A frame of the full page can scroll after the part is measured, so
        // the mouse misses it. Measure and press again; a part that cannot be
        // pressed still reads 'not active'.
        for (let attempt = 1; attempt <= 3; attempt++) {
          const at = await page.evaluate((a) => window.__styleCheck.centre(...a), args);
          await page.mouse.move(at.x, at.y);
          await page.mouse.down();
          await page.evaluate(() => window.__styleCheck.settle());
          const scale = await page.evaluate((a) => window.__styleCheck.scaleOf(...a), args);
          out[component.name][part.part][side] = scale;
          await page.mouse.move(0, 0);
          await page.mouse.up();
          await page.keyboard.press('Escape');
          if (scale !== 'not active') break;
          console.log(`press missed (attempt ${attempt}): ${args.join(' ')}`);
        }
      }
    }
  }
  return out;
}

/** The `states` properties of each such part while the mouse is over it. */
async function hovered(page) {
  const out = {};
  for (const component of pressable) {
    for (const part of component.parts.filter((p) => p.states)) {
      for (const side of ['reference', 'demo']) {
        const args = [side, component.name, part.part];
        const at = await page.evaluate((a) => {
          document.getElementById(a[0]).contentDocument.activeElement?.blur();
          return window.__styleCheck.centre(...a);
        }, args);
        await page.mouse.move(at.x, at.y);
        await page.evaluate(() => window.__styleCheck.settle());
        out[component.name] ??= {};
        out[component.name][part.part] ??= {};
        out[component.name][part.part][side] = await page.evaluate((a) => window.__styleCheck.stateOf(...a), args);
        await page.mouse.move(0, 0);
        await page.evaluate((a) => window.__styleCheck.only(a), side);
      }
    }
  }
  return out;
}

function normSide(raw) {
  return Object.fromEntries(
    Object.entries(raw).map(([prop, value]) => [prop, normalize(prop, value)]),
  );
}

function readingFrom(raw, focus, reduced, press, stillPress, hover, focusState, width) {
  const reading = {};
  for (const component of selected) {
    reading[component.name] = {};
    for (const part of component.parts) {
      if (part.desktopOnly && width === '390') continue;
      const got = raw[component.name]?.[part.part];
      const hasReference = !part.frozen && (component.specimens?.reference || part.reference);
      if (!got?.demo || (hasReference && !got.reference)) {
        throw new Error(`missing ${component.name} ${part.part}`);
      }
      const sides = hasReference ? ['demo', 'reference'] : ['demo'];
      const bySide = (read) => Object.fromEntries(sides.map((side) => [side, read(side)]));
      const entry = bySide((side) => normSide(got[side]));
      if (part.focus) {
        entry.focus = bySide((side) => normalize('outline', focus[component.name]?.[part.part]?.[side] ?? 'missing'));
      }
      if (part.states) {
        entry.hover = bySide((side) => normSide(hover[component.name][part.part][side]));
        entry.focused = bySide((side) => normSide(focusState[component.name]?.[part.part]?.[side] ?? {}));
      }
      if (part.press) {
        entry.press = bySide((side) => press[component.name][part.part][side]);
        entry.pressReduced = bySide((side) => stillPress[component.name][part.part][side]);
      }
      const motion = reduced[component.name]?.[part.part];
      entry.reduced = bySide((side) => normSide(motion?.[side] ?? {}));
      reading[component.name][part.part] = entry;
    }
  }
  return reading;
}

function oraclePath(name) {
  return path.join(ORACLE, `${name}.json`);
}

const limit = styleCheckLimit({ components: selected.length, serial, deadline: given });
// A `step:` line, as it differs between modes and is no result.
console.log(`step: time limit ${limit}s`);
const run = deadline('check-styles', limit);
run.step('compile the demo CSS');
const cssName = await buildDemoCss();
run.step('start the page');
const server = await startServer(cssName);
const browsers = [];
const failures = [];
const taken = {};
/** Milliseconds per phase of one theme and width; themes run side by side. */
const phases = {};
const timed = async (key, name, work) => {
  const start = performance.now();
  try {
    return await work();
  } finally {
    phases[name] ??= {};
    phases[name][key] = (phases[name][key] ?? 0) + performance.now() - start;
  }
};
try {
  await eachTheme(THEMES, async (theme) => {
  const browser = await puppeteer.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH, headless: true }
      : { channel: 'chrome', headless: true },
  );
  run.watch(browser);
  browsers.push(browser);
  /** A tab on one of the parent pages, with the motion preference pinned. */
  const open = async (url) => {
    const page = await browser.newPage();
    page.on('pageerror', (error) => console.error('pageerror', error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') console.error('console', message.text());
    });
    // The host OS may prefer reduced motion. Pin both states or Tailwind's
    // preflight zeroes every transition and the reading depends on the machine.
    await motion(page, 'no-preference');
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(
      () => (window.__styleCheck && window.__styleCheck.ready) || window.__bootError,
    );
    const bootError = await page.evaluate(() => window.__bootError);
    if (bootError) throw new Error(bootError);
    return page;
  };
  const motion = (page, value) =>
    page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: 'dark' },
      { name: 'prefers-reduced-motion', value },
    ]);
  /** Puts a tab in front, at one width and theme. */
  const show = async (page, viewport) => {
    // Chrome may throttle a background tab.
    await page.bringToFront();
    await page.setViewport({ ...viewport, deviceScaleFactor: 1 });
    // Mobile emulation reloads the page and drops the script.
    await page.waitForFunction(() => window.__styleCheck && window.__styleCheck.ready);
    await page.evaluate((id, width) => window.__styleCheck.applyTheme(id, width), theme.id, viewport.name);
    await page.evaluate(() => window.__styleCheck.settle());
    const media = await page.evaluate(() => window.__styleCheck.media());
    const coarse = viewport.name === '390';
    const expect = `pointer:coarse=${coarse} max-width:600px=${coarse}`;
    if (media !== expect) {
      throw new Error(`${theme.id} ${viewport.name} media is "${media}", expected "${expect}"`);
    }
  };
  const page = await open(server.url);
  const presser = pressable.length ? await open(`${server.url}press-`) : null;

  const client = await page.createCDPSession();
  await client.send('DOM.enable');
  await client.send('CSS.enable');

    taken[theme.id] = {};
    for (const viewport of VIEWPORTS) {
      run.step(`${theme.id} ${viewport.name}`);
      await show(page, viewport);
      const key = `${theme.id} ${viewport.name}`;
      const raw = await timed(key, 'reading styles', () => readStyles(page, client, PROPS));
      await page.evaluate(() => {
        const active = document.activeElement;
        if (active && active !== document.body) active.blur();
      });
      const focus = {};
      const focusState = {};
      const want = selected
        .flatMap((component) => component.parts.filter((part) => part.focus && !(part.desktopOnly && viewport.name === '390'))
          .map((part) => component.specimens?.reference || part.reference ? 2 : 1))
        .reduce((total, count) => total + count, 0);
      const seen = () => {
        let count = 0;
        for (const parts of Object.values(focus)) {
          for (const sides of Object.values(parts)) count += Object.keys(sides).length;
        }
        return count;
      };
      await timed(key, 'Tab focus', async () => {
        // Both frames' marked parts share one Tab order, so the limit follows the
        // readings wanted: a fixed one left the last components reading 'missing'.
        for (let i = 0; i < 2 * want + 50 && seen() < want; i++) {
          await page.keyboard.press('Tab');
          const hit = await page.evaluate(() => window.__styleCheck.focused());
          if (!hit) continue;
          focus[hit.component] ??= {};
          focus[hit.component][hit.part] ??= {};
          focus[hit.component][hit.part][hit.side] ??= hit.outline;
          if (hit.state) {
            focusState[hit.component] ??= {};
            focusState[hit.component][hit.part] ??= {};
            focusState[hit.component][hit.part][hit.side] ??= hit.state;
          }
        }
      });
      const press = await timed(key, 'mouse press', async () => {
        if (!presser) return {};
        await show(presser, viewport);
        return pressed(presser);
      });
      const hover = await timed(key, 'mouse hover', async () => (presser ? hovered(presser) : {}));
      const { reduced, stillPress } = await timed(key, 'reduced motion', async () => {
        await page.bringToFront();
        await motion(page, 'reduce');
        await page.evaluate(() => window.__styleCheck.settle());
        const reduced = await readStyles(page, client, REDUCED);
        await motion(page, 'no-preference');
        let stillPress = {};
        if (presser) {
          await presser.bringToFront();
          await motion(presser, 'reduce');
          await presser.evaluate(() => window.__styleCheck.settle());
          stillPress = await pressed(presser);
          await motion(presser, 'no-preference');
        }
        return { reduced, stillPress };
      });
      taken[theme.id][viewport.name] = readingFrom(raw, focus, reduced, press, stillPress, hover, focusState, viewport.name);
    }
  await browser.close();
  });


  const seconds = (ms) => (ms / 1000).toFixed(1).padStart(6) + 's';
  console.log('phase times (seconds, summed over the six theme and width runs; themes run side by side)');
  for (const [name, byKey] of Object.entries(phases)) {
    const all = Object.values(byKey);
    const total = all.reduce((a, b) => a + b, 0);
    console.log(`time ${name.padEnd(15)} total ${seconds(total)}  longest run ${seconds(Math.max(...all))}`);
  }
  run.step('compare');
  await mkdir(ORACLE, { recursive: true });
  let gaps = 0;
  for (const component of selected) {
    const actual = {};
    for (const theme of THEMES) {
      actual[theme.id] = {};
      for (const viewport of VIEWPORTS) {
        actual[theme.id][viewport.name] = taken[theme.id][viewport.name][component.name];
      }
    }
    const body = stable(actual);
    const file = oraclePath(component.name);
    if (values.update) {
      await writeFile(file, `${JSON.stringify(body, null, 2)}\n`);
      console.log(file);
      for (const [theme, widths] of Object.entries(body)) {
        for (const [width, parts] of Object.entries(widths)) {
          for (const [part, entry] of Object.entries(parts)) {
            if (!entry.reference) continue;
            const pairs = Object.keys(entry.reference).map((prop) => [
              prop,
              entry.reference[prop],
              entry.demo[prop],
            ]);
            if (entry.focus) pairs.push(['focus', entry.focus.reference, entry.focus.demo]);
            for (const key of ['press', 'pressReduced']) {
              if (entry[key]) pairs.push([key, entry[key].reference, entry[key].demo]);
            }
            for (const key of ['hover', 'focused']) {
              for (const prop of Object.keys(entry[key]?.reference ?? {})) {
                pairs.push([`${key}.${prop}`, entry[key].reference[prop], entry[key].demo[prop]]);
              }
            }
            for (const prop of Object.keys(entry.reduced.reference)) {
              pairs.push([
                `reduced.${prop}`,
                entry.reduced.reference[prop],
                entry.reduced.demo[prop],
              ]);
            }
            for (const [prop, reference, demo] of pairs) {
              if (reference === demo) continue;
              gaps++;
              if (reportsGap(component.name, prop)) {
                console.log(
                  `gap ${component.name} ${theme} ${width} ${part} ${prop}\n  reference ${reference}\n  demo      ${demo}`,
                );
              }
            }
          }
        }
      }
      continue;
    }
    let oracle;
    try {
      oracle = JSON.parse(await readFile(file, 'utf8'));
    } catch {
      failures.push(`${component.name}: no oracle at ${file}. Run pnpm check:styles ${component.name} --update`);
      continue;
    }
    const found = [];
    flatten(stable(oracle), body, [component.name], found);
    for (const item of found) {
      failures.push(
        `${item.path}\n  oracle ${item.oracle}\n  actual ${item.actual}`,
      );
    }
    if (!found.length) console.log(`ok   ${component.name}`);
  }
  if (values.update) console.log(`gaps where reference and demo differ: ${gaps}`);
} finally {
  run.step('close');
  await Promise.all(browsers.map((browser) => browser.close().catch(() => {})));
  await server.close();
  run.done();
}

// The verdict ends the process: a handle left open somewhere must not keep it
// alive. Exit from the write callbacks, so piped output is flushed first.
const finish = (stream, text, code) =>
  process.stdout.write('', () => stream.write(text, () => process.exit(code)));

if (failures.length) {
  const shown = failures.slice(0, 40);
  if (failures.length > shown.length) shown.push(`and ${failures.length - shown.length} more`);
  finish(process.stderr, `styles: failed\n${shown.join('\n')}\n`, 1);
} else {
  finish(process.stdout, 'styles: ok\n', 0);
}
