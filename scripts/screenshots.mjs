#!/usr/bin/env node
// Compares one component on the demo with the live Eva site in all three themes,
// at desktop width and at 390px with touch: screenshots, computed styles,
// keyboard focus, reduced motion and fonts. The live side is read from
// baselines/<component>/, which --refresh fetches again. Exits 1 on any
// difference that baselines/<component>/expected.json does not list.
// See docs/SCREENSHOTS.md.
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { CHARTS, compareCards, readCards } from './chart-cards.mjs';
import { deadline } from './deadline.mjs';
import { acceptLines, judge, readJson, writeJson } from './baseline.mjs';
import { startDemo } from './demo-server.mjs';
import { readTopoFixture } from './topo-fixture.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LIVE = 'https://www.ff.bio/ui/evangelion';
// demo theme -> the live site's ?theme= value and the data-theme it then sets
const THEMES = {
  'eva-original': { query: 'original', attribute: 'amber' },
  'eva-modern': { query: 'modern', attribute: 'modern' },
  'eva-mono': { query: 'mono', attribute: 'mono' },
};
// Components that show nothing until opened: also capture the viewport with each
// one open. `live` is the trigger's text in the live page's preview.
const OPEN = {
  dialog: { demo: '[data-open="dialog"]', live: 'OPEN PLUG CONFIG' },
  'alert-dialog': {
    demo: '[data-open="alert-dialog"]',
    live: 'SEVER UMBILICAL CABLE',
  },
  popover: {
    demo: '[data-open="popover"]',
    live: 'INSPECT SECTOR',
  },
  tooltip: {
    demo: '[data-component="tooltip"] button',
    live: 'A10 NERVE',
    hover: true,
  },
};
const NAV = 'nav[aria-label="Component groups"] a';
const VIEWPORTS = [
  { width: 1440, height: 900, suffix: '' },
  { width: 390, height: 844, isMobile: true, hasTouch: true, suffix: '-390' },
];
// The parts to compare: [name, selector in the live page, selector in the demo].
const variant = (name) => [
  name,
  `.eu-btn[data-variant="${name}"]:not(:disabled)`,
  `.btn-${name}`,
];
// Ports that keep Eva's class names use one selector for both sides.
const same = (...selectors) =>
  selectors.map((selector) => [selector, selector, selector]);
