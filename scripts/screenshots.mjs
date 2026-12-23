#!/usr/bin/env node
// Manual comparison of one demo component with the live Eva site. The agent
// loop uses `pnpm check:styles` (local reference CSS, no request to ff.bio).
// This script needs Chrome and network access to www.ff.bio. See docs/SCREENSHOTS.md.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { CHARTS, compareCards, readCards } from './chart-cards.mjs';
import { deadline } from './deadline.mjs';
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
  flow: [
    ...same('.eu-flow-stack', '.eu-flow-column', '.eu-flow-tag', '.eu-flow-listing-box',
      '.eu-flow-line', '.eu-flow-row[data-state="ok"] .eu-flow-cell',
      '.eu-flow-row[data-state="breach"] .eu-flow-cell', '.eu-flow-edge[data-state="ok"]',
      '.eu-flow-edge[data-state="breach"]', '.eu-flow-controls .react-flow__controls-button'),
    ['intrude', '.eu-flow-demo .eu-btn[data-variant="emergency"]', '[data-flow="intrusion"]'],
    ['purge', '.eu-flow-demo .eu-btn[data-variant="nominal"]', '[data-flow="purge"]'],
    ['fit', '.eu-flow-demo .eu-btn[data-variant="secondary"]', '[data-flow="fit"]'],
  ],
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
    'usage: pnpm screenshots <component> [--out <dir>] [--live <selector> --demo <selector>] [--deadline <seconds>]',
  );
  process.exit(2);
}

async function openDemo(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector(NAV, { timeout: 60_000 });
}

