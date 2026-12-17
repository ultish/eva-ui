#!/usr/bin/env node
// Compares computed styles of the local Eva reference CSS with the compiled
// demo CSS. No Ember app, no request to www.ff.bio. One headless Chrome, two
// iframes, so each side has its own :root and the stylesheets cannot leak.
//
//   pnpm check:styles [component ...] [--update] [--deadline <seconds>]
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
import { COMPONENTS, THEMES } from '../fixtures/style/parts.mjs';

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
  'transitionDuration',
];
const REDUCED = ['animationName', 'animationDuration', 'transitionDuration'];
const GAP_PROPS = new Set([
  'backgroundColor', 'color', 'borderTopColor', 'borderTopWidth', 'borderRadius',
  'fontSize', 'fontWeight', 'fontFamily', 'letterSpacing', 'textTransform',
  'opacity', 'boxShadow', 'paddingTop', 'paddingRight', 'paddingBottom',
  'paddingLeft', 'minHeight', 'focus', 'transitionProperty', 'transitionDuration',
]);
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
    deadline: { type: 'string', default: '90' },
  },
});
const names = positionals.length ? positionals : COMPONENTS.map((c) => c.name);
const unknown = names.filter((name) => !COMPONENTS.some((c) => c.name === name));
if (unknown.length || !(Number(values.deadline) > 0)) {
  console.error(
    `usage: pnpm check:styles [component ...] [--update] [--deadline <seconds>]\ncomponents: ${COMPONENTS.map((c) => c.name).join(', ')}`,
  );
  process.exit(2);
}
const selected = COMPONENTS.filter((c) => names.includes(c.name));

function normalize(prop, value) {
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
    const colors = layer.match(/rgba?\([^)]*\)|transparent/gi) ?? [];
    return colors.some((color) => color !== 'transparent' && !/, 0\)$/.test(color));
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