/** A part of a chart card: the same class names on both sides. */
const part = (name, selector) => [name, selector, selector];
const CARD = [
  part('card', '.eu-ac'),
  part('title', '.eu-ac-title'),
  part('jp', '.eu-ac-jp'),
  part('desc', '.eu-ac-desc'),
];
const PARTS = {
  'area-chart': [
    ...CARD,
    part('range', '.eu-ac-range[aria-pressed="false"]'),
    part('range-on', '.eu-ac-range[aria-pressed="true"]'),
    part('tick', '.eu-ac-tick'),
    part('grid', '.eu-ac-grid'),
    part('area', '.eu-ac-area'),
    part('line', '.eu-ac-line'),
    part('legend', '.eu-ac-legend'),
    part('foot', '.eu-ac-foot-main'),
    part('note', '.eu-ac-foot-note'),
  ],
  'bar-chart': [
    ...CARD,
    part('status', '.eu-chart-status li'),
    part('tag', '.eu-chart-tags li'),
    part('step', '.eu-bc-step'),
    part('cap', '.eu-bc-cap'),
    part('bar', '.eu-bc-bar'),
    part('axis', '.eu-bc-axis-line'),
    part('tick', '.eu-ac-tick'),
    part('legend', '.eu-ac-legend'),
    part('foot', '.eu-ac-foot-main'),
  ],
  'line-chart': [
    ...CARD,
    part('status', '.eu-chart-status li'),
    part('ylabel', '.eu-lc-ylabel'),
    part('xlabel', '.eu-lc-xlabel'),
    part('row', '.eu-lc-row'),
    part('line', '.eu-lc-line'),
    part('limit', '.eu-lc-limit'),
    part('alarm', '.eu-lc-alarm span'),
    part('dot', '.eu-lc-dot'),
    part('legend', '.eu-ac-legend'),
  ],
  button: [
    ...['primary', 'secondary', 'nominal', 'emergency', 'monolith'].map(variant),
    ['disabled', '.eu-btn:disabled', '.btn:disabled'],
  ],
  'hex-field': same(
    '.eu-atf', '.eu-atf-band-top', '.eu-atf-band-bot', '.eu-atf-nameplate span',
    '.eu-atf-stage', '.eu-atf-plate-outer', '.eu-atf-plate-inner', '.eu-atf-unit',
    '.eu-atf-headline', '.eu-atf-rule', '.eu-atf-subline', '.eu-atf-tag',
    '.eu-atf-tag-code', '.eu-atf-tag-label', '.eu-atf-alarm', '.eu-atf-alarm-word',
  ),
  waveform: same(
    '.eu-harmonics-frame', '.eu-wf[data-chrome]', '.eu-wf-title', '.eu-wf-sub',
    '.eu-wf-readout', '.eu-wf-readout-lbl', '.eu-wf-readout-val',
    '.eu-wf-plot', '.eu-wf-legend', '.eu-wf-legend i',
  ),
  connectors: same(
    '.eu-cb-wrap', '.eu-cb-track', '.eu-cb', '.eu-cb-wall', '.eu-cb-trace',
    '.eu-cb-trace[data-tone="red"]', '.eu-cb-node', '.eu-cb-tx[data-kind="code"]',
    '.eu-cb-tx[data-kind="num"]', '.eu-cb-tx[data-kind="note"]',
    '.eu-cb-tx[data-kind="cap"]', '.eu-cb-tx[data-kind="vert"]',
    '.eu-cb-bar[data-engaged="true"]', '.eu-cb-bar[data-engaged="false"]',
    '.eu-cb-tab', '.eu-cb-plate', '.eu-cb-plate span', '.eu-cb-hz',
  ),
  meter: same(
    '.eu-mtr-box', '.eu-field-label', '.eu-mtr-val', '.eu-prog-track',
    '.eu-mtr-fill', '.eu-mtr-mark', '.eu-mtr-tick',
  ),
  'level-bars': same(
    '.eu-mtr-box', '.eu-life-head', '.eu-txt-alert', '.eu-safety-line',
    '.eu-life-segs', '.eu-life-seg[data-lit="true"][data-bad="false"]',
    '.eu-life-seg[data-lit="true"][data-bad="true"]',
    '.eu-life-seg[data-lit="false"]', '.eu-life-lbl',
  ),
  'phase-plot': same(
    '.eu-sync-phase', '.eu-sync-phase .eu-sync-cap', '.eu-sync-phase .eu-sync-cap-jp',
    '.eu-sync-phase .eu-sync-unit', '.eu-sync-phase .eu-sync-lbl',
    '.eu-sync-phase .eu-sync-num', '.eu-sync-phase .eu-sync-axis',
    '.eu-sync-phase .eu-sync-band', '.eu-sync-phase .eu-sync-limit',
    '.eu-sync-phase .eu-sync-fan', '.eu-sync-phase .eu-sync-end',
  ),
  scope: same(
    '.eu-sync-scope', '.eu-sync-scope .eu-sync-cap', '.eu-sync-scope .eu-sync-unit',
    '.eu-sync-scope .eu-sync-num', '.eu-sync-scope .eu-sync-grid',
    '.eu-sync-scope .eu-sync-ref', '.eu-sync-scope .eu-sync-trace',
    '.eu-sync-scope .eu-sync-scope-frame', '.eu-sync-scope .eu-sync-alarm rect',
    '.eu-sync-scope .eu-sync-alarm text',
  ),
  'offset-strips': same(
    '.eu-sync-strips', '.eu-sync-strips .eu-sync-cap', '.eu-sync-strips .eu-sync-unit',
    '.eu-sync-strips .eu-sync-lbl', '.eu-sync-strips .eu-sync-strip',
    '.eu-sync-strips .eu-sync-band', '.eu-sync-strips .eu-sync-edge',
    '.eu-sync-strips .eu-sync-hist', '.eu-sync-strips .eu-sync-val',
    '.eu-sync-strips .eu-sync-tag rect', '.eu-sync-strips .eu-sync-tag text',
    '.eu-sync-strips .eu-sync-num',
  ),
  'sync-block': same(
    '.eu-sync', '.eu-sync-head', '.eu-sync-title', '.eu-sync-title-jp',
    '.eu-sync-source', '.eu-sync-meta', '.eu-sync-head .eu-sync-plate',
    '.eu-sync-readouts', '.eu-sync-readouts > .eu-sync-ro + .eu-sync-ro',
    '.eu-sync-scroll', '.eu-sync-plots',
  ),
  'system-map': same(
    '.eu-sysmap', '.eu-sysmap-svg',
    '.eu-sm-bar', '.eu-sm-bar[data-state="severed"] polygon',
    '.eu-sm-slab-shape', '.eu-sm-slab-label', '.eu-sm-slab-value',
    '.eu-sm-core-shape', '.eu-sm-core-label', '.eu-sm-verdict rect',
    '.eu-sm-verdict text', '.eu-sm-file text', '.eu-sm-file text[data-strong]',
    '.eu-sm-title-jp', '.eu-sm-result rect', '.eu-sm-result text',
  ),
  'topo-map': same(
    '.eu-tm', '.eu-tm-head', '.eu-tm-title', '.eu-tm-sub', '.eu-tm-view-btn',
    '.eu-tm-view-btn[aria-pressed="true"]', '.eu-tm-stage', '.eu-tm-hotspot',
  ),
  'stat-tile': same(
    '.eu-sync-ro', '.eu-sync-ro-k', '.eu-sync-ro-k i', '.eu-sync-ro-v b',
    '.eu-sync-ro-v small', '.eu-sync-ro-sub',
    '.eu-sync-ro[data-tone="warn"] .eu-sync-ro-v',
    '.eu-sync-ro[data-tone="alert"] .eu-sync-ro-v',
    '.eu-sync-ro[data-tone="ok"] .eu-sync-ro-v',
  ),
  'status-plate': same(
    '.eu-sync-plate[data-tone="neutral"]', '.eu-sync-plate[data-tone="ok"]',
    '.eu-sync-plate[data-tone="warn"]', '.eu-sync-plate[data-tone="alert"]',
  ),
};
const PROPS = [
  'width', 'height', 'padding', 'borderTopWidth', 'borderTopStyle',
  'borderTopColor', 'borderRadius', 'backgroundColor', 'color', 'fontFamily',
  'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform',
  'opacity', 'boxShadow', 'touchAction',
];

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', default: path.join(ROOT, 'screenshots') },
    live: { type: 'string' },
    demo: { type: 'string' },
    // fetch the live page's values and shots again and save them
    refresh: { type: 'boolean', default: false },
    // record what now differs in expected.json, to be given a reason by hand
    accept: { type: 'boolean', default: false },
    baselines: { type: 'string', default: path.join(ROOT, 'baselines') },
    // seconds for the whole run; a chart, which compares every card, takes longest
    deadline: { type: 'string', default: '240' },
  },
});
const [component] = positionals;
if (
  positionals.length !== 1 ||
  !/^[a-z0-9-]+$/.test(component) ||
  !values.live !== !values.demo ||
  !(Number(values.deadline) > 0)
) {
  console.error(
    'usage: pnpm screenshots <component> [--out <dir>] [--live <selector> --demo <selector>] [--refresh] [--accept] [--deadline <seconds>]',
  );
  process.exit(2);
}

