#!/usr/bin/env node
// The demo's dev server must not reload an open page while no source file
// changes. Starts it, opens every gallery page and one docs component page, each
// in a tab that stays open, then runs the style check, which builds into
// demo-app/.style-check inside the server's root. Fails if any tab loaded a
// second document, and prints what vite logged.
//   node scripts/dev-reload.mjs
// Run it in a checkout no other check is using. scripts/dev-reload-cold.sh runs
// it from a cold state.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const pages = await readFile(new URL('../demo-app/app/pages.ts', import.meta.url), 'utf8');
const ROUTES = [...pages.matchAll(/route: '([a-z-]+)'/g)].map((m) => m[1]);
if (!ROUTES.length) throw new Error('no routes read from demo-app/app/pages.ts');
ROUTES.push('components/button');

const run = deadline('dev-reload', 600);
run.step('start the dev server');
const demo = await startDemo();
const browser = await puppeteer.launch({
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: 'chrome' }),
  headless: true,
  protocolTimeout: 0,
});
run.watch(browser);
const failed = [];
try {
  const loads = new Map();
  for (const route of ROUTES) {
    run.step(`open /${route}`);
    const page = await browser.newPage();
    loads.set(route, 0);
    page.on('domcontentloaded', () => loads.set(route, loads.get(route) + 1));
    await page.goto(`${demo.url}/${route}`, { waitUntil: 'networkidle0', timeout: 0 });
  }
  const mark = demo.logMark();
  run.step('run the style check beside the open pages');
  const styles = await new Promise((resolve) =>
    spawn(process.execPath, ['scripts/check-styles.mjs', 'button'], {
      cwd: ROOT,
      stdio: ['ignore', 'ignore', 'inherit'],
    }).on('exit', resolve),
  );
  if (styles !== 0) failed.push(`the style check exited ${styles}`);
  // vite's watcher and the reload it sends take a moment
  await new Promise((resolve) => setTimeout(resolve, 5000));
  for (const [route, count] of loads) {
    const line = `/${route}: ${count} page load(s)`;
    console.log(`${count === 1 ? 'ok  ' : 'FAIL'} ${line}`);
    if (count !== 1) failed.push(line);
  }
  console.log('vite logged while the style check ran:');
  for (const line of demo.logSince(mark)) console.log(`     vite: ${line}`);
} finally {
  await browser.close().catch(() => {});
  demo.stop();
  run.done();
}
console.log(failed.length ? `dev-reload: ${failed.length} failed` : 'dev-reload: ok');
process.exit(failed.length ? 1 : 0);
