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
  options: { out: { type: 'string' }, deadline: { type: 'string', default: '200' } },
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

async function open(query, before) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  // the grain stands still under reduced motion, so two shots are comparable
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  if (before) await page.evaluateOnNewDocument(before);
  await page.goto(`${demo.url}/instruments?${query}`, { waitUntil: 'load' });
  await page.waitForSelector('nav[aria-label="Component groups"]');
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

try {
  demo = await startDemo();
  browser = await puppeteer.launch({
    headless: true,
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
console.log(failed ? 'post: FAILED' : 'post: ok');
process.exit(failed ? 1 : 0);