async function openDemo(page, url) {
  // a first load waits for vite to compile the app
  await page.goto(url, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector(NAV, { timeout: 120_000 });
}

/**
 * The path of the demo page that has a section for this component, read from
 * the templates, which are named after their routes, and what they import.
 */
async function findDemoPage() {
  const templates = path.join(ROOT, 'demo-app/app/templates');
  const found = new Set();
  for (const file of await readdir(templates)) {
    if (!file.endsWith('.gts')) continue;
    // some sections are in components the template imports
    let source = await readFile(path.join(templates, file), 'utf8');
    for (const [, imported] of source.matchAll(/from '(\.\.\/components\/[^']+\.gts)'/g)) {
      source += await readFile(path.join(templates, imported), 'utf8');
    }
    const names = [...source.matchAll(/<Specimen\s+@name="([^"]+)"/g)].map((m) => m[1]);
    if (names.includes(component)) return `/${path.basename(file, '.gts')}`;
    names.forEach((name) => found.add(name));
  }
  throw new Error(
    `the demo has no component "${component}". It has: ${[...found].sort().join(', ')}`,
  );
}

/** Screenshots one element with a margin, so glows and tooltips are not cut. */
async function capture(page, selector, file) {
  await page.evaluate(() => document.fonts.ready);
  const element = await page.waitForSelector(selector);
  // Topo Map builds its terrain after mount; the canvas says when a frame is drawn.
  if (await element.$('.eu-tm-canvas')) {
    // The live page has no such flag: give it a fixed moment instead.
    await element
      .waitForSelector('.eu-tm-canvas[data-painted]', { timeout: 4_000 })
      .catch(() => new Promise((r) => setTimeout(r, 2_500)));
  }
  // Entry animations (charts draw in over a few seconds) finish before the shot;
  // endless blinks are left running.
  await element.evaluate((el) =>
    Promise.all(
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.effect.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  );
  const box = await element.boundingBox();
  const margin = 16;
  await page.screenshot({
    path: file,
    ...(file.endsWith('.webp') && { quality: 70 }),
    captureBeyondViewport: true,
    clip: {
      x: Math.max(box.x - margin, 0),
      y: Math.max(box.y - margin, 0),
      width: box.width + 2 * margin,
      height: box.height + 2 * margin,
    },
  });
  console.log(file);
}

async function shootDemo(page, url, theme, file) {
  await openDemo(page, `${url}?theme=${theme}`);
  await page.waitForSelector(`html[data-theme="${theme}"]`);
  await capture(page, `[data-component="${component}"]`, file);
}

const parts = values.live
  ? [['custom', values.live, values.demo]]
  : (PARTS[component] ?? []);
const failures = new Set();

const media = () =>
  `pointer:coarse=${matchMedia('(pointer: coarse)').matches} ` +
  `max-width:600px=${matchMedia('(max-width: 600px)').matches}`;

function computed(element, props) {
  const style = getComputedStyle(element);
  return Object.fromEntries(props.map((prop) => [prop, style[prop]]));
}

/**
 * Holds every endless animation at the start of its first run, so a blinking
 * part reads the same on both sides and on every run.
 */
function freeze(page) {
  return page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      const { iterations, delay } = animation.effect.getTiming();
      if (iterations !== Infinity) continue;
      animation.pause();
      animation.currentTime = delay;
    }
  });
}

