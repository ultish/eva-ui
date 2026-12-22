#!/usr/bin/env node
// What moves by itself in each gallery component, with and without reduced
// motion, in all three themes. A component moves when a CSS animation runs in it
// or its pixels change while nobody touches it. Under reduce, only what EXPECTED
// lists may still move, as the reference's own component does.
// It takes about 3.5s per section per preference: 8 minutes for all pages.
//   node scripts/reduced-motion.mjs [page ...] [--deadline <seconds>] [--serial]
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';
import { eachTheme } from './themes.mjs';

const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const PAGES = ['actions', 'forms', 'feedback', 'data', 'navigation', 'instruments'];
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { deadline: { type: 'string', default: '1500' }, serial: { type: 'boolean', default: false } },
});
const pages = positionals.length ? positionals : PAGES;

/**
 * Runs in a blank page: how many pixels of two PNGs differ by more than the
 * rasteriser's own noise between two reads of a still canvas or gradient.
 */
async function changed(a, b) {
  const read = async (png) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height).data;
  };
  const [x, y] = [await read(a), await read(b)];
  if (x.length !== y.length) return x.length;
  let count = 0;
  for (let i = 0; i < x.length; i += 4) {
    if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 24) count++;
  }
  return count;
}

/** component → why it may still move under reduced motion, as in the reference */
const EXPECTED = {
  // the numerals are a clock: the reference gives them no reduced-motion rule
  countdown: 'a clock keeps counting',
};

/**
 * These move without the setting. A run that sees one of them still has gone
 * blind, and its "still" under reduce would prove nothing.
 */
const MOVES = new Set([
  'alert-flash', 'connectors', 'countdown', 'hex-field', 'offset-strips', 'phase-plot',
  'scope', 'sync-block', 'system-map', 'topo-map', 'waveform',
]);

/**
 * Software rasterisation (WebGL stays on): on the GPU, Chrome now and then anti-aliases the same text and
 * 1px lines differently between two screenshots, with no animation running and
 * no DOM change, which reads as movement.
 */
const launch = () =>
  puppeteer.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: ['--disable-gpu-rasterization'],
  });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const run = deadline('reduced-motion', Number(values.deadline));
run.step('start the demo server');
const demo = await startDemo();
const browsers = [];
const failures = [];

try {
  // Vite optimises dependencies on first load and reloads the page under
  // whoever is watching it. Get that over with before measuring.
  run.step('warm up the dev server');
  const first = await launch();
  run.watch(first);
  browsers.push(first);
  const warm = await first.newPage();
  warm.setDefaultNavigationTimeout(180_000);
  for (let pass = 0; pass < 2; pass++) {
    for (const route of pages) await warm.goto(`${demo.url}/${route}?post=0`, { waitUntil: 'networkidle0' });
  }
  await first.close();

  run.step('watch the gallery');
  await eachTheme(THEMES, async (theme, log) => {
    const browser = await launch();
    run.watch(browser);
    browsers.push(browser);
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    page.setDefaultTimeout(20_000);
    page.setDefaultNavigationTimeout(90_000);
    const moving = {};
    const reader = await browser.newPage();
    await page.bringToFront();
    for (const preference of ['no-preference', 'reduce']) {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: preference }]);
      for (const route of pages) {
        await page.goto(`${demo.url}/${route}?theme=${theme}&post=0`);
        await page.waitForSelector(`html[data-theme="${theme}"]`);
        await page.waitForSelector('nav[aria-label="Component groups"]');
        // entrance animations and the sweep on first paint are over by then
        await sleep(3000);
        for (const section of await page.$$('[data-component]')) {
          const name = await section.evaluate((el) => el.dataset.component);
          await section.evaluate((el) => el.scrollIntoView({ block: 'center' }));
          await sleep(900);
          const animations = () => section.evaluate((el) =>
            document.getAnimations()
              .filter((a) => a.playState === 'running' && el.contains(a.effect?.target))
              .map((a) => a.animationName ?? `transition ${a.transitionProperty}`));
          const names = new Set(await animations());
          // the part of the section on screen, read without scrolling again
          const clip = await section.evaluate((el) => {
            const box = el.getBoundingClientRect();
            const top = Math.max(0, box.top);
            return { x: box.left + scrollX, y: top + scrollY, width: box.width, height: Math.min(innerHeight, box.bottom) - top };
          });
          const frames = [];
          for (let i = 0; i < 5; i++) {
            frames.push(await page.screenshot({ clip, encoding: 'base64', captureBeyondViewport: false }));
            for (const a of await animations()) names.add(a);
            await sleep(430);
          }
          const how = [...names].sort();
          // twice or more: a single change is a late first paint settling
          let changes = 0;
          for (let i = 1; i < frames.length; i++) {
            if (frames[i] !== frames[i - 1] && (await reader.evaluate(changed, frames[i - 1], frames[i])) > 8) changes++;
          }
          if (changes > 1) how.push('pixels');
          (moving[`${route} ${name}`] ??= {})[preference] = how.join(', ') || 'still';
        }
      }
    }
    for (const [key, at] of Object.entries(moving)) {
      const name = key.split(' ')[1];
      const stays = at.reduce !== 'still';
      const blind = MOVES.has(name) && at['no-preference'] === 'still';
      const ok = !blind && stays === !!EXPECTED[name];
      log(`${ok ? 'ok  ' : 'FAIL'} ${theme} ${key}: ${at['no-preference']} -> reduced: ${at.reduce}`);
      if (!ok) failures.push(key);
    }
  }, { serial: values.serial });
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  demo.stop();
}

console.log(failures.length ? `reduced-motion: ${failures.length} failures` : 'reduced-motion: ok');
process.exit(failures.length ? 1 : 0);
