// Measures the widths on the docs landing page, Getting started and Eva class
// names of the built demo, in the three themes at 1440, 1024 and 390.
//   node scripts/docs-width.mjs [--out <dir>]
// Build first: pnpm --dir demo-app build. See
// .claude/skills/verify-eva-ui/features/docs-width.md.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { holdAwake } from './awake.mjs';

holdAwake();

const DIST = 'demo-app/dist';
const { values } = parseArgs({ options: { out: { type: 'string' } } });
const out = values.out ?? mkdtempSync(join(tmpdir(), 'eva-docs-width-'));
mkdirSync(out, { recursive: true });

const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
// name, path, root, the blocks that must fill the content column
const PAGES = [
  ['landing', '/components', '[data-docs-landing]', ['.card', 'input[data-index-search]', '[data-index]']],
  ['getting-started', '/components/getting-started', '[data-guide]', ['[data-source]', 'pre']],
  ['class-names', '/components/class-names', '[data-class-names]', ['ul', '[data-source]', 'pre']],
];

let failed = 0;
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed++;
};
const near = (a, b) => Math.abs(a - b) <= 1;

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let file = join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (extname(file)) return res.writeHead(404).end();
    file = join(DIST, 'index.html');
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});

async function open(page, path, theme, ready) {
  await page.goto(`${base}${path}?theme=${theme}`, { waitUntil: 'load' });
  await page.waitForSelector(`html[data-theme="${theme}"]`);
  await page.waitForSelector(ready, { timeout: 10000 });
  await page.evaluate(() => document.fonts.ready);
}

const measure = (page, root, blocks) =>
  page.evaluate((root, blocks) => {
    const el = document.querySelector(root);
    const width = (e) => e.getBoundingClientRect().width;
    return {
      column: width(el.parentElement),
      over: document.documentElement.scrollWidth - window.innerWidth,
      blocks: blocks.map((s) => ({ s, widths: [...el.querySelectorAll(s)].map(width) })),
      paragraphs: [...el.querySelectorAll('p')].map((p) => ({ max: getComputedStyle(p).maxWidth, width: width(p) })),
      code: [...el.querySelectorAll('pre')].map((pre) => ({
        right: pre.getBoundingClientRect().right - window.innerWidth,
        scrolls: pre.scrollWidth > pre.clientWidth,
        overflow: getComputedStyle(pre).overflowX,
      })),
    };
  }, root, blocks);

/** Where each index entry sits, in document order. */
const index = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-index] li')].map((li) => {
      const box = li.getBoundingClientRect();
      return { title: li.querySelector('a').textContent.trim(), x: Math.round(box.x), y: Math.round(box.y), pieces: li.getClientRects().length };
    }),
  );

/** Down each column, then on to the next one to the right. */
const after = (a, b) => (b.x === a.x ? b.y > a.y : b.x > a.x);

/** Real Tab presses from the search box through every entry. */
async function tabbed(page, count) {
  await page.focus('[data-index-search]');
  const seen = [];
  for (let i = 0; i < count; i++) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => document.activeElement.closest('[data-index] li')?.querySelector('a').textContent.trim() ?? null));
  }
  return seen;
}

try {
  const page = await browser.newPage();
  const maxima = new Set();
  for (const theme of THEMES) {
    for (const width of [1440, 1024, 390]) {
      await page.setViewport({ width, height: 900, hasTouch: width === 390, isMobile: width === 390 });
      for (const [name, path, root, blocks] of PAGES) {
        const at = `${theme} ${width} ${name}`;
        await open(page, path, theme, root);
        const seen = await measure(page, root, blocks);
        expect(seen.over <= 0, `${at}: no sideways overflow (${seen.over}px)`);
        expect(seen.code.every((c) => c.right <= 0 && c.overflow === 'auto'), `${at}: code blocks stay on screen and scroll by themselves`);
        if (width === 390 && name !== 'landing') expect(seen.code.some((c) => c.scrolls), `${at}: a long code line scrolls inside its block`);
        if (width === 1440) {
          for (const { s, widths } of seen.blocks) {
            expect(widths.length > 0 && widths.every((w) => near(w, seen.column)), `${at}: every ${s} fills the ${seen.column}px column (${[...new Set(widths.map(Math.round))]})`);
          }
          const max = [...new Set(seen.paragraphs.map((p) => p.max))];
          const px = parseFloat(max[0]);
          max.forEach((m) => maxima.add(m));
          expect(max.length === 1 && px >= 480 && px <= 760 && seen.paragraphs.every((p) => p.width <= px + 1) && seen.paragraphs.some((p) => near(p.width, px)), `${at}: paragraphs stop at one comfortable width (${max})`);
        }
        if (width !== 1024) await page.screenshot({ path: join(out, `${name}-${theme}-${width}.png`), fullPage: true });

        if (name !== 'landing') continue;
        const entries = await index(page);
        const columns = new Set(entries.map((e) => e.x)).size;
        expect(width === 1440 ? columns >= 2 : width === 390 ? columns === 1 : columns >= 1, `${at}: the component index has ${columns} column(s)`);
        const titles = entries.map((e) => e.title);
        const sorted = await page.evaluate((t) => [...t].sort((a, b) => a.localeCompare(b)), titles);
        expect(entries.length > 30 && titles.join() === sorted.join(), `${at}: ${entries.length} entries in alphabetical order`);
        expect(entries.every((e, i) => e.pieces === 1 && (i === 0 || after(entries[i - 1], e))), `${at}: they read down each column in order, none split`);
        expect((await tabbed(page, titles.length)).join() === titles.join(), `${at}: Tab follows that order`);
      }
    }
  }
  // a width in ch would differ with each theme's font
  expect(maxima.size === 1 && near(parseFloat([...maxima][0]), parseFloat([...maxima].at(-1))), `the paragraph maximum is the same in all themes and pages (${[...maxima]})`);

  // the other pages keep their width
  await page.setViewport({ width: 1440, height: 900 });
  for (const theme of THEMES) {
    await open(page, '/components/button', theme, '[data-docs-nav]');
    const doc = await page.evaluate(() => {
      const el = document.querySelector('main [data-docs-nav]').closest('main > div');
      return [el.firstElementChild, el.lastElementChild].map((c) => Math.round(c.getBoundingClientRect().width));
    });
    expect(doc.join() === '224,976', `${theme}: a component page keeps its 224px sidebar and 976px column (${doc})`);
    await open(page, '/actions', theme, '[data-component]');
    const gallery = await page.evaluate(() => Math.round(document.querySelector('main').getBoundingClientRect().width));
    expect(gallery === 976, `${theme}: a gallery page keeps its 976px width (${gallery})`);
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`screenshots: ${out}`);
process.stdout.write(`${failed ? `docs-width: ${failed} failed` : 'docs-width: ok'}\n`, () => process.exit(failed ? 1 : 0));