/**
 * Tabs through the page once and returns, for each element, the outline it has
 * with keyboard focus, or 'not reachable' within 200 Tab presses.
 */
async function focusRings(page, elements) {
  const rings = elements.map(() => null);
  await page.evaluate(() => document.activeElement?.blur());
  for (let i = 0; i < 200 && rings.includes(null); i++) {
    await page.keyboard.press('Tab');
    const hit = await page.evaluate((...targets) => {
      const at = document.activeElement;
      // back at the first element: everything reachable has been visited
      if (at === window.__firstFocus) return 'end';
      if (at !== document.body) window.__firstFocus ??= at;
      const s = getComputedStyle(at);
      return {
        // two parts may be the same element, such as the pressed view button
        indices: targets.flatMap((target, n) => (target === at ? [n] : [])),
        ring: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} +${s.outlineOffset}`,
      };
    }, ...elements);
    if (hit === 'end') break;
    for (const n of hit.indices) rings[n] = hit.ring;
  }
  await page.evaluate(() => {
    delete window.__firstFocus;
    document.activeElement?.blur();
  });
  return rings.map((ring) => ring ?? 'not reachable');
}

/** The element's animation and transition; read while reduced motion is preferred. */
const motion = (el) => {
  const s = getComputedStyle(el);
  return `animation ${s.animationName} ${s.animationDuration}, transition ${s.transitionDuration}, running ${el.getAnimations({ subtree: true }).length}`;
};

/** Styles, keyboard focus and reduced motion of each part on the open page. */
async function measure(page, side, scope) {
  const result = { media: await page.evaluate(media) };
  const found = [];
  await freeze(page);
  for (const [name, live, demo] of parts) {
    const selector = `${scope} ${side === 'live' ? live : demo}`;
    const element = await page.$(selector);
    if (!element) {
      failures.add(`${side}: nothing matches "${selector}"`);
      continue;
    }
    // Styles first: measuring focus and motion changes the page's state.
    result[name] = await element.evaluate(computed, PROPS);
    found.push([name, element]);
  }
  const rings = await focusRings(page, found.map(([, element]) => element));
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ]);
  for (const [i, [name, element]] of found.entries()) {
    result[name].focus = rings[i];
    result[name].reducedMotion = await element.evaluate(motion);
  }
  await page.emulateMediaFeatures([]);
  return result;
}

/**
 * Fails when a font family that text in the demo section asks for has no loaded
 * face: a misspelt bundled family falls back without any other sign.
 */
async function checkFonts(page, theme, scope) {
  const fonts = await page.$eval(scope, async (root) => {
    await document.fonts.ready;
    const generic = /^(serif|sans-serif|monospace|cursive|system-ui|ui-.+)$/;
    const unquote = (name) => name.trim().replace(/^["']|["']$/g, '');
    const loaded = new Set(
      [...document.fonts]
        .filter((face) => face.status === 'loaded')
        .map((face) => unquote(face.family)),
    );
    const used = [root, ...root.querySelectorAll('*')]
      .filter((el) =>
        [...el.childNodes].some(
          (node) => node.nodeType === 3 && node.textContent.trim(),
        ),
      )
      .map((el) => unquote(getComputedStyle(el).fontFamily.split(',')[0]))
      .filter((name) => !generic.test(name));
    return [...new Set(used)].map((name) => [name, loaded.has(name)]);
  });
  for (const [name, ok] of fonts) {
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${theme} demo font "${name}"`);
    if (!ok) failures.add(`font "${name}" never loaded`);
  }
}

function report(heading, live, demo) {
  const keys = new Set([...Object.keys(live), ...Object.keys(demo)]);
  const lines = [...keys].map(
    (key) =>
      `${live[key] === demo[key] ? ' ' : '!'} ${key}: live=${live[key]} | demo=${demo[key]}`,
  );
  return `## ${heading}\n${lines.join('\n')}\n`;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 700));
