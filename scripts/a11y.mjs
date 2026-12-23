#!/usr/bin/env node
// Keyboard pass over every gallery page in all three themes, with real Tab
// presses. Fails when a focused control has no accessible name, when its focus
// indicator is not the one the reference CSS gives it (or is clipped away), and
// when something that takes the mouse cannot be reached with Tab.
//   node scripts/a11y.mjs [page ...] [--deadline <seconds>] [--serial] [--list]
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';
import { eachTheme } from './themes.mjs';

const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const PAGES = ['actions', 'forms', 'feedback', 'data', 'navigation', 'instruments'];
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    deadline: { type: 'string', default: '600' },
    serial: { type: 'boolean', default: false },
    list: { type: 'boolean', default: false },
  },
});
const pages = positionals.length ? positionals : PAGES;

// The rings, read from reference/evangelion-react/styles. `ink` is Eva's ring on
// button, a, input, textarea and [tabindex="0"] (evangelion.css); Modern and Mono
// narrow it to 1px yellow on the four tags only (evangelion-themes.css), so a
// focusable div or SVG group keeps the 2px ink one there.
const ink = { outline: '2px solid var(--eu-ink) 2px' };
const yellow = { outline: '1px solid var(--fx-yellow) 2px' };
// the last four stand in for a button or a field of Eva's, or (the popover's
// own box, focused by script) for nothing Eva styles: each takes the theme's ring
const TAGS = 'button, a, input, textarea, select, [role="button"], .choices, .ProseMirror, [role="dialog"]';
/** [selector of the focused element, element that shows the ring (null: itself), Original, Modern and Mono] */
const RINGS = [
  ['.eu-cb-wrap', null, { outline: '2px solid #fff -2px' }],
  ['.eu-cb-bar', null, { outline: '2px solid #fff 2px' }, { outline: '1px solid var(--fx-yellow) 1px' }],
  // Eva's accordion trigger is a button; daisyUI's input covers the whole item
  ['.collapse > input', '^', ink, yellow],
  ['.eu-sm-slab', '.eu-sm-slab-shape', { ...ink, stroke: 'var(--sm-select) 4px' }, { ...ink, stroke: 'var(--fx-white) 2px' }],
  ['.eu-sm-core', '.eu-sm-core-shape', { ...ink, stroke: 'var(--sm-select) 3px' }, { ...ink, stroke: 'var(--fx-white) 1px' }],
  ['.react-flow__node', ':is(.eu-flow-column, .eu-flow-listing-box)',
    { outline: '1px solid var(--eu-flow-mint-line) 4px' }, { outline: '1px solid var(--fx-yellow-mid) 4px' }],
  // not Eva's components (docs/COVERAGE.md)
  // the ring is on the frame, which the widget's content cannot cover
  ['.gdg-root', '< .eva-grid', ink],
  ['.ProseMirror', '< [data-milkdown-ember-editor]', ink, yellow],
  // the chamber card's clip would cut an outset ring off (docs/COVERAGE.md)
  ['.card.eva-card-chamber', null, { outline: '2px solid currentColor -8px' }],
];

