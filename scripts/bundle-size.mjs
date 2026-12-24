// Sizes of the built demo (demo-app/dist) and the Shippori Mincho chunks each
// gallery page downloads. Build first: pnpm --dir demo-app build.
//   node scripts/bundle-size.mjs                        print the tables
//   node scripts/bundle-size.mjs --check <document.md>  compare with its copy
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import puppeteer from 'puppeteer-core';
import { holdAwake } from './awake.mjs';

holdAwake();

const DIST = 'demo-app/dist';
const PAGES = ['actions', 'forms', 'feedback', 'data', 'navigation', 'instruments'];
const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const SHIPPORI = /shippori-mincho/;

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('no demo-app/dist: run pnpm --dir demo-app build first');
  process.exit(1);
}

const files = readdirSync(DIST, { recursive: true })
  .map((path) => join(DIST, path))
  .filter((path) => statSync(path).isFile())
  .map((path) => {
    const body = readFileSync(path);
    return { path, raw: body.length, gzip: gzipSync(body).length };
  });
const kb = (bytes) => (bytes / 1024).toFixed(1);
const row = (label, list) => {
  const sum = (key) => list.reduce((n, f) => n + f[key], 0);
  return `| ${label} | ${list.length} | ${kb(sum('raw'))} | ${kb(sum('gzip'))} |`;
};
const ext = (...names) => (f) => names.includes(extname(f.path));
const font = ext('.woff', '.woff2', '.ttf');
const shippori = (suffix) => (f) =>
  SHIPPORI.test(f.path) && f.path.endsWith(suffix);

const sizes = [
  '| group | files | raw KiB | gzip KiB |',
  '|---|---|---|---|',
  row('JavaScript', files.filter(ext('.js'))),
  row('CSS', files.filter(ext('.css'))),
  row('fonts, without Shippori Mincho', files.filter((f) => font(f) && !SHIPPORI.test(f.path))),
  row('Shippori Mincho woff2', files.filter(shippori('.woff2'))),
  row('Shippori Mincho woff', files.filter(shippori('.woff'))),
];

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};
const server = createServer((req, res) => {
  let path = join(DIST, new URL(req.url, 'http://x').pathname);
  if (!existsSync(path) || statSync(path).isDirectory())
    path = join(DIST, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
  res.end(readFileSync(path));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await puppeteer.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: 'chrome' },
);
const downloads = [
  '| page | theme | Shippori chunks downloaded | KiB downloaded | faces loaded |',
  '|---|---|---|---|---|',
];
let firstVisit;
try {
  for (const name of PAGES) {
    for (const theme of THEMES) {
      // a fresh context per visit, so nothing comes from the cache
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      await page.setViewport({ width: 1440, height: 900 });
      const fetched = new Set();
      const scripts = new Set();
      page.on('response', (response) => {
        const path = new URL(response.url()).pathname;
        if (path.endsWith('.js')) scripts.add(path);
        if (SHIPPORI.test(path) && /\.(woff2?|ttf)$/.test(path)) fetched.add(path);
      });
      await page.goto(`${base}/${name}?theme=${theme}`, { waitUntil: 'networkidle0' });
      await page.waitForSelector(`html[data-theme="${theme}"] nav[aria-label="Component groups"]`);
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      await page.waitForNetworkIdle({ idleTime: 500 });
      const bytes = [...fetched].reduce((n, p) => n + statSync(join(DIST, p)).size, 0);
      // counts a chunk Vite inlined into the CSS too, which makes no request
      const faces = await page.evaluate(
        () =>
          [...document.fonts].filter(
            (f) => f.family.includes('Shippori') && f.status === 'loaded',
          ).length,
      );
      if (name === 'actions' && theme === THEMES[0])
        firstVisit = row(
          'JavaScript, first visit to /actions',
          files.filter((f) => scripts.has(f.path.slice(DIST.length))),
        );
      downloads.push(`| /${name} | ${theme} | ${fetched.size} | ${kb(bytes)} | ${faces} |`);
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}

const report = [
  '| group | files | raw KiB | gzip KiB |',
  '|---|---|---|---|',
  firstVisit,
  '',
  ...sizes,
  '',
  ...downloads,
];
console.log(report.join('\n'));

const at = process.argv.indexOf('--check');
if (at !== -1) {
  // File and chunk counts must match; sizes may move by 5% between changes.
  const rows = (text) =>
    text.split('\n').filter((line) => /^\| (?!group |page |---)/.test(line))
      .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
  const recorded = rows(readFileSync(process.argv[at + 1], 'utf8'));
  const measured = rows(report.join('\n'));
  const failures = [];
  for (const now of measured) {
    const isDownload = now[0].startsWith('/');
    const key = (cells) => (isDownload ? `${cells[0]} ${cells[1]}` : cells[0]);
    const was = recorded.find((cells) => key(cells) === key(now));
    const counts = isDownload ? [2, 4] : [1];
    const bytes = isDownload ? [3] : [2, 3];
    if (!was) failures.push(`not recorded: ${key(now)}`);
    else if (
      counts.some((i) => was[i] !== now[i]) ||
      bytes.some((i) => Math.abs(Number(was[i]) - Number(now[i])) > 0.05 * Number(now[i]))
    )
      failures.push(`${key(now)}: recorded ${was.join(' ')}, measured ${now.join(' ')}`);
  }
  if (failures.length) {
    console.error(failures.join('\n'));
    process.exit(1);
  }
  console.log('bundle-size: ok');
}
// not waiting for the event loop: a helper Chrome leaves behind can hold the
// browser's stderr pipe open for minutes
process.stdout.write('', () => process.exit(0));