const scrollWidth = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth);

/**
 * Says so when a page overflows: Chrome then lays it out wider than the viewport
 * and zooms out, so the shot is not a true picture of that width.
 */
function noteOverflow(laidOut, theme, side, width) {
  if (laidOut > width) {
    console.log(
      `note: ${theme} ${side} page is laid out ${laidOut}px wide, not ${width}px: it overflows`,
    );
  }
}

async function shootOpen(page, trigger, file) {
  const { hover } = OPEN[component];
  // Not trigger.click(): on an overflowing mobile page the visual viewport is
  // offset inside the layout, and Puppeteer's aim is off by that much.
  const point = await trigger.evaluate((el) => {
    el.scrollIntoView({ block: 'center', inline: 'center' });
    // mousedown, not click: a daisyUI dropdown trigger stops taking pointer
    // events once focused, so no click follows.
    el.addEventListener('mousedown', () => (el.dataset.pressed = ''), {
      once: true,
    });
    const box = el.getBoundingClientRect();
    return {
      x: box.x + box.width / 2 - visualViewport.offsetLeft,
      y: box.y + box.height / 2 - visualViewport.offsetTop,
    };
  });
  if (hover) await page.mouse.move(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  const reached = await trigger.evaluate(
    (el, hover) => (hover ? el.matches(':hover') : 'pressed' in el.dataset),
    hover,
  );
  if (!reached) failures.add(`the mouse missed the trigger for ${file}`);
  await settle();
  await page.screenshot({ path: file, ...(file.endsWith('.webp') && { quality: 70 }) });
  console.log(file);
}

/** Returns false when the live site has no page for this component. */
async function shootLive(page, theme, file) {
  const { query, attribute } = THEMES[theme];
  // Some Eva entries are "blocks" rather than "components".
  for (const section of ['components', 'blocks']) {
    // post=0 turns off bloom, grain and vignette, which the demo does not have.
    const url = `${LIVE}/${section}/${component}?theme=${query}&post=0`;
    const response = await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 60_000,
    });
    if (response.status() === 404) continue;
    if (!response.ok()) {
      throw new Error(`${url} answered ${response.status()}`);
    }
    await page.waitForSelector(`.eu-shell[data-theme="${attribute}"]`);
    // The sticky top bar would otherwise cover the page title.
    await page.addStyleTag({ content: 'header { position: static !important }' });
    await capture(page, 'main.eu-main', file);
    return true;
  }
  return false;
}

const directory = path.resolve(values.out, component);
// Selectors given by hand are a one-off look: what is fetched for them goes to
// the output folder and leaves the saved values alone.
const baseline =
  values.live && values.refresh ? directory : path.resolve(values.baselines, component);
