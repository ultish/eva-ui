#!/usr/bin/env node
// Every demo page must fit a 390px touch screen in all three themes: a wider
// page is laid out zoomed out on a phone.
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';
import { eachTheme } from './themes.mjs';
import { componentPages, pageRoutes } from './scope-map.mjs';

// node scripts/phone.mjs [page | component ...] [--serial]: `index` is the home page,
// a component name means the page that shows it. No name: every page.
const all = ['', ...pageRoutes()];
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const byComponent = componentPages();
const resolve = (name) => (name === 'index' ? '' : all.includes(name) ? name : byComponent[name]);
const bad = wanted.filter((name) => resolve(name) === undefined);
if (bad.length) {
  console.error(`usage: node scripts/phone.mjs [page | component ...] [--serial]\nunknown: ${bad.join(', ')}\npages: index ${pageRoutes().join(' ')}`);
  process.exit(2);
}
const routes = wanted.length ? [...new Set(wanted.map(resolve))] : all;

const run = deadline('phone', 200);
run.step('start the demo server');
const demo = await startDemo();
let failed = routes.length < 1;
const browsers = [];
const launch = async () => {
  const browser = await puppeteer.launch({
    ...(process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: 'chrome' }),
    // or Page.navigate gives up after 180s, ahead of the deadline
    protocolTimeout: 0,
  });
  run.watch(browser);
  browsers.push(browser);
  return browser;
};
try {
  run.step('start the browsers');
  await eachTheme(['eva-original', 'eva-modern', 'eva-mono'], async (theme, log) => {
    const page = await (await launch()).newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    for (const route of routes) {
      run.step(`${theme} /${route}`);
      // no limit of their own: a slow load is not a fault, and the deadline bounds it
      await page.goto(`${demo.url}/${route}?theme=${theme}`, { waitUntil: 'load', timeout: 0 });
      await page.waitForSelector(`html[data-theme="${theme}"]`, { timeout: 0 });
      await page.waitForSelector('nav[aria-label="Component groups"]', { timeout: 0 });
      // widgets size themselves after mount
      await page.evaluate(() => document.fonts.ready);
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      const ok = width <= 390;
      failed ||= !ok;
      log(`${ok ? 'ok  ' : 'FAIL'} ${theme} /${route} is ${width}px wide`);
    }
    await page.browser().close();
  });
} finally {
  run.step('close the browsers and demo server');
  await Promise.all(browsers.map((browser) => browser.close().catch(() => {})));
  demo.stop();
  run.done();
}
process.stdout.write(`${failed ? 'phone: failed' : 'phone: ok'}\n`, () => process.exit(failed ? 1 : 0));