/** Runs in the page: the focused element, what it looks like, and what it should. */
function inspect({ rings, fui, ink, yellow, tags }) {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  el.__a11yStop ??= (window.__a11yStops = (window.__a11yStops ?? 0) + 1);
  const rule = rings.find(([selector]) => el.matches(selector));
  const [selector, part] = rule ?? [];
  const shape = selector?.startsWith('.eu-sm-') ? el.querySelector(part) : null;
  const host = shape || !part ? el : part === '^' ? el.parentElement
    : part.startsWith('< ') ? el.closest(part.slice(2)) : el.querySelector(part);
  document.querySelector('[data-a11y-ring]')?.removeAttribute('data-a11y-ring');
  host.setAttribute('data-a11y-ring', '');
  const want = rule ? (fui ? (rule[3] ?? rule[2]) : rule[2]) : fui && el.matches(tags) ? yellow : ink;
  // resolve the expected colours through the browser, on the element itself
  const resolve = (value) => {
    const probe = document.createElement('span');
    probe.style.color = value;
    (host.closest('svg')?.parentElement ?? host.parentElement).append(probe);
    // custom properties are read where the element is, not on its parent
    const name = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
    if (name) probe.style.color = getComputedStyle(host).getPropertyValue(name);
    else if (value === 'currentColor') probe.style.color = getComputedStyle(host).color;
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  };
  const style = getComputedStyle(host);
  const problems = [];
  if (want.outline) {
    const [width, line, color, offset] = want.outline.split(' ');
    const expected = `${width} ${line} ${resolve(color)} ${offset}`;
    const actual = `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor} ${style.outlineOffset}`;
    if (actual !== expected) problems.push(`ring is "${actual}", expected "${expected}"`);
  }
  if (want.stroke) {
    const [color, width] = want.stroke.split(' ');
    const expected = `${resolve(color)} ${width}`;
    const painted = getComputedStyle(shape);
    const actual = `${painted.stroke} ${painted.strokeWidth}`;
    if (actual !== expected) problems.push(`stroke is "${actual}", expected "${expected}"`);
  }
  // an ancestor that clips can leave nothing of the ring on screen
  const box = host.getBoundingClientRect();
  const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
  if (box.width < 1 || box.height < 1) problems.push(`ring host is ${box.width}x${box.height}`);
  if (style.opacity === '0' || style.visibility === 'hidden') problems.push('ring host is invisible');
  const cut = [];
  for (let up = host.parentElement; up && up !== document.body && !shape; up = up.parentElement) {
    const s = getComputedStyle(up);
    if (s.overflowX === 'visible' && s.overflowY === 'visible' && s.clipPath === 'none') continue;
    const clip = up.getBoundingClientRect();
    const sides = [
      box.left - reach < clip.left - 0.5 && 'left',
      box.right + reach > clip.right + 0.5 && 'right',
      box.top - reach < clip.top - 0.5 && 'top',
      box.bottom + reach > clip.bottom + 0.5 && 'bottom',
    ].filter(Boolean);
    // Eva's wall and canvases cut bars and nodes at their edges, which still
    // leaves a ring to see. Fail when at most one side of it can be left.
    const gone = box.right <= clip.left || box.left >= clip.right || box.bottom <= clip.top || box.top >= clip.bottom;
    if (gone || sides.length > 2) cut.push(`${sides.join('+')} by .${[...up.classList].join('.')}`);
  }
  if (cut.length) problems.push(`ring clipped: ${cut.join('; ')}`);
  const section = el.closest('[data-component]')?.dataset.component ?? '(chrome)';
  const what = `${el.tagName.toLowerCase()}${[...el.classList].slice(0, 3).map((c) => '.' + c).join('')}`;
  return { stop: el.__a11yStop, section, what, problems };
}

/**
 * Whether the ring reaches the screen: computed styles say nothing about a ring
 * that a canvas or a later box paints over. Compare the pixels around its host
 * with the outline there and with it made transparent.
 */
async function painted(page) {
  const clip = await page.evaluate(() => {
    const host = document.querySelector('[data-a11y-ring]');
    const box = host.getBoundingClientRect();
    const style = getComputedStyle(host);
    const reach = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
    const left = Math.max(0, box.left - reach);
    const top = Math.max(0, box.top - reach);
    const width = Math.min(innerWidth, box.right + reach) - left;
    const height = Math.min(innerHeight, box.bottom + reach) - top;
    return width > 0 && height > 0 ? { x: left + scrollX, y: top + scrollY, width, height } : null;
  });
  if (!clip) return false;
  const shot = () => page.screenshot({ clip, encoding: 'base64', captureBeyondViewport: false });
  const shown = await shot();
  await page.evaluate(() => document.querySelector('[data-a11y-ring]').style.setProperty('outline-color', 'transparent', 'important'));
  const hidden = await shot();
  await page.evaluate(() => document.querySelector('[data-a11y-ring]').style.removeProperty('outline-color'));
  return shown !== hidden;
}