/** The path of the demo page that has a section for this component. */
async function findDemoPage(page, demo) {
  await openDemo(page, demo);
  const paths = await page.$$eval(NAV, (links) =>
    links.map((link) => new URL(link.href).pathname),
  );
  const found = new Set();
  for (const pathname of paths) {
    await openDemo(page, demo + pathname);
    const names = await page.$$eval('[data-component]', (sections) =>
      sections.map((section) => section.dataset.component),
    );
    if (names.includes(component)) return pathname;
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
  await openDemo(page, `${url}?theme=${theme}&post=0`);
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

/** Tabs from the top of the page until the element has keyboard focus. */
async function focusRing(page, element) {
  await page.evaluate(() => document.activeElement?.blur());
  for (let i = 0; i < 200; i++) {
    await page.keyboard.press('Tab');
    const ring = await element.evaluate((el) => {
      if (document.activeElement !== el) return null;
      const s = getComputedStyle(el);
      return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} +${s.outlineOffset}`;
    });
    if (ring) {
      await page.evaluate(() => document.activeElement.blur());
      return ring;
    }
  }
  return 'not reachable';
}

/** The element's animation and transition while reduced motion is preferred. */
async function reducedMotion(page, element) {
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ]);
  const result = await element.evaluate((el) => {
    const s = getComputedStyle(el);
    return `animation ${s.animationName} ${s.animationDuration}, transition ${s.transitionDuration}, running ${el.getAnimations({ subtree: true }).length}`;
  });
  await page.emulateMediaFeatures([]);
  return result;
}

/** Styles, keyboard focus and reduced motion of each part on the open page. */
async function measure(page, side, scope) {
  const result = { media: await page.evaluate(media) };
  for (const [name, live, demo] of parts) {
    const selector = `${scope} ${side === 'live' ? live : demo}`;
    const element = await page.$(selector);
    if (!element) {
      failures.add(`${side}: nothing matches "${selector}"`);
      continue;
    }
    // Styles first: measuring focus and motion changes the page's state.
    result[name] = {
      ...(await element.evaluate(computed, PROPS)),
      focus: await focusRing(page, element),
      reducedMotion: await reducedMotion(page, element),
    };
  }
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

/**
 * Says so when a page overflows: Chrome then lays it out wider than the viewport
 * and zooms out, so the shot is not a true picture of that width.
 */
async function noteOverflow(page, theme, side, width) {
  const laidOut = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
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
  await page.screenshot({ path: file });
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
const run = deadline('screenshots', Number(values.deadline));
run.step('start the demo server');
const demo = await startDemo();
let browser;
try {
  run.step('start the browser');
  browser = await puppeteer.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: 'chrome' },
  );
  run.watch(browser);
  const page = await browser.newPage();
  // Everything the demo asks for must come from its own server.
  const external = new Set();
  page.on('request', (request) => {
    const url = request.url();
    if (/^(https?|wss?):/.test(url)) {
      if (new URL(url).hostname !== '127.0.0.1') external.add(url);
    }
  });
  // The live site gets its own tab, so its requests are not counted as the demo's.
  const livePage = await browser.newPage();
  // a cached live page answers 304 on the second width
  await livePage.setCacheEnabled(false);
  await page.bringToFront();
  await page.setViewport(VIEWPORTS[0]);
  run.step('find the demo page');
  const pathname = await findDemoPage(page, demo.url);
  await mkdir(directory, { recursive: true });

  const rows = [];
  const styles = [];
  const cards = [];
  const scope = `[data-component="${component}"]`;
  for (const theme of Object.keys(THEMES)) {
    for (const viewport of VIEWPORTS) {
      const { suffix, width } = viewport;
      const file = (name) =>
        path.join(directory, `${theme}-${name}${suffix}.png`);
      const figure = (name, caption) =>
        `<figure><figcaption>${caption}</figcaption><img src="${theme}-${name}${suffix}.png"></figure>`;
      run.step(`demo ${theme} ${width}`);
      await page.bringToFront();
      await page.setViewport(viewport);
      await shootDemo(page, demo.url + pathname, theme, file('demo'));
      await noteOverflow(page, theme, 'demo', width);
      await checkFonts(page, theme, scope);
      const demoStyles = await measure(page, 'demo', scope);
      const demoFixture =
        component === 'topo-map' && (await readTopoFixture(page, scope));
      const demoCards =
        CHARTS.includes(component) &&
        (await readCards(page, scope, component, width));
      if (OPEN[component]) {
        await shootOpen(
          page,
          await page.$(OPEN[component].demo),
          file('demo-open'),
        );
      }

      run.step(`live ${theme} ${width}`);
      await livePage.bringToFront();
      await livePage.setViewport(viewport);
      const live = await shootLive(livePage, theme, file('live'));
      if (live) await noteOverflow(livePage, theme, 'live', width);
      let body = figure('demo', 'demo');
      body += live ? figure('live', 'live') : '<p>No live Eva page.</p>';
      if (live && parts.length) {
        const liveStyles = await measure(livePage, 'live', 'main.eu-main');
        for (const name of Object.keys(demoStyles)) {
          const pair = [liveStyles[name], demoStyles[name]].map((value) =>
            typeof value === 'string' ? { media: value } : (value ?? {}),
          );
          styles.push(report(`${theme} ${width} ${name}`, ...pair));
        }
      }
      if (demoFixture && live) {
        const liveFixture = await readTopoFixture(livePage, 'main.eu-main');
        let differences = 0;
        for (const [name, styled] of Object.entries(demoFixture)) {
          for (const [prop, value] of Object.entries(styled)) {
            const wanted = liveFixture[name]?.[prop];
            if (wanted === value) continue;
            // The live page has variable Geist and draws the root's weight 460;
            // the demo's static faces draw 500, a fraction of a pixel wider.
            const near =
              (prop === 'width' || prop === 'height') &&
              Math.abs(parseFloat(wanted) - parseFloat(value)) < 0.5;
            if (!near) differences++;
            styles.push(
              `! ${theme} ${width} fixture ${name} ${prop}: live=${wanted} | demo=${value}\n`,
            );
          }
        }
        console.log(
          `body parts ${theme} ${width}: ${Object.keys(demoFixture).length} elements, ${differences} differences`,
        );
        if (differences) {
          failures.add(`${theme} ${width}: body parts differ (styles.txt)`);
        }
      }
      if (demoCards && live) {
        const liveCards = await readCards(
          livePage,
          'main.eu-main',
          component,
          width,
        );
        const result = compareCards(`${theme} ${width}`, liveCards, demoCards);
        console.log(`cards ${theme} ${width}: ${result.summary}`);
        cards.push(result.text);
      }
      if (OPEN[component]) {
        body += figure('demo-open', 'demo, open');
        if (live) {
          const trigger = await livePage.waitForSelector(
            `main.eu-main button ::-p-text(${OPEN[component].live})`,
          );
          await shootOpen(livePage, trigger, file('live-open'));
          body += figure('live-open', 'live, open');
        }
      }
      rows.push(`<h2>${theme} at ${width}px</h2><div>${body}</div>`);
      if (!live) console.log(`no live Eva page for "${component}" (${theme})`);
    }
  }
  run.step('write the report');
  for (const url of external) {
    failures.add(`the demo requested another host: ${url}`);
  }
  if (!external.size) console.log('ok   the demo requested no other host');
  if (styles.length) {
    const file = path.join(directory, 'styles.txt');
    await writeFile(file, styles.join('\n'));
    console.log(file);
  }

  if (cards.length) {
    const file = path.join(directory, 'cards.txt');
    await writeFile(file, cards.join('\n'));
    console.log(file);
  }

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
  run.step('close the browser and demo server');
  await browser?.close();
  demo.stop();
  run.done();
}

if (failures.size) {
  console.error(`screenshots: failed\n${[...failures].join('\n')}`);
  process.exit(1);
}
// not waiting for the event loop: a helper Chrome leaves behind can hold the
// browser's stderr pipe open for minutes
process.stdout.write('screenshots: ok\n', () => process.exit(0));
