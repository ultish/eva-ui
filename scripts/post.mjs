#!/usr/bin/env node
// Drives the demo's post layer (eva-ember-post) in a WebGPU Chrome: it draws in
// Modern and Mono, the switch turns it off, and without WebGPU nothing changes.
//   node scripts/post.mjs [--out <dir>] [--deadline <seconds>]
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';

const { values } = parseArgs({
  options: { out: { type: 'string' }, deadline: { type: 'string', default: '400' } },
});
const out = values.out ?? (await mkdtemp(path.join(tmpdir(), 'eva-post-')));
await mkdir(out, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = false;
const equal = (name, actual, expected) => {
  const ok = actual === expected;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${actual}${ok ? '' : ` (expected ${expected})`}`);
};

let browser;
let demo;
const run = deadline('post', Number(values.deadline));

const SWITCH = '[data-post-switch]';
const READY = '.eu-post[data-ready]';

async function open(query, before, { route = 'instruments', motion = 'reduce' } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  // the grain stands still under reduced motion, so two shots are comparable
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion }]);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  if (before) await page.evaluateOnNewDocument(before);
  // no limit of their own: a slow load is not a fault, and the deadline bounds it
  await page.goto(`${demo.url}/${route}?${query}`, { waitUntil: 'load', timeout: 0 });
  await page.waitForSelector('nav[aria-label="Component groups"]', { timeout: 0 });
  await page.evaluate(() => document.fonts.ready);
  return { page, errors };
}

const count = (page, selector) => page.$$eval(selector, (all) => all.length);
const appears = (page, selector) =>
  page.waitForSelector(selector, { timeout: 15_000 }).then(
    () => true,
    () => false,
  );

/** Pixels of `b` that differ from `a` by more than 6 levels, brighter and darker. */
const compare = (page, a, b) =>
  page.evaluate(
    async (...shots) => {
      const [one, two] = await Promise.all(
        shots.map(async (data) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = new OffscreenCanvas(image.width, image.height);
          const context = canvas.getContext('2d');
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      let brighter = 0;
      let darker = 0;
      for (let i = 0; i < one.length; i += 4) {
        const d = two[i] + two[i + 1] + two[i + 2] - one[i] - one[i + 1] - one[i + 2];
        if (d > 18) brighter++;
        if (d < -18) darker++;
      }
      return { brighter, darker };
    },
    a,
    b,
  );

/**
 * The share of pixels the bloom pass itself lights inside each box (fractions of
 * `selector`'s box): the light layer shown unblended over an emptied page.
 */
async function lit(page, selector, boxes) {
  const el = await page.waitForSelector(selector);
  await el.evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await sleep(1500);
  const rect = await el.evaluate((node) => node.getBoundingClientRect().toJSON());
  const style = await page.addStyleTag({
    content: `header, nav, main { opacity: 0 }
      .eu-post-vignette, .eu-post-grain { display: none }
      .eu-post-light { mix-blend-mode: normal !important }`,
  });
  const shot = await page.screenshot({ encoding: 'base64' });
  await style.evaluate((node) => node.remove());
  return page.evaluate(
    async (data, r, all) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
      context.drawImage(image, 0, 0);
      return all.map(([x0, y0, x1, y1]) => {
        const w = Math.max(1, Math.round((x1 - x0) * r.width));
        const h = Math.max(1, Math.round((y1 - y0) * r.height));
        const d = context.getImageData(Math.round(r.x + x0 * r.width), Math.round(r.y + y0 * r.height), w, h).data;
        let n = 0;
        // above the page's own near-black
        for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 45) n++;
        return Math.round((1000 * n) / (w * h)) / 1000;
      });
    },
    shot,
    rect,
    boxes,
  );
}

try {
  demo = await startDemo();
  browser = await puppeteer.launch({
    headless: true,
    // or Page.navigate gives up after 180s, ahead of the deadline
    protocolTimeout: 0,
    executablePath:
      process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'].filter(
      (flag) => process.platform === 'darwin' || flag !== '--use-angle=metal',
    ),
  });

  run.watch(browser);
  run.step('probe');
  const probe = await open('theme=eva-modern&post=0');
  equal(
    'WebGPU adapter',
    await probe.page.evaluate(async () => !!(await navigator.gpu?.requestAdapter())),
    true,
  );
  await probe.page.close();

  for (const theme of ['eva-modern', 'eva-mono']) {
    run.step(theme);
    const { page, errors } = await open(`theme=${theme}`);
    equal(`${theme} layer draws`, await appears(page, READY), true);
    if (failed) break;
    await sleep(1500);
    for (const part of ['light', 'vignette', 'grain']) {
      equal(
        `${theme} ${part} visible`,
        await page.$eval(`.eu-post-${part}`, (el) => getComputedStyle(el).visibility),
        'visible',
      );
    }
    equal(
      `${theme} halation`,
      await page.$eval('html', (el) => el.dataset.halation),
      theme === 'eva-mono' ? 'off' : 'on',
    );
    const shot = () => page.screenshot({ encoding: 'base64' });
    const on = await shot();
    // bloom alone: the grain and vignette only hidden for this shot
    const style = await page.addStyleTag({
      content: '.eu-post-vignette, .eu-post-grain { display: none }',
    });
    const bloom = await shot();
    await style.evaluate((el) => el.remove());
    await page.click(SWITCH);
    await sleep(500);
    equal(`${theme} switched off: layers`, await count(page, '[class^="eu-post"]'), 0);
    const off = await shot();
    const all = await compare(page, off, on);
    const light = await compare(page, off, bloom);
    equal(`${theme} bloom brightens pixels (${light.brighter})`, light.brighter > 500, true);
    equal(`${theme} grain and vignette darken pixels (${all.darker})`, all.darker > 5000, true);
    await writeFile(path.join(out, `${theme}-on.png`), Buffer.from(on, 'base64'));
    await writeFile(path.join(out, `${theme}-off.png`), Buffer.from(off, 'base64'));
    await page.click(SWITCH);
    equal(`${theme} switched on again`, await appears(page, READY), true);
    await page.keyboard.press('p');
    await sleep(500);
    equal(`${theme} P key turns it off`, await count(page, '.eu-post'), 0);
    await page.keyboard.press('p');
    equal(`${theme} P key turns it on`, await appears(page, READY), true);
    // a full-viewport takeover (data-bloom-cover) takes the layer in with it
    await page.click('[data-component="emergency"] [data-raise="default"]');
    equal(`${theme} lifts into the takeover`, await appears(page, '.eu-emg > .eu-post-light'), true);
    await sleep(1500);
    await page.click('[data-component="emergency"] .eu-emg-ack');
    equal(`${theme} comes back after it`, await appears(page, '.eu-post > .eu-post-light'), true);
    equal(`${theme} errors`, errors.join('; '), '');
    await page.close();
  }

  for (const theme of ['eva-modern', 'eva-mono']) {
    for (const motion of ['reduce', 'no-preference']) {
      run.step(`${theme} ${motion}: sources`);
      const at = `${theme} ${motion}`;
      const map = await open(`theme=${theme}`, undefined, { motion });
      equal(`${at} map layer draws`, await appears(map.page, READY), true);
      await map.page.waitForSelector('.eu-tm-canvas[data-painted]');
      const [ground] = await lit(map.page, '.eu-tm-canvas', [[0.2, 0.2, 0.8, 0.8]]);
      equal(`${at} topo map glows (${ground})`, ground > 0.02, true);
      const [badge] = await lit(map.page, '.eu-tm-badge', [[0, 0, 1, 1]]);
      equal(`${at} topo badge glows (${badge})`, badge > 0.5, true);
      equal(`${at} map errors`, map.errors.join('; '), '');
      await map.page.close();

      const bars = await open(`theme=${theme}`, undefined, { route: 'feedback', motion });
      equal(`${at} progress layer draws`, await appears(bars.page, READY), true);
      // grey fills (the small bar; Mono's mint) are below the bloom threshold
      const values = theme === 'eva-mono' ? [['default', 1, 0.6], ['error', 3, 0.85]] : [['default', 1, 0.6], ['success', 2, 0.3], ['error', 3, 0.85], ['large', 5, 0.62]];
      for (const [name, n, value] of values) {
        // one bar at a time, or a neighbour's halo would light the part past the value
        await bars.page.$$eval(
          '[data-component="progress"] progress',
          (all, keep, percent) => all.forEach((bar, i) => bar.setAttribute('value', i === keep ? percent : 0)),
          n - 1,
          value * 100,
        );
        const [fill, rest] = await lit(bars.page, `[data-component="progress"] progress:nth-of-type(${n})`, [
          [0.05, 0, value - 0.05, 1],
          [value + 0.08, 0, 1, 1],
        ]);
        equal(`${at} progress ${name} glows to its value (${fill} / ${rest})`, fill > 0.5 && rest < 0.1, true);
      }
      equal(`${at} progress errors`, bars.errors.join('; '), '');
      await bars.page.close();
    }
  }

  run.step('off and without WebGPU');
  for (const [name, query] of [
    ['original', 'theme=eva-original'],
    ['?post=0', 'theme=eva-modern&post=0'],
  ]) {
    const { page, errors } = await open(query);
    await sleep(1000);
    equal(`${name} has no layer`, await count(page, '.eu-post'), 0);
    equal(`${name} errors`, errors.join('; '), '');
    await page.close();
  }

  const without = {
    'no navigator.gpu': () => delete Navigator.prototype.gpu,
    'no adapter': () => {
      navigator.gpu.requestAdapter = async () => null;
    },
  };
  for (const [name, before] of Object.entries(without)) {
    for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
      const { page, errors } = await open(`theme=${theme}`, before);
      await sleep(1500);
      equal(`${name} ${theme} layers`, await count(page, '[class^="eu-post"]'), 0);
      equal(`${name} ${theme} sections render`, (await count(page, '[data-component]')) > 5, true);
      equal(`${name} ${theme} errors`, errors.join('; '), '');
      await page.close();
    }
  }
} catch (error) {
  failed = true;
  console.log(`FAIL ${error.message}`);
} finally {
  await browser?.close();
  demo?.stop();
  run.done();
}
console.log(out);
process.stdout.write(`${failed ? 'post: FAILED' : 'post: ok'}\n`, () => process.exit(failed ? 1 : 0));