/** The name Chrome gives the focused element. */
async function accessibleName(cdp) {
  const { result } = await cdp.send('Runtime.evaluate', { expression: 'document.activeElement' });
  const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
  await cdp.send('Runtime.releaseObject', { objectId: result.objectId });
  return { name: nodes[0]?.name?.value?.trim() ?? '', role: nodes[0]?.role?.value };
}

/**
 * Runs in the page after tabbing: controls the Tab key never reached. A roving
 * group (radios, toggle group, lamps, tabs) counts as reached through one member.
 */
function unreached() {
  const native = 'button, a[href], input, select, textarea, summary, [tabindex], [contenteditable="true"], ' +
    '[role="button"], [role="switch"], [role="checkbox"], [role="radio"], [role="tab"], [role="menuitem"], [role="slider"]';
  const visible = (el) => el.checkVisibility({ visibilityProperty: true }) && el.getClientRects().length > 0;
  const seen = (el) => !!el.__a11yStop;
  const groupSeen = (el) => {
    if (el.type === 'radio' && el.name) return [...document.getElementsByName(el.name)].some(seen);
    const group = el.closest('[role="radiogroup"], [role="toolbar"], [role="tablist"], [role="group"], [role="listbox"], [role="menu"]');
    return el.getAttribute('tabindex') === '-1' && !!group && [...group.querySelectorAll(native)].some(seen);
  };
  const out = [];
  const describe = (el) => `${el.closest('[data-component]')?.dataset.component ?? '(chrome)'} ` +
    `${el.tagName.toLowerCase()}${[...el.classList].slice(0, 3).map((c) => '.' + c).join('')} "${el.textContent.trim().slice(0, 30)}"`;
  for (const el of document.querySelectorAll(native)) {
    if (seen(el) || !visible(el) || el.disabled || el.closest('[inert], dialog:not([open]), [popover]:not(:popover-open)')) continue;
    // focus targets a script moves to, never controls of their own
    if (el.getAttribute('tabindex') === '-1' && el.matches('dialog, [role="dialog"], .react-flow__pane')) continue;
    // the editor's content, and Crepe's own in-content controls (docs/COVERAGE.md)
    if (el.parentElement.closest('.ProseMirror')) continue;
    if (!groupSeen(el)) out.push(describe(el));
  }
  // mouse only: a pointer cursor on something that is not, and is not inside, a control
  for (const el of document.querySelectorAll('body *')) {
    if (getComputedStyle(el).cursor !== 'pointer' || !visible(el)) continue;
    if (getComputedStyle(el.parentElement).cursor === 'pointer') continue;
    if (el.closest(`${native}, label, .ProseMirror`) || el.querySelector(native)) continue;
    // a collapse's title lies under the input that toggles it
    if (el.closest('.collapse')?.querySelector(':scope > input')) continue;
    out.push(`mouse only: ${describe(el)}`);
  }
  return out;
}