function documents(cssName) {
  const spec = JSON.stringify({ themes: THEMES });
  const group = (side) =>
    selected
      .map(
        (component) =>
          `<div data-component="${component.name}">${component.parts.map((part) => part[side]).join('')}</div>`,
      )
      .join('');
  const shell = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">`;
  return {
    reference: `${shell}
<link rel="stylesheet" href="/faces.css">
<link rel="stylesheet" href="/reference/fonts.css">
<link rel="stylesheet" href="/reference/evangelion.css">
<link rel="stylesheet" href="/reference/evangelion-themes.css">
<body><div class="eva-root"><div class="eu-shell" id="shell">${group('reference')}</div></div>`,
    demo: `${shell}
<link rel="stylesheet" href="/assets/${cssName}">
<body><div id="theme">${group('demo')}</div>`,
    parent: `${shell}
<title>style check</title>
<style>html, body { margin: 0; } iframe { display: block; width: 100%; height: 480px; border: 0; }</style>
<iframe id="reference" src="/reference.html"></iframe>
<iframe id="demo" src="/demo.html"></iframe>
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

function applyTheme(id) {
  const theme = SPEC.themes.find((item) => item.id === id);
  const shell = doc('reference').getElementById('shell');
  shell.dataset.theme = theme.reference;
  shell.toggleAttribute('data-fui', theme.fui);
  doc('demo').getElementById('theme').dataset.theme = id;
}
function stylesOf(props) {
  const out = {};
  for (const side of ['reference', 'demo']) {
    const view = frames[side].contentWindow;
    for (const el of doc(side).querySelectorAll('[data-part]')) {
      const component = el.closest('[data-component]').dataset.component;
      const style = view.getComputedStyle(el);
      out[component] ??= {};
      out[component][el.dataset.part] ??= {};
      out[component][el.dataset.part][side] = Object.fromEntries(
        props.map((prop) => [prop, style[prop]]),
      );
    }
  }
  return out;
}
function focused() {
  const frame = document.activeElement;
  if (!frame || !frame.contentDocument) return null;
  const el = frame.contentDocument.activeElement;
  if (!el || !el.dataset || !el.dataset.part) return null;
  const style = frame.contentWindow.getComputedStyle(el);
  return {
    side: frame.id,
    component: el.closest('[data-component]').dataset.component,
    part: el.dataset.part,
    outline: style.outlineStyle + ' ' + style.outlineWidth + ' ' + style.outlineColor + ' +' + style.outlineOffset,
  };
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
        if (animation.effect.getComputedTiming().endTime !== Infinity) {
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
window.__styleCheck = { applyTheme, stylesOf, focused, media, settle, ready: true };
} catch (error) {
  window.__bootError = String(error && error.stack || error);
  console.error(window.__bootError);
}
</script>`,
  };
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
      if (url.pathname === '/' || url.pathname === '/reference.html' || url.pathname === '/demo.html') {
        const page = url.pathname === '/reference.html'
          ? pages.reference
          : url.pathname === '/demo.html'
            ? pages.demo
            : pages.parent;
        response.setHeader('content-type', 'text/html; charset=utf-8');
        response.end(page);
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

function normSide(raw) {
  return Object.fromEntries(
    Object.entries(raw).map(([prop, value]) => [prop, normalize(prop, value)]),
  );
}

function readingFrom(raw, focus, reduced) {
  const reading = {};
  for (const component of selected) {
    reading[component.name] = {};
    for (const part of component.parts) {
      const got = raw[component.name]?.[part.part];
      if (!got?.reference || !got?.demo) {
        throw new Error(`missing ${component.name} ${part.part}`);
      }
      const entry = {
        demo: normSide(got.demo),
        reference: normSide(got.reference),
      };
      if (part.focus) {
        entry.focus = {
          demo: normalize('outline', focus[component.name]?.[part.part]?.demo ?? 'missing'),
          reference: normalize('outline', focus[component.name]?.[part.part]?.reference ?? 'missing'),
        };
      }
      const motion = reduced[component.name]?.[part.part];
      entry.reduced = {
        demo: normSide(motion?.demo ?? {}),
        reference: normSide(motion?.reference ?? {}),
      };
      reading[component.name][part.part] = entry;
    }
  }
  return reading;
}

function oraclePath(name) {
  return path.join(ORACLE, `${name}.json`);
}

const run = deadline('check-styles', Number(values.deadline));
run.step('compile the demo CSS');
const cssName = await buildDemoCss();
run.step('start the page');
const server = await startServer(cssName);
let browser;
const failures = [];
try {
  browser = await puppeteer.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH, headless: true }
      : { channel: 'chrome', headless: true },
  );
  run.watch(browser);
  const page = await browser.newPage();
  page.on('pageerror', (error) => console.error('pageerror', error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') console.error('console', message.text());
  });
  const motion = (value) =>
    page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: 'dark' },
      { name: 'prefers-reduced-motion', value },
    ]);
  // The host OS may prefer reduced motion. Pin both states or Tailwind's
  // preflight zeroes every transition and the reading depends on the machine.
  await motion('no-preference');
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForFunction(
    () => (window.__styleCheck && window.__styleCheck.ready) || window.__bootError,
  );
  const bootError = await page.evaluate(() => window.__bootError);
  if (bootError) throw new Error(bootError);

  const taken = {};
  for (const theme of THEMES) {
    taken[theme.id] = {};
    for (const viewport of VIEWPORTS) {
      run.step(`${theme.id} ${viewport.name}`);
      await page.setViewport({ ...viewport, deviceScaleFactor: 1 });
      // Mobile emulation reloads the page and drops the script.
      await page.waitForFunction(() => window.__styleCheck && window.__styleCheck.ready);
      await page.evaluate((id) => window.__styleCheck.applyTheme(id), theme.id);
      await page.evaluate(() => window.__styleCheck.settle());
      const media = await page.evaluate(() => window.__styleCheck.media());
      const coarse = viewport.name === '390';
      const expect = `pointer:coarse=${coarse} max-width:600px=${coarse}`;
      if (media !== expect) {
        throw new Error(`${theme.id} ${viewport.name} media is "${media}", expected "${expect}"`);
      }
      const raw = await page.evaluate(
        (props) => window.__styleCheck.stylesOf(props),
        PROPS,
      );
      await page.evaluate(() => {
        const active = document.activeElement;
        if (active && active !== document.body) active.blur();
      });
      const focus = {};
      const want = selected.reduce(
        (count, component) => count + component.parts.filter((part) => part.focus).length,
        0,
      ) * 2;
      const seen = () => {
        let count = 0;
        for (const parts of Object.values(focus)) {
          for (const sides of Object.values(parts)) count += Object.keys(sides).length;
        }
        return count;
      };
      for (let i = 0; i < 40 && seen() < want; i++) {
        await page.keyboard.press('Tab');
        const hit = await page.evaluate(() => window.__styleCheck.focused());
        if (!hit) continue;
        focus[hit.component] ??= {};
        focus[hit.component][hit.part] ??= {};
        focus[hit.component][hit.part][hit.side] ??= hit.outline;
      }
      await motion('reduce');
      await page.evaluate(() => window.__styleCheck.settle());
      const reduced = await page.evaluate(
        (props) => window.__styleCheck.stylesOf(props),
        REDUCED,
      );
      await motion('no-preference');
      taken[theme.id][viewport.name] = readingFrom(raw, focus, reduced);
    }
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
            const pairs = Object.keys(entry.reference).map((prop) => [
              prop,
              entry.reference[prop],
              entry.demo[prop],
            ]);
            if (entry.focus) pairs.push(['focus', entry.focus.reference, entry.focus.demo]);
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
              if (GAP_PROPS.has(prop) || prop.startsWith('reduced.')) {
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
  await browser?.close();
  await server.close();
  run.done();
}

if (failures.length) {
  const shown = failures.slice(0, 40);
  console.error(`styles: failed\n${shown.join('\n')}`);
  if (failures.length > shown.length) {
    console.error(`and ${failures.length - shown.length} more`);
  }
  process.exit(1);
}
console.log('styles: ok');
