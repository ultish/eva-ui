#!/usr/bin/env node
// The demo's dev server must not reload an open page while no source file
// changes. Starts it, opens every gallery page and one docs component page, each
// in a tab that stays open, then builds the addons again, which rewrites every
// file of packages/*/dist with the same content (as install, start, build, test
// and lint:types do). Fails if any tab loaded a second document. Then changes one
// dist file for real, which must still reload the pages. Prints what vite logged.
//   node scripts/dev-reload.mjs
// Run it in a checkout no other check is using: it rebuilds the addons there.
// scripts/dev-reload-cold.sh runs it from a cold state.
import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const pages = await readFile(new URL('../demo-app/app/pages.ts', import.meta.url), 'utf8');
const ROUTES = [...pages.matchAll(/route: '([a-z-]+)'/g)].map((m) => m[1]);
if (!ROUTES.length) throw new Error('no routes read from demo-app/app/pages.ts');
ROUTES.push('components/button');

const ADDONS = ['eva-ember', 'eva-ember-flow', 'eva-ember-topo', 'eva-ember-post'];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
  let mark = demo.logMark();
  const tell = (during) => {
    console.log(`vite logged ${during}:`);
    for (const line of demo.logSince(mark)) console.log(`     vite: ${line}`);
    mark = demo.logMark();
  };
  run.step('build the addons again beside the open pages');
  const built = await new Promise((resolve) =>
    spawn(
      'pnpm',
      [...ADDONS.flatMap((name) => ['--filter', name]), 'build'],
      { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] },
    ).on('exit', resolve),
  );
  if (built !== 0) failed.push(`the addon build exited ${built}`);
  // vite's watcher and the reload it sends take a moment
  await sleep(5000);
  for (const [route, count] of loads) {
    const line = `/${route}: ${count} page load(s)`;
    console.log(`${count === 1 ? 'ok  ' : 'FAIL'} ${line}`);
    if (count !== 1) failed.push(line);
  }
  tell('during the build');

  run.step('change a dist file');
  const before = new Map(loads);
  const file = new URL('../packages/eva-ember/dist/index.js', import.meta.url);
  const source = await readFile(file, 'utf8');
  try {
    await writeFile(file, `${source}\nwindow.__devReloadChanged = true;\n`);
    const reloaded = () => [...loads].some(([route, count]) => count > before.get(route));
    for (let i = 0; i < 40 && !reloaded(); i++) await sleep(500);
    const line = 'a changed dist file reloads an open page';
    console.log(`${reloaded() ? 'ok  ' : 'FAIL'} ${line}`);
    if (!reloaded()) failed.push(line);
  } finally {
    await writeFile(file, source);
  }
  tell('after the change');
} finally {
  await browser.close().catch(() => {});
  demo.stop();
  run.done();
}
console.log(failed.length ? `dev-reload: ${failed.length} failed` : 'dev-reload: ok');
process.exit(failed.length ? 1 : 0);
