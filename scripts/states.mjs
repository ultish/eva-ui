#!/usr/bin/env node
// Drives the hover and open states of the demo that popups.mjs does not, with a
// real mouse, in all three themes. Hover: Eva hovers buttons, the connector
// bars, the System Map nodes and the map controls, and nothing else changes.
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
// page, name, element to hover, element to read, property, expected in Original and
// in Modern and Mono: a value, 'changes' or 'same'. Where Modern and Mono differ,
// the reference's own rules do: its status strokes outrank the node hover, and
// the hovered map control changes type colour only in Modern.
const HOVER = [
  ['actions', 'button', `${section('button')} .btn:not(:disabled)`, null, 'filter', 'brightness(1.12)'],
  ['actions', 'toggle-group', `${section('toggle-group')} .btn`, null, 'filter', 'same'],
  ['actions', 'segmented-control', `${section('segmented-control')} .eva-seg-item`, null, 'filter', 'same'],
  ['navigation', 'tabs', `${section('tabs')} .tab:not(.tab-active)`, null, 'filter', 'same'],
  ['instruments', 'connectors', `${section('connectors')} .eu-cb-bar:not(:disabled)`, null, 'filter', 'brightness(1.2)'],
  ['instruments', 'system-map', `${section('system-map')} .eu-sm-slab`, '.eu-sm-slab-shape', 'stroke', 'changes', 'same'],
  ['instruments', 'flow', `${section('flow')} .react-flow__controls-button:not(:disabled)`, null, 'all', 'changes'],
  ['instruments', 'topo-map', `${section('topo-map')} .eu-tm-view-btn:not([aria-pressed="true"])`, null, 'all', 'changes'],
];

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
    const read = (target, child, prop) =>
      page.$eval(
        target,
        (el, child, prop) => {
          const style = getComputedStyle(child ? el.querySelector(child) : el);
          return prop === 'all'
            ? [style.filter, style.color, style.backgroundColor, style.borderTopColor].join(' ')
            : style[prop];
        },
        child,
        prop,
      );
    const visible = async (selector) => {
      await page.waitForSelector(selector);
      await page.$eval(selector, (el) => el.scrollIntoView({ block: 'center' }));
      await sleep(400);
    };

    for (const [route, name, all, child, prop, original, fui] of HOVER) {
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
      const before = await read(target, child, prop);
      await (await page.$(target)).hover();
      await sleep(400);
      const after = await read(target, child, prop);
      const hit = await page.$eval(target, (el) => el.matches(':hover'));
      equal(`${name} hover reaches it`, hit, true);
      if (expected === 'same') equal(`${name} hover changes nothing`, after, before);
      else if (expected === 'changes') equal(`${name} hover changes ${prop}`, after !== before, true);
      else equal(`${name} hover ${prop}`, after, expected);
    }

    // a chart plot mounts its tooltip under the pointer and drops it on leave
    for (const name of ['area-chart', 'bar-chart', 'line-chart']) {
      run.step(`${theme} hover ${name}`);
      await open('instruments');
      const plot = `${section(name)} .eu-ac-plot`;
      const tips = () => page.$$eval(`${section(name)} .eu-ac-tip`, (all) => all.length);
      await page.mouse.move(0, 0);
      await visible(plot);
      await (await page.$(plot)).hover();
      await sleep(400);
      equal(`${name} tooltip on hover`, await tips(), 1);
      await page.mouse.move(0, 0);
      await sleep(400);
      equal(`${name} tooltip gone on leave`, await tips(), 0);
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
      const closed = await height(item);
      await page.click(input);
      await sleep(600);
      equal(`${name} opens`, (await isOpen()) && (await height(item)) > closed + 10, true);
    }

    run.step(`${theme} emergency`);
    await open('instruments');
    const raise = `${section('emergency')} button`;
    await visible(raise);
    await page.click(raise);
    await page.waitForSelector('dialog.eu-emg[open]');
    equal('emergency opens', await page.$$eval('dialog.eu-emg[open]', (all) => all.length), 1);
    await sleep(2000);
    await page.click('.eu-emg-ack');
    await sleep(800);
    equal('emergency closes', await page.$$eval('dialog.eu-emg[open]', (all) => all.length), 0);

    run.step(`${theme} topo fullscreen`);
    const enter = `${section('topo-map')} .eu-tm-fs-btn`;
    await visible(enter);
    await page.click(enter);
    await sleep(800);
    equal('topo-map fullscreen opens', await page.$$eval('dialog.eu-tm-fs-dialog[open]', (all) => all.length), 1);
    await page.keyboard.press('Escape');
    await sleep(800);
    equal('topo-map fullscreen closes', await page.$$eval('dialog.eu-tm-fs-dialog[open]', (all) => all.length), 0);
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
console.log('states: ok');
process.exit(0);