const liveFile = path.join(baseline, 'live.json');
const expectedFile = path.join(baseline, 'expected.json');
const combos = Object.keys(THEMES).flatMap((theme) =>
  VIEWPORTS.map((viewport) => ({ theme, viewport, key: `${theme} ${viewport.width}` })),
);
const saved = values.refresh ? null : await readJson(liveFile);
const wanted = JSON.stringify(parts);
if (!values.refresh && (!saved || saved.parts !== wanted)) {
  console.error(
    `screenshots: failed\n${saved ? 'the parts to compare changed since' : 'there are no'} saved live values in ${path.relative(ROOT, liveFile)}: run again with --refresh (needs www.ff.bio)`,
  );
  process.exit(1);
}

const run = deadline('screenshots', Number(values.deadline));
run.step('find the demo page');
const pathname = await findDemoPage();
await mkdir(directory, { recursive: true });
if (values.refresh) await mkdir(baseline, { recursive: true });
run.step('start the demo server');
const demo = await startDemo();
const browsers = [];
const external = new Set();
const scope = `[data-component="${component}"]`;

async function launch() {
  const browser = await puppeteer.launch({
    ...(process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: 'chrome' }),
    protocolTimeout: 600_000,
  });
  browsers.push(browser);
  run.watch(browser);
  return browser;
}

/** The live side of one theme at one width, fetched and saved with its shots. */
async function fetchLive(browser, { theme, viewport }) {
  const { suffix, width } = viewport;
  const shot = (name) => path.join(baseline, `${theme}-${name}${suffix}.webp`);
  const page = await browser.newPage();
  await page.bringToFront();
  // a cached live page answers 304 on the second load
  await page.setCacheEnabled(false);
  await page.setViewport(viewport);
  if (!(await shootLive(page, theme, shot('live')))) return { live: false };
  const result = { live: true, overflow: await scrollWidth(page) };
  if (parts.length) result.styles = await measure(page, 'live', 'main.eu-main');
  if (component === 'topo-map') {
    result.fixture = await readTopoFixture(page, 'main.eu-main');
  }
  if (CHARTS.includes(component)) {
    result.cards = await readCards(page, 'main.eu-main', component, width);
  }
  if (OPEN[component]) {
    const trigger = await page.waitForSelector(
      `main.eu-main button ::-p-text(${OPEN[component].live})`,
    );
    await shootOpen(page, trigger, shot('live-open'));
  }
  return result;
}

/** One theme at one width, in a browser of its own so the six run at once. */
async function pass(combo) {
  const { theme, viewport, key } = combo;
  const { suffix, width } = viewport;
  const file = (name) => path.join(directory, `${theme}-${name}${suffix}.png`);
  const result = { styles: [], cards: [], live: null };
  run.step(`${key}: start the browser`);
  const browser = await launch();
  const page = await browser.newPage();
  // Everything the demo asks for must come from its own server.
  page.on('request', (request) => {
    const url = request.url();
    if (/^(https?|wss?):/.test(url)) {
      if (new URL(url).hostname !== '127.0.0.1') external.add(url);
    }
  });
  await page.setViewport(viewport);
  run.step(`${key}: demo`);
  await shootDemo(page, demo.url + pathname, theme, file('demo'));
  noteOverflow(await scrollWidth(page), theme, 'demo', width);
  await checkFonts(page, theme, scope);
  const demoStyles = await measure(page, 'demo', scope);
  const demoFixture =
    component === 'topo-map' && (await readTopoFixture(page, scope));
  const demoCards =
    CHARTS.includes(component) &&
    (await readCards(page, scope, component, width));
  if (OPEN[component]) {
    await shootOpen(page, await page.$(OPEN[component].demo), file('demo-open'));
  }

  let live = saved?.combos[key];
  if (values.refresh) {
    run.step(`${key}: live`);
    live = await fetchLive(browser, combo);
  }
  result.live = live;
  await browser.close();
  if (!live.live) {
    console.log(`no live Eva page for "${component}" (${theme})`);
    return result;
  }
  noteOverflow(live.overflow, theme, 'live', width);
  if (parts.length) {
    for (const name of Object.keys(demoStyles)) {
      const pair = [live.styles[name], demoStyles[name]].map((value) =>
        typeof value === 'string' ? { media: value } : (value ?? {}),
      );
      result.styles.push(report(`${key} ${name}`, ...pair));
    }
  }
  if (demoFixture) {
    for (const [name, styled] of Object.entries(demoFixture)) {
      const lines = [];
      for (const [prop, value] of Object.entries(styled)) {
        const other = live.fixture[name]?.[prop];
        if (other === value) continue;
        // The live page has variable Geist and draws the root's weight 460;
        // the demo's static faces draw 500, a fraction of a pixel wider.
        const near =
          (prop === 'width' || prop === 'height') &&
          Math.abs(parseFloat(other) - parseFloat(value)) < 0.5;
        if (!near) lines.push(`! ${prop}: live=${other} | demo=${value}`);
      }
      if (lines.length) {
        result.styles.push(`## ${key} fixture ${name}\n${lines.join('\n')}\n`);
      }
    }
    console.log(`body parts ${key}: ${Object.keys(demoFixture).length} elements`);
  }
  if (demoCards) {
    const compared = compareCards(key, live.cards, demoCards);
    console.log(`cards ${key}: ${compared.summary}`);
    result.cards.push(compared.text);
  }
  return result;
}

