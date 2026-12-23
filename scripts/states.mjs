#!/usr/bin/env node
// Drives the hover and open states of the demo that popups.mjs does not, with a
// real mouse, in all three themes. Hover: Eva hovers buttons, the connector
// bars, the System Map nodes, the map controls and markers, and nothing else changes.
// Open: accordion, collapsible, emergency takeover, Topo Map fullscreen.
//   node scripts/states.mjs [--deadline <seconds>] [--serial]
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';
import { eachTheme } from './themes.mjs';

const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const { values } = parseArgs({
  options: { deadline: { type: 'string', default: '240' }, serial: { type: 'boolean', default: false } },
});

const section = (name) => `[data-component="${name}"]`;
// page, name, element to hover, element to read, what to read, expected in Original
// and in Modern and Mono: 'same' (nothing painted changes) or the reference CSS's
// own hover declarations, with its tokens resolved on the element. Where Modern
// and Mono differ, the reference's rules do: its status strokes outrank the node hover,
// and the fullscreen button has its own. A child that starts with '::' is a
// pseudo-element of the hovered one.
const FLOW = { color: '#010302', backgroundColor: 'var(--eu-flow-mint)' };
const FLOW_FUI = { color: 'var(--fx-white)', backgroundColor: 'var(--fx-grey-dim)' };
const MAP_VIEW = { color: 'var(--tm-ink)', backgroundColor: 'rgba(240, 135, 36, 0.14)' };
// in the floating view switcher, where the demo's maps put it, the border stays soft
const MAP_FS = { color: 'var(--tm-ink)', backgroundColor: 'rgba(240, 135, 36, 0.14)', borderLeftColor: 'var(--tm-border-soft)' };
const MAP_FS_FUI = { color: 'var(--tm-ink)', backgroundColor: 'rgba(255, 255, 255, 0.08)', borderLeftColor: 'rgba(255, 255, 255, 0.28)' };
const HOVER = [
  ['actions', 'button', `${section('button')} .btn:not(:disabled)`, null, 'filter', { filter: 'brightness(1.12)' }],
  ['actions', 'toggle-group', `${section('toggle-group')} .btn`, null, 'paint', 'same'],
  ['actions', 'segmented-control', `${section('segmented-control')} .eva-seg-item`, null, 'paint', 'same'],
  ['navigation', 'tabs', `${section('tabs')} .tab:not(.tab-active)`, null, 'paint', 'same'],
  ['instruments', 'connectors', `${section('connectors')} .eu-cb-bar:not(:disabled)`, null, 'filter', { filter: 'brightness(1.2)' }],
  ['instruments', 'system-map', `${section('system-map')} .eu-sm-slab`, '.eu-sm-slab-shape', 'paint', { stroke: 'var(--sm-select)' }, 'same'],
  ['instruments', 'system-map core', `${section('system-map')} .eu-sm-core`, '.eu-sm-core-shape', 'paint', { stroke: 'var(--sm-select)' }, 'same'],
  ['instruments', 'flow', `${section('flow')} .react-flow__controls-button:not(:disabled)`, null, 'paint', FLOW, FLOW_FUI],
  ['instruments', 'topo-map', `${section('topo-map')} .eu-tm-view-btn:not([aria-pressed="true"])`, null, 'paint', MAP_VIEW],
  ['instruments', 'topo-map fullscreen button', `${section('topo-map')} .eu-tm-floating-views .eu-tm-fs-btn`, null, 'paint', MAP_FS, MAP_FS_FUI],
  ['instruments', 'topo-map marker', `${section('topo-map')} .eu-tm-hotspot:not([data-locked])`, '::after', 'paint', { borderTopColor: 'var(--tm-mint)' }],
];
// everything a hover rule could visibly change, on the element and what it holds
const PAINT = ['filter', 'color', 'backgroundColor', 'backgroundImage', 'borderTopColor', 'borderBottomColor',
  'borderLeftColor', 'borderRightColor', 'boxShadow', 'outlineStyle', 'opacity', 'transform', 'scale',
  'textDecorationLine', 'stroke', 'strokeWidth', 'fill'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const run = deadline('states', Number(values.deadline));
run.step('start the demo server');
const demo = await startDemo();
const browsers = [];
const failures = [];

try {
  run.step('start the browsers');
  await eachTheme(THEMES, async (theme, log) => {
    const browser = await puppeteer.launch(
      process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
    );
    run.watch(browser);
    browsers.push(browser);
    const page = await browser.newPage();
    await page.setViewport({ width: 1100, height: 800 });
    page.setDefaultTimeout(20_000);
    // a cold dev server on a loaded machine takes longer to serve the first page
    page.setDefaultNavigationTimeout(90_000);
    const equal = (name, actual, expected) => {
      const ok = actual === expected;
      log(`${ok ? 'ok  ' : 'FAIL'} ${theme} ${name}: ${actual}${ok ? '' : ` (expected ${expected})`}`);
      if (!ok) failures.push(name);
    };
    let current;
    const open = async (route) => {
      if (route === current) return;
      current = route;
      await page.goto(`${demo.url}/${route}?theme=${theme}`);
      await page.waitForSelector(`html[data-theme="${theme}"]`);
      await page.waitForSelector('nav[aria-label="Component groups"]');
      await sleep(800);
    };
    const paint = (target, child) =>
      page.$eval(
        target,
        (el, child, props) => {
          const pseudo = child?.startsWith('::') ? child : null;
          const root = child && !pseudo ? el.querySelector(child) : el;
          const styles = [root, ...root.querySelectorAll('*')].map((node) => getComputedStyle(node));
          if (pseudo) styles.push(getComputedStyle(root, pseudo));
          return JSON.stringify(styles.map((style) => props.map((p) => style[p])));
        },
        child,
        PAINT,
      );
    // the computed value of each expected declaration, beside what the element has
    const declared = (target, child, expected) =>
      page.$eval(
        target,
        (el, child, expected) => {
          const pseudo = child?.startsWith('::') ? child : null;
          const node = child && !pseudo ? el.querySelector(child) : el;
          const probe = document.body.appendChild(document.createElement('span'));
          const out = Object.entries(expected).map(([prop, value]) => {
            probe.style[prop] = value.replace(/var\((--[\w-]+)\)/g, (_, token) => getComputedStyle(node).getPropertyValue(token));
            return [prop, getComputedStyle(node, pseudo)[prop], getComputedStyle(probe)[prop] || `unresolved ${value}`];
          });
          probe.remove();
          return out;
        },
        child,
        expected,
      );
    // how many of these a person can see: rendered, not hidden or transparent, and with a size
    const shown = (selector) =>
      page.$$eval(selector, (all) =>
        all.filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 1 && r.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        }).length,
      );
    const visible = async (selector) => {
      await page.waitForSelector(selector);
      await page.$eval(selector, (el) => el.scrollIntoView({ block: 'center' }));
      await sleep(400);
    };

    for (const [route, name, all, child, what, original, fui] of HOVER) {
      const expected = theme === 'eva-original' ? original : (fui ?? original);
      run.step(`${theme} hover ${name}`);
      await open(route);
      await page.mouse.move(0, 0);
      await page.waitForSelector(all);
      // the first one the mouse can reach: the connector wall crops its edge bars
      await page.$$eval(all, (els) => {
        for (const el of els) {
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          if (el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) {
            el.setAttribute('data-states', '');
            return;
          }
        }
      });
      const target = `${all}[data-states]`;
      await visible(target);
      const before = await paint(target, child);
      await (await page.$(target)).hover();
      await sleep(400);
      const after = await paint(target, child);
      const hit = await page.$eval(target, (el) => el.matches(':hover'));
      equal(`${name} hover reaches it`, hit, true);
      if (expected === 'same') equal(`${name} hover changes nothing`, after === before, true);
      else {
        if (what === 'paint') equal(`${name} hover changes the paint`, after !== before, true);
        for (const [prop, actual, wanted] of await declared(target, child, expected)) equal(`${name} hover ${prop}`, actual, wanted);
      }
    }

    // a hovered marker also shows its brackets and takes over its map's callout
    run.step(`${theme} topo marker callout`);
    await open('instruments');
    const marker = `${section('topo-map')} .eu-tm-hotspot[data-states]`;
    const callout = ':has(> .eu-tm-hotspot[data-states]) > .eu-tm-callout';
    const brackets = () => shown(`${marker} .eu-tm-brackets`);
    // the name a person reads on the callout; a map with a pinned marker keeps one up
    const reading = async () =>
      (await shown(callout)) ? page.$eval(`${callout} .eu-tm-callout-name`, (el) => el.textContent.trim()) : '';
    await page.mouse.move(0, 0);
    await visible(marker);
    const label = await page.$eval(marker, (el) => el.getAttribute('aria-label').split(', coordinates')[0]);
    const resting = await reading();
    equal('topo-map marker brackets before hover', await brackets(), 0);
    equal('topo-map marker callout names another before hover', resting !== label, true);
    await (await page.$(marker)).hover();
    await sleep(600);
    equal('topo-map marker brackets on hover', await brackets(), 1);
    equal('topo-map marker callout on hover', await reading(), label);
    await page.mouse.move(0, 0);
    await sleep(600);
    equal('topo-map marker brackets on leave', await brackets(), 0);
    equal('topo-map marker callout on leave', await reading(), resting);

    // a chart plot mounts its tooltip under the pointer and drops it on leave
    for (const name of ['area-chart', 'bar-chart', 'line-chart']) {
      run.step(`${theme} hover ${name}`);
      await open('instruments');
      const plot = `${section(name)} .eu-ac-plot`;
      const tips = () => shown(`${section(name)} .eu-ac-tip`);
      await page.mouse.move(0, 0);
      await visible(plot);
      await (await page.$(plot)).hover();
      await sleep(400);
      equal(`${name} tooltip on hover`, await tips(), 1);
      await page.mouse.move(0, 0);
      await sleep(400);
      equal(`${name} tooltip gone on leave`, await tips(), 0);
    }

    // an interactive Hex Field lights the cells near the pointer and lets them go on
    // leave. The field animates, so each reading averages 20 samples, over 0.6s, of a patch
    // of canvas away from the lit centre, and the glow has to clear a wide margin.
    for (const title of ['QUOTA HOLDING', 'SHIELD BREACHED']) {
      const name = `hex-field ${title}`;
      run.step(`${theme} hover ${name}`);
      await open('instruments');
      await page.mouse.move(0, 0);
      const canvas = await page.evaluateHandle(
        (root, title) =>
          [...document.querySelectorAll(`${root} .eu-atf`)].find((el) => el.textContent.includes(title))?.querySelector('canvas'),
        section('hex-field'),
        title,
      );
      await canvas.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await sleep(600);
      const brightness = () =>
        canvas.evaluate(async (el) => {
          const [w, h] = [el.width * 0.08, el.height * 0.08].map(Math.round);
          let sum = 0;
          for (let i = 0; i < 20; i++) {
            const { data } = el.getContext('2d').getImageData(el.width * 0.18 - w / 2, el.height * 0.65 - h / 2, w, h);
            for (let p = 0; p < data.length; p += 4) sum += (data[p] + data[p + 1] + data[p + 2]) / 3;
            await new Promise((resolve) => setTimeout(resolve, 30));
          }
          return Math.round(sum / (20 * w * h));
        });
      const box = await canvas.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x + r.width * 0.18, y: r.y + r.height * 0.65 };
      });
      const rest = await brightness();
      await page.mouse.move(box.x, box.y);
      await sleep(400);
      const lit = await brightness();
      await page.mouse.move(0, 0);
      await sleep(400);
      const left = await brightness();
      const readings = `${rest} to ${lit} to ${left}`;
      equal(`${name} lights up under the pointer (${readings})`, lit > rest * 1.5 && lit > rest + 20, true);
      equal(`${name} goes out on leave (${readings})`, left < (rest + lit) / 2, true);
    }

    run.step(`${theme} accordion and collapsible`);
    await open('navigation');
    const height = (selector) => page.$eval(selector, (el) => el.getBoundingClientRect().height);
    for (const [name, item] of [
      ['accordion', `${section('accordion')} .collapse:nth-of-type(2)`],
      ['collapsible', `${section('collapsible')} .collapse`],
    ]) {
      await visible(item);
      const input = `${item} > input`;
      const isOpen = () => page.$eval(input, (el) => el.checked);
      // start closed: the collapsible specimen begins open
      if (await isOpen()) {
        await page.click(input);
        await sleep(600);
      }
      const content = `${item} > .collapse-content`;
      const closed = await height(item);
      const hidden = await shown(content);
      await page.click(input);
      await sleep(600);
      equal(`${name} body hidden while closed`, hidden, 0);
      equal(`${name} opens`, (await isOpen()) && (await height(item)) > closed + 10, true);
      equal(`${name} body seen when open`, await shown(content), 1);
    }

    run.step(`${theme} emergency`);
    await open('instruments');
    const raise = `${section('emergency')} button`;
    await visible(raise);
    await page.click(raise);
    await sleep(2000);
    equal('emergency opens', await shown('dialog.eu-emg[open]'), 1);
    await page.click('.eu-emg-ack');
    await sleep(800);
    equal('emergency closes', await shown('dialog.eu-emg'), 0);

    run.step(`${theme} topo fullscreen`);
    const enter = `${section('topo-map')} .eu-tm-fs-btn`;
    await visible(enter);
    await page.click(enter);
    await sleep(800);
    equal('topo-map fullscreen opens', await shown('dialog.eu-tm-fs-dialog[open]'), 1);
    await page.keyboard.press('Escape');
    await sleep(800);
    equal('topo-map fullscreen closes', await shown('dialog.eu-tm-fs-dialog'), 0);
  });
} finally {
  for (const browser of browsers) await browser.close();
  demo.stop();
}
run.done?.();
if (failures.length) {
  console.log(`states: failed (${failures.length})`);
  process.exit(1);
}
process.stdout.write('states: ok\n', () => process.exit(0));
