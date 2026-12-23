#!/usr/bin/env node
// Prints the computed styles of each form control on the demo and on the live
// Eva page, at rest and with keyboard focus, in all three themes.
// usage: node scripts/controls.mjs <demo-url> [--shots <dir>]
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { shots: { type: 'string' } },
});
const demo = positionals[0];
if (!demo) {
  console.error('usage: node scripts/controls.mjs <demo-url> [--shots <dir>]');
  process.exit(2);
}
const LIVE = 'https://www.ff.bio/ui/evangelion/components';
const THEMES = { 'eva-original': 'original', 'eva-modern': 'modern', 'eva-mono': 'mono' };
// name, live page, live selector, demo page, demo selector
const CONTROLS = [
  ['button', 'button', '.eu-btn[data-variant="primary"]', 'actions', '[data-component="button"] .btn-primary'],
  ['button-disabled', 'button', '.eu-btn:disabled', 'actions', '[data-component="button"] .btn:disabled'],
  ['toggle', 'toggle-group', '.eu-toggle[aria-pressed="false"]', 'actions', '[data-component="toggle-group"] .btn[aria-pressed="false"]'],
  ['toggle-pressed', 'toggle-group', '.eu-toggle[aria-pressed="true"]', 'actions', '[data-component="toggle-group"] .btn[aria-pressed="true"]'],
  ['badge', 'badge', '.eu-badge', 'actions', '[data-component="badge"] .badge'],
  ['checkbox', 'checkbox', '.eu-check-box', 'forms', '.checkbox'],
  ['radio', 'radio', '.eu-radio-btn[aria-checked="true"]', 'forms', '.radio'],
  ['switch', 'switch', '.eu-switch[aria-checked="false"]', 'forms', '.toggle:not(:checked)'],
  ['switch-on', 'switch', '.eu-switch[aria-checked="true"]', 'forms', '.toggle:checked'],
  ['slider', 'slider', '.eu-slider-thumb', 'forms', '.range'],
  ['progress', 'progress', '.eu-prog-track', 'feedback', '.progress'],
  ['input', 'input', '.eu-input', 'forms', '[data-component="input"] .input'],
  ['textarea', 'input', '.eu-textarea', 'forms', '.textarea'],
  ['select', 'select', '.eu-select-trigger', 'forms', '.select'],
  ['label', 'input', '.eu-field-label', 'forms', '.fieldset-legend'],
];
const PROPS = [
  'width', 'height', 'padding', 'borderTopWidth', 'borderTopColor', 'borderBottomColor',
  'backgroundColor', 'color', 'fontSize', 'fontWeight', 'letterSpacing', 'opacity',
  'fontFamily', 'textTransform', 'boxShadow',
];

const browser = await puppeteer.launch({
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: 'chrome' }),
  headless: true,
});
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 900 });
page.setDefaultNavigationTimeout(90_000);

async function measure(selector) {
  const found = await page.waitForSelector(selector, { timeout: 8000 }).catch(() => null);
  if (!found) return { missing: selector };
  const rest = await found.evaluate((el, props) => {
    const s = getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, s[p]]));
  }, PROPS);
  // Tab until the control (or the native input inside it) has keyboard focus.
  await page.evaluate(() => document.activeElement?.blur());
  for (let i = 0; i < 150; i++) {
    await page.keyboard.press('Tab');
    const ring = await found.evaluate((el) => {
      const a = document.activeElement;
      if (a !== el && !el.contains(a)) return null;
      const s = getComputedStyle(a);
      return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} +${s.outlineOffset} on ${a.tagName}`;
    });
    if (ring) return { ...rest, focus: ring };
  }
  return { ...rest, focus: 'not reachable' };
}

// Where the slider's thumb and fill are painted, read from a screenshot so the
// demo's pseudo-elements and the live page's elements are measured the same way.
// thumbAt is the x of the thumb's centre and fillAt an x well inside the fill,
// both as fractions of the line's width.
async function paint(selector, thumbAt, fillAt) {
  const box = await (await page.waitForSelector(selector)).boundingBox();
  const clip = { x: box.x, y: box.y + box.height / 2 - 24, width: box.width, height: 48 };
  const png = await page.screenshot({ clip, encoding: 'base64', captureBeyondViewport: true });
  return page.evaluate(async (data, thumbAt, fillAt) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), image);
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const column = (x) => {
      const pixels = context.getImageData(x, 0, 1, image.height).data;
      const lit = [];
      for (let y = 0; y < image.height; y++) {
        const i = y * 4;
        const off = [0, 1, 2].reduce((sum, c) => sum + Math.abs(pixels[i + c] - pixels[c]), 0);
        if (off > 60) lit.push(y);
      }
      return { height: lit.length, centre: (lit[0] + lit.at(-1) + 1) / 2 };
    };
    const thumb = column(Math.round(image.width * thumbAt));
    const fill = column(Math.round(image.width * fillAt));
    return {
      thumbHeight: thumb.height,
      thumbAboveLine: fill.centre - thumb.centre,
      fillHeight: fill.height,
    };
  }, png, thumbAt, fillAt);
}

let url = '';
async function open(next) {
  if (next !== url) await page.goto((url = next), { waitUntil: 'networkidle2' });
  else await page.reload({ waitUntil: 'networkidle2' });
}

for (const [theme, query] of Object.entries(THEMES)) {
  for (const [name, livePage, liveSel, demoPage, demoSel] of CONTROLS) {
    await open(`${LIVE}/${livePage}?theme=${query}&post=0`);
    const a = await measure(liveSel);
    await open(`${demo}/${demoPage}?theme=${theme}&post=0`);
    const b = await measure(demoSel);
    if (values.shots && !b.missing) {
      await mkdir(values.shots, { recursive: true });
      // the measured control still has keyboard focus, so its ring is in the shot
      const section = (
        await page.evaluateHandle(
          (sel) => document.querySelector(sel).closest('[data-component]'),
          demoSel,
        )
      ).asElement();
      await section.screenshot({ path: path.join(values.shots, `${theme}-${name}-focus.png`) });
    }
    if (name === 'slider') {
      // the live page's first slider is at 74%, the demo's at 40%
      await open(`${LIVE}/${livePage}?theme=${query}&post=0`);
      await page.waitForSelector('.eu-slider-thumb');
      const live = await page.$eval('.eu-slider-thumb', (thumb) => {
        const line = thumb.parentElement.getBoundingClientRect();
        const box = thumb.getBoundingClientRect();
        const centre = box.x + box.width / 2 - line.x;
        return {
          at: centre / line.width,
          // how far the thumb's centre is to the right of the value
          aheadOfValue: centre - 0.74 * line.width,
          above: line.y + line.height / 2 - (box.y + box.height / 2),
        };
      });
      Object.assign(a, await paint('.eu-slider-track', live.at, 0.37));
      a.thumbAheadOfValue = Math.round(live.aheadOfValue * 2) / 2;
      a.thumbBoxAboveLine = Math.round(live.above * 2) / 2;
      await open(`${demo}/${demoPage}?theme=${theme}&post=0`);
      // a native range centres its thumb on the value, give or take half a thumb
      Object.assign(b, await paint(demoSel, 0.4, 0.2));
    }
    console.log(`\n## ${theme} ${name}`);
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      console.log(`${a[key] === b[key] ? ' ' : '!'} ${key}: live=${a[key]} | demo=${b[key]}`);
    }
  }
}
await browser.close();
// not waiting for the event loop: a helper Chrome leaves behind can hold the
// browser's stderr pipe open for minutes
process.stdout.write('', () => process.exit(0));