let unexpected = [];
try {
  const results = await Promise.all(combos.map(pass));
  run.step('write the report');
  if (values.refresh) {
    await writeJson(liveFile, {
      fetched: new Date().toISOString().slice(0, 10),
      parts: wanted,
      combos: Object.fromEntries(combos.map(({ key }, i) => [key, results[i].live])),
    });
  }
  for (const url of external) {
    failures.add(`the demo requested another host: ${url}`);
  }
  if (!external.size) console.log('ok   the demo requested no other host');

  // the saved live shots sit beside the demo's, for index.html
  const rows = [];
  for (const [i, { theme, viewport }] of combos.entries()) {
    const { suffix, width } = viewport;
    const figure = async (name, caption) => {
      const png = `${theme}-${name}${suffix}.${name.startsWith('live') ? 'webp' : 'png'}`;
      if (name.startsWith('live') && baseline !== directory) {
        await copyFile(path.join(baseline, png), path.join(directory, png));
      }
      return `<figure><figcaption>${caption}</figcaption><img src="${png}"></figure>`;
    };
    const hasLive = results[i].live.live;
    let body = await figure('demo', 'demo');
    body += hasLive ? await figure('live', 'live') : '<p>No live Eva page.</p>';
    if (OPEN[component]) {
      body += await figure('demo-open', 'demo, open');
      if (hasLive) body += await figure('live-open', 'live, open');
    }
    rows.push(`<h2>${theme} at ${width}px</h2><div>${body}</div>`);
  }

  const expected = (await readJson(expectedFile)) ?? [];
  const texts = {
    styles: results.flatMap((r) => r.styles).join('\n'),
    cards: results.flatMap((r) => r.cards).join('\n'),
  };
  if (values.accept) await acceptLines(expectedFile, expected, texts);
  const verdict = judge(texts, (await readJson(expectedFile)) ?? []);
  unexpected = verdict.unexpected;
  for (const [name, text] of Object.entries(verdict.texts)) {
    if (!text) continue;
    const file = path.join(directory, `${name}.txt`);
    await writeFile(file, text);
    console.log(file);
  }
  console.log(
    `differences: ${verdict.expected} expected, ${unexpected.length} unexpected`,
  );
  if (verdict.gone) {
    console.log(`note: ${verdict.gone} expected differences no longer occur`);
  }
  if (saved) console.log(`live values saved ${saved.fetched}; --refresh fetches them again`);

  const index = path.join(directory, 'index.html');
  await writeFile(
    index,
    `<!doctype html><meta charset="utf-8"><title>${component}</title>
<style>
  body { background: #777; font-family: sans-serif; }
  div { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
  figure { margin: 0; }
  img { max-width: 100%; }
</style>
<h1>${component}</h1>
${rows.join('\n')}
`,
  );
  console.log(index);
} finally {
  run.step('close the browsers and demo server');
  await Promise.all(browsers.map((browser) => browser.close().catch(() => {})));
  demo.stop();
  run.done();
}

if (failures.size || unexpected.length) {
  console.error(['screenshots: failed', ...failures, ...unexpected].join('\n'));
  process.exit(1);
}
console.log('screenshots: ok');
// a handle left by a browser or the server must not keep a passed run alive
process.exit(0);