// What only exists once opened: [page, the opener, how many openers to try]
const OPENED = [
  ['feedback', '[data-open="dialog"]'],
  ['feedback', '[data-open="alert-dialog"]'],
  ['feedback', '[data-component="toast"] button'],
  ['navigation', '[data-component="dropdown"] [role="button"]'],
  ['navigation', '[data-open="popover"]'],
  ['forms', '.choices[role="listbox"]'],
  ['instruments', '[data-component="emergency"] button'],
  ['instruments', '.eu-tm-fs-btn'],
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const run = deadline('a11y', Number(values.deadline));
run.step('start the demo server');
const demo = await startDemo();
const browsers = [];
const failures = [];

try {
  run.step('tab through the gallery');
  await eachTheme(THEMES, async (theme, log) => {
    const browser = await puppeteer.launch(
      process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
    );
    run.watch(browser);
    browsers.push(browser);
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    // a still page, so that only the ring differs between the two pixel reads
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    page.setDefaultTimeout(20_000);
    // a cold dev server optimises dependencies on the first visit
    page.setDefaultNavigationTimeout(90_000);
    const cdp = await page.createCDPSession();
    const fail = (line) => {
      log(`FAIL ${theme} ${line}`);
      failures.push(line);
    };
    const focused = () => page.evaluate(inspect, {
      rings: RINGS, fui: theme !== 'eva-original', ink, yellow, tags: TAGS,
    });
    const check = async (where, found, looked) => {
      const { name, role } = await accessibleName(cdp);
      const label = `${where} ${found.section} ${found.what}`;
      if (values.list) log(`     ${theme} ${label} [${role}] "${name}"`);
      if (!name) fail(`${label} [${role}]: no accessible name`);
      if (!looked.has(label)) {
        looked.add(label);
        if (!(await painted(page))) found.problems.push('no ring pixels on screen');
      }
      for (const problem of found.problems) fail(`${label} "${name}": ${problem}`);
    };
    const open = async (route) => {
      await page.goto(`${demo.url}/${route}?theme=${theme}&post=0`);
      await page.waitForSelector(`html[data-theme="${theme}"]`);
      await page.waitForSelector('nav[aria-label="Component groups"]');
      await sleep(800);
      // read the ring's end state, not a frame of its transition
      await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
    };
    for (const route of pages) {
      await open(route);
      let count = 0;
      const visited = new Set();
      // one pixel read for each kind of control in a section
      const looked = new Set();
      for (let i = 0; i < 600; i++) {
        await page.keyboard.press('Tab');
        const found = await focused();
        // the end of the page: focus left for the browser, or came round
        if (!found) {
          if (i > 3) break;
          continue;
        }
        if (visited.has(found.stop)) break;
        visited.add(found.stop);
        count++;
        // Crepe's own in-content controls, as in unreached() (docs/COVERAGE.md)
        if (await page.evaluate(() => !!document.activeElement.parentElement?.closest('.ProseMirror'))) continue;
        await check(route, found, looked);
      }
      for (const control of await page.evaluate(unreached)) fail(`${route} not reached with Tab: ${control}`);
      log(`${count ? 'ok  ' : 'FAIL'} ${theme} ${route}: ${count} tab stops`);
      if (!count) failures.push(`${route} has no tab stops`);
    }
    for (const [route, opener] of OPENED.filter(([route]) => pages.includes(route))) {
      await open(route);
      let there = false;
      for (let i = 0; i < 600 && !there; i++) {
        await page.keyboard.press('Tab');
        there = await page.evaluate((s) => document.activeElement.matches(s), opener);
      }
      if (!there) {
        fail(`${route} ${opener}: Tab never reaches the opener`);
        continue;
      }
      // Enter does not open a Choices list; ArrowDown does
      await page.keyboard.press(opener.startsWith('.choices') ? 'ArrowDown' : 'Enter');
      await sleep(900);
      // focus the script moved inside matched no key press of its own, so Tab on
      const looked = new Set();
      const visited = new Set();
      const key = opener.startsWith('.choices') || opener.includes('dropdown') ? null : 'Tab';
      // the dropdown's items follow its button; a listbox is walked with arrows
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press(key ?? (opener.includes('dropdown') ? 'Tab' : 'ArrowDown'));
        if (opener.startsWith('.choices')) continue;
        const found = await focused();
        if (!found || visited.has(found.stop)) continue;
        visited.add(found.stop);
        await check(`${route} opened`, found, looked);
      }
      if (opener.startsWith('.choices')) {
        const picked = await page.$$eval('.choices__list--dropdown .is-highlighted', (all) => all.length);
        if (!picked) fail(`${route} ${opener}: arrows highlight no option`);
      }
      log(`     ${theme} ${route} ${opener}: ${visited.size} stops opened`);
    }
  }, { serial: values.serial });
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  demo.stop();
}

process.stdout.write(`${failures.length ? `a11y: ${failures.length} failures` : 'a11y: ok'}\n`, () => process.exit(failures.length ? 1 : 0));
