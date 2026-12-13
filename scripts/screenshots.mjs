#!/usr/bin/env node
// Screenshots one component on the demo and on the live Eva site in all three
// themes. See docs/SCREENSHOTS.md.
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LIVE = 'https://www.ff.bio/ui/evangelion';
// demo theme -> the live site's ?theme= value and the data-theme it then sets
const THEMES = {
  'eva-original': { query: 'original', attribute: 'amber' },
  'eva-modern': { query: 'modern', attribute: 'modern' },
  'eva-mono': { query: 'mono', attribute: 'mono' },
};
// Components that show nothing until opened: also capture the viewport with each
// one open. `live` is the trigger's text in the live page's preview.
const OPEN = {
  dialog: { demo: '[data-open="dialog"]', live: 'OPEN PLUG CONFIG' },
  'alert-dialog': {
    demo: '[data-open="alert-dialog"]',
    live: 'SEVER UMBILICAL CABLE',
  },
  popover: {
    demo: '[data-component="popover"] [role="button"]',
    live: 'INSPECT SECTOR',
  },
  tooltip: {
    demo: '[data-component="tooltip"] button',
    live: 'A10 NERVE',
    hover: true,
  },
};
const NAV = 'nav[aria-label="Component groups"] a';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: 'string', default: path.join(ROOT, 'screenshots') } },
});
const [component] = positionals;
if (positionals.length !== 1 || !/^[a-z0-9-]+$/.test(component)) {
  console.error('usage: pnpm screenshots <component> [--out <dir>]');
  process.exit(2);
}

/** Starts the demo dev server on port 4300, or the next free one. */
async function startDemo() {
  const cwd = path.join(ROOT, 'demo-app');
  const server = spawn('node_modules/.bin/vite', ['--port', '4300'], {
    cwd,
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
  });
  let log = '';
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`demo server did not start:\n${log}`)),
      60_000,
    );
    const read = (chunk) => {
      log += chunk;
      const match = log.match(/Local:\s*(http\S+?)\/?\s/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    };
    server.stdout.on('data', read);
    server.stderr.on('data', read);
    server.on('exit', () => {
      clearTimeout(timer);
      reject(new Error(`demo server exited:\n${log}`));
    });
  }).catch((error) => {
    server.kill();
    throw error;
  });
  return { url, stop: () => server.kill() };
}

async function openDemo(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector(NAV, { timeout: 60_000 });
}

/** The path of the demo page that has a section for this component. */
async function findDemoPage(page, demo) {
  await openDemo(page, demo);
  const paths = await page.$$eval(NAV, (links) =>
    links.map((link) => new URL(link.href).pathname),
  );
  const found = new Set();
  for (const pathname of paths) {
    await openDemo(page, demo + pathname);
    const names = await page.$$eval('[data-component]', (sections) =>
      sections.map((section) => section.dataset.component),
    );
    if (names.includes(component)) return pathname;
    names.forEach((name) => found.add(name));
  }
  throw new Error(
    `the demo has no component "${component}". It has: ${[...found].sort().join(', ')}`,
  );
}

/** Screenshots one element with a margin, so glows and tooltips are not cut. */
async function capture(page, selector, file) {
  await page.evaluate(() => document.fonts.ready);
  const element = await page.waitForSelector(selector);
  const box = await element.boundingBox();
  const margin = 16;
  await page.screenshot({
    path: file,
    captureBeyondViewport: true,
    clip: {
      x: Math.max(box.x - margin, 0),
      y: Math.max(box.y - margin, 0),
      width: box.width + 2 * margin,
      height: box.height + 2 * margin,
    },
  });
  console.log(file);
}

async function shootDemo(page, url, theme, file) {
  await openDemo(page, `${url}?theme=${theme}`);
  await page.waitForSelector(`html[data-theme="${theme}"]`);
  await capture(page, `[data-component="${component}"]`, file);
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 700));

async function shootOpen(page, trigger, file) {
  if (OPEN[component].hover) await trigger.hover();
  else await trigger.click();
  await settle();
  await page.screenshot({ path: file });
  console.log(file);
}

/** Returns false when the live site has no page for this component. */
async function shootLive(page, theme, file) {
  const { query, attribute } = THEMES[theme];
  // Some Eva entries are "blocks" rather than "components".
  for (const section of ['components', 'blocks']) {
    // post=0 turns off bloom, grain and vignette, which the demo does not have.
    const url = `${LIVE}/${section}/${component}?theme=${query}&post=0`;
    const response = await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 60_000,
    });
    if (response.status() === 404) continue;
    if (!response.ok()) {
      throw new Error(`${url} answered ${response.status()}`);
    }
    await page.waitForSelector(`.eu-shell[data-theme="${attribute}"]`);
    // The sticky top bar would otherwise cover the page title.
    await page.addStyleTag({ content: 'header { position: static !important }' });
    await capture(page, 'main.eu-main', file);
    return true;
  }
  return false;
}

const directory = path.resolve(values.out, component);
const demo = await startDemo();
let browser;
try {
  browser = await puppeteer.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: 'chrome' },
  );
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const pathname = await findDemoPage(page, demo.url);
  await mkdir(directory, { recursive: true });

  const rows = [];
  for (const theme of Object.keys(THEMES)) {
    await shootDemo(
      page,
      demo.url + pathname,
      theme,
      path.join(directory, `${theme}-demo.png`),
    );
    if (OPEN[component]) {
      await shootOpen(
        page,
        await page.$(OPEN[component].demo),
        path.join(directory, `${theme}-demo-open.png`),
      );
    }
    const live = await shootLive(
      page,
      theme,
      path.join(directory, `${theme}-live.png`),
    );
    if (OPEN[component]) {
      const trigger = await page.waitForSelector(
        `main.eu-main button ::-p-text(${OPEN[component].live})`,
      );
      await shootOpen(
        page,
        trigger,
        path.join(directory, `${theme}-live-open.png`),
      );
    }
    rows.push(
      `<h2>${theme}</h2><div><figure><figcaption>demo</figcaption><img src="${theme}-demo.png"></figure>` +
        (live
          ? `<figure><figcaption>live</figcaption><img src="${theme}-live.png"></figure>`
          : '<p>No live Eva page.</p>') +
        (OPEN[component]
          ? `<figure><figcaption>demo, open</figcaption><img src="${theme}-demo-open.png"></figure>` +
            `<figure><figcaption>live, open</figcaption><img src="${theme}-live-open.png"></figure>`
          : '') +
        '</div>',
    );
    if (!live) console.log(`no live Eva page for "${component}" (${theme})`);
  }

  const index = path.join(directory, 'index.html');
  await writeFile(
    index,
    `<!doctype html><meta charset="utf-8"><title>${component}</title>
<style>
  body { background: #777; font-family: sans-serif; }
  div { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
  figure { margin: 0; }
  img { max-width: 100%; }
</style>
<h1>${component}</h1>
${rows.join('\n')}
`,
  );
  console.log(index);
} finally {
  await browser?.close();
  demo.stop();
}
