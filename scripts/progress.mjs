#!/usr/bin/env node
// Checks the sizes and tones of daisyUI's <progress> in all three themes, from
// screenshot pixels: the fill lives in the browser's shadow tree, where no
// getComputedStyle reports its painted height, so the Ember tests cannot see it.
// Run by demo-app's `pnpm test`.
//   node scripts/progress.mjs [--deadline <seconds>]
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';

const { values } = parseArgs({
  options: { deadline: { type: 'string', default: '150' } },
});

const SECTION = '[data-component="progress"]';
const BARS = {
  sm: `${SECTION} .progress-sm`,
  md: `${SECTION} .progress:not(.progress-sm, .progress-lg)`,
  lg: `${SECTION} .progress-lg`,
};
// Track and fill heights in px, and the grey fill as painted, from
// reference/evangelion-react/styles: evangelion.css and evangelion-meter.css
// (Original: a 1px frame, filled to it), evangelion-themes.css (Modern, Mono).
const HAIRLINE = {
  sm: { track: 4, fill: 2 },
  md: { track: 5, fill: 3 },
  lg: { track: 10, fill: 8 },
};
const EVA = {
  'eva-original': {
    sm: { track: 6, fill: 4 },
    md: { track: 12, fill: 10 },
    lg: { track: 18, fill: 16 },
    grey: '153,145,138',
    // --eu-muted is 62% over the background (about 153.6,145.4,138.3), so the
    // painted byte depends on how the rasteriser rounds
    greyTolerance: 1,
  },
  'eva-modern': { ...HAIRLINE, grey: '113,113,123' },
  'eva-mono': { ...HAIRLINE, grey: '74,74,74' },
};

/**
 * The bar's height, how many of its pixel rows the fill paints (rows where a
 * filled column differs from an empty one) and the colour of the first of them.
 */
async function measure(page, selector) {
  const bar = await page.waitForSelector(selector);
  const png = await bar.screenshot({ encoding: 'base64' });
  return bar.evaluate(async (element, data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = new OffscreenCanvas(
      image.width,
      image.height,
    ).getContext('2d');
    context.drawImage(image, 0, 0);
    // both between the marks of the scale, which sit every 10px
    const column = (x) =>
      Array.from({ length: image.height }, (_, y) =>
        context.getImageData(x, y, 1, 1).data.slice(0, 3).join(),
      );
    const filled = column(15);
    const empty = column(Math.floor(image.width / 10) * 10 - 5);
    const rows = filled.filter((pixel, y) => pixel !== empty[y]);
    return {
      track: element.getBoundingClientRect().height,
      fill: rows.length,
      colour: rows[0],
    };
  }, png);
}

const failures = [];
const check = (name, ok, got, expected) => {
  if (!ok) failures.push(name);
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${name}: ${got}${ok ? '' : `, expected ${expected}`}`,
  );
};
const equal = (name, got, expected) =>
  check(name, got === expected, got, expected);
// "r,g,b" strings, each channel within the tolerance
const nearColour = (name, got, expected, tolerance = 0) => {
  const want = expected.split(',').map(Number);
  const channels = got?.split(',').map(Number) ?? [];
  const ok =
    channels.length === want.length &&
    channels.every((c, i) => Math.abs(c - want[i]) <= tolerance);
  check(name, ok, got, expected);
};

const run = deadline('progress', Number(values.deadline));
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
  await page.setViewport({ width: 1100, height: 800, deviceScaleFactor: 1 });
  // the fill's width transition must not be caught half way
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ]);
  page.setDefaultTimeout(90_000);

  for (const [theme, eva] of Object.entries(EVA)) {
    run.step(`${theme} progress`);
    await page.goto(`${demo.url}/feedback?theme=${theme}&post=0`);
    await page.waitForSelector(`html[data-theme="${theme}"]`);
    for (const [size, selector] of Object.entries(BARS)) {
      const bar = await measure(page, selector);
      equal(`${theme} ${size} track height`, bar.track, eva[size].track);
      equal(`${theme} ${size} fill height`, bar.fill, eva[size].fill);
      // the demo's small bar is the grey one
      if (size === 'sm')
        nearColour(
          `${theme} grey fill`,
          bar.colour,
          eva.grey,
          eva.greyTolerance,
        );
    }
  }
} finally {
  run.step('close the browser and demo server');
  await browser?.close();
  demo.stop();
  run.done();
}

if (failures.length) {
  console.error(`progress: ${failures.length} failed: ${failures.join(', ')}`);
  process.exit(1);
}
// not waiting for the event loop: a helper Chrome leaves behind can hold the
// browser's stderr pipe open for minutes
process.stdout.write('progress: ok\n', () => process.exit(0));
