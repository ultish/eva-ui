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

let url = '';
async function open(next) {
  if (next !== url) await page.goto((url = next), { waitUntil: 'networkidle2' });
  else await page.reload({ waitUntil: 'networkidle2' });
}

for (const [theme, query] of Object.entries(THEMES)) {
  for (const [name, livePage, liveSel, demoPage, demoSel] of CONTROLS) {
    await open(`${LIVE}/${livePage}?theme=${query}&post=0`);
    const a = await measure(liveSel);
    await open(`${demo}/${demoPage}?theme=${theme}`);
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
    console.log(`\n## ${theme} ${name}`);
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      console.log(`${a[key] === b[key] ? ' ' : '!'} ${key}: live=${a[key]} | demo=${b[key]}`);
    }
  }
}
await browser.close();
