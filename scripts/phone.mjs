#!/usr/bin/env node
// Every demo page must fit a 390px touch screen in all three themes: a wider
// page is laid out zoomed out on a phone.
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';
import { eachTheme } from './themes.mjs';

const pages = readFileSync(new URL('../demo-app/app/pages.ts', import.meta.url), 'utf8');
const routes = ['', ...[...pages.matchAll(/route: '([a-z-]+)'/g)].map((m) => m[1])];

const run = deadline('phone', 200);
run.step('start the demo server');
const demo = await startDemo();
let failed = routes.length < 2;
const browsers = [];
const launch = async () => {
  const browser = await puppeteer.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: 'chrome' },
  );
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
      await page.goto(`${demo.url}/${route}?theme=${theme}`, { waitUntil: 'load' });
      await page.waitForSelector(`html[data-theme="${theme}"]`);
      await page.waitForSelector('nav[aria-label="Component groups"]');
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
console.log(failed ? 'phone: failed' : 'phone: ok');
process.exit(failed ? 1 : 0);
