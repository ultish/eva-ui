// Builds the demo for GitHub Pages' /eva-ui/ subpath, serves it the way GitHub
// Pages does, and drives it in Chrome. See
// .claude/skills/verify-eva-ui/features/pages.md.
//   node scripts/pages-check.mjs [--dist <built dir>] [--out <dir>]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { holdAwake } from './awake.mjs';

holdAwake();

const BASE = '/eva-ui/';
const flag = (name) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const DIST = flag('--dist') ?? 'demo-app/dist';
const out = flag('--out') ?? mkdtempSync(join(tmpdir(), 'eva-pages-'));
mkdirSync(out, { recursive: true });

const failures = [];
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};

if (!flag('--dist')) {
  execFileSync('pnpm', ['--dir', 'demo-app', 'build:pages'], {
    stdio: 'inherit',
    env: { ...process.env, EVA_BASE_PATH: BASE },
  });
}

// ---- GitHub Pages: static files under the subpath, no rewrites ---------------

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json' };
const isFile = (file) => existsSync(file) && statSync(file).isFile();

const server = createServer((req, res) => {
  const { pathname, search } = new URL(req.url, 'http://x');
  const send = (status, file) => {
    res.writeHead(status, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  };
  if (pathname === BASE.slice(0, -1)) return res.writeHead(301, { location: BASE + search }).end();
  if (!pathname.startsWith(BASE)) return res.writeHead(404).end();
  const file = join(DIST, decodeURIComponent(pathname.slice(BASE.length)));
  if (pathname.endsWith('/')) {
    if (isFile(join(file, 'index.html'))) return send(200, join(file, 'index.html'));
  } else {
    // /x serves x, then x.html (also beside a folder x), else redirects to x/
    if (isFile(file)) return send(200, file);
    if (isFile(`${file}.html`)) return send(200, `${file}.html`);
    if (isFile(join(file, 'index.html'))) return res.writeHead(301, { location: `${pathname}/${search}` }).end();
  }
  if (isFile(join(DIST, '404.html'))) return send(404, join(DIST, '404.html'));
  res.writeHead(404).end();
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const site = `${origin}${BASE}`;

const browser = await puppeteer.launch({
  // the installed Chrome, on macOS or Linux, unless CHROME_PATH names another
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  headless: true,
  // without a GPU (a CI runner) WebGL needs SwiftShader, which Chrome only hands
  // out on request; the Topo Map logs an error without a WebGL context
  args: ['--enable-unsafe-swiftshader'],
});

// ---- the site ---------------------------------------------------------------

const slugs = readdirSync('demo-app/app/docs/content').map((f) => f.replace('.json', ''));
const galleries = [...readFileSync('demo-app/app/pages.ts', 'utf8').matchAll(/route: '([^']+)'/g)].map((m) => m[1]);
const routes = ['', ...galleries, 'components', 'components/getting-started', 'components/class-names', ...slugs.map((s) => `components/${s}`)];

/** Failed requests, error responses and console errors since the last reset. */
const problems = [];
const requested = new Set();
function watch(page) {
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()} ${m.location().url ?? ''}`));
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('request', (r) => inflight.add(r));
  page.on('requestfinished', (r) => inflight.delete(r));
  page.on('requestfailed', (r) => inflight.delete(r));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => {
    requested.add(new URL(r.url()).pathname);
    if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
    if (/^https?:/.test(r.url()) && !r.url().startsWith(`${origin}/`)) problems.push(`external: ${r.url()}`);
  });
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

/** Brings every part on screen, so what loads only when seen is loaded. */
async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  });
}

const READY = 'nav[aria-label="Component groups"]';
/**
 * No request in flight for half a second. Not goto's 'networkidle0': Chrome holds
 * that back while the main thread is busy, as it always is when a Topo Map is
 * drawn without a GPU. Not page.waitForNetworkIdle() either, which goes on
 * counting what an earlier document left unfinished.
 */
const inflight = new Set();
async function idle() {
  const end = Date.now() + 30_000;
  for (let quiet = Date.now(); Date.now() - quiet < 500; ) {
    if (inflight.size) quiet = Date.now();
    if (Date.now() > end) throw new Error(`still loading ${[...inflight].map((r) => r.url()).slice(0, 3).join(' ')}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}
async function open(page, path) {
  inflight.clear();
  const response = await page.goto(`${site}${path}`, { waitUntil: 'load', timeout: 30_000 });
  await idle();
  await page.waitForSelector(READY, { timeout: 5000 });
  return response;
}

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  watch(page);

  const bare = await fetch(`${origin}/`);
  expect(bare.status === 404, `nothing is served at / (${bare.status})`);

  // an app that does not boot would only time out on every route below
  try {
    await open(page, '');
  } catch (e) {
    expect(false, `the overview renders at ${BASE} (${e.message}; ${problems.slice(0, 4).join(' | ')})`);
    throw new Error('pages-check: the app does not boot under the subpath, stopping');
  }

  // every known route, asked for directly
  const app = isFile(join(DIST, 'index.html')) ? readFileSync(join(DIST, 'index.html'), 'utf8') : '';
  const bad = [];
  for (const route of routes) {
    const res = await fetch(`${site}${route}`, { redirect: 'manual' });
    if (res.status !== 200 || (await res.text()) !== app) bad.push(`/${route} ${res.status}`);
  }
  expect(slugs.length > 50 && bad.length === 0, `all ${routes.length} routes return 200 with the app (bad: ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? ` and ${bad.length - 8} more` : ''})`);

  // the overview, galleries, docs landing and component pages, clean in the browser
  const fontsSeen = () => [...requested].some((p) => p.startsWith(`${BASE}assets/`) && p.endsWith('.woff2'));
  const links = new Set();
  const full = ['', ...galleries, 'components', 'components/getting-started', 'components/class-names', ...['button', 'meter', 'topo-map', 'flow', 'data-grid', 'markdown-editor'].map((s) => `components/${s}`)];
  for (const route of full) {
    problems.length = 0;
    try {
      await open(page, route);
      await scrollThrough(page);
      await settle();
      for (const href of await page.$$eval('a[href]', (as) => as.map((a) => a.href))) links.add(href);
    } catch (e) {
      problems.push(e.message);
    }
    expect(problems.length === 0, `/${route} loads with no failed request or console error ${problems.slice(0, 4).join(' | ')}`);
  }
  expect(fontsSeen(), 'fonts load from under /eva-ui/assets/');

  const internal = [...links].filter((l) => l.startsWith(`${origin}/`));
  const broken = [];
  for (const link of internal) {
    const res = await fetch(link);
    if (!link.startsWith(site) || res.status !== 200) broken.push(`${link.slice(origin.length)} ${res.status}`);
  }
  expect(internal.length > 50 && broken.length === 0, `all ${internal.length} links on those pages stay under /eva-ui/ and return 200 (${broken.slice(0, 6).join(', ')})`);

  // every route renders, not only returns 200
  const unrendered = [];
  for (const route of routes) {
    problems.length = 0;
    try {
      await page.goto(`${site}${route}`, { waitUntil: 'load', timeout: 30_000 });
      await page.waitForSelector(route.startsWith('components/') ? 'main h2' : READY, { timeout: 5000 });
    } catch (e) {
      problems.push(e.message);
    }
    if (problems.length) unrendered.push(`/${route}: ${problems[0]}`);
  }
  expect(unrendered.length === 0, `all ${routes.length} routes render when opened directly (${unrendered.slice(0, 4).join(' | ')})`);

  // a #section and a ?theme=, opened directly and refreshed
  problems.length = 0;
  try {
    await open(page, 'components/meter?theme=eva-mono#api');
    for (const how of ['opened', 'refreshed']) {
      if (how === 'refreshed') {
        inflight.clear();
        await page.reload({ waitUntil: 'load' });
        await idle();
      }
      await page.waitForSelector('[data-doc="meter"] #api');
      await settle();
      const state = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        top: Math.round(document.getElementById('api').getBoundingClientRect().top),
      }));
      expect(state.theme === 'eva-mono' && Math.abs(state.top) < 60, `components/meter?theme=eva-mono#api ${how}: theme ${state.theme}, section at ${state.top}px`);
    }
    await page.screenshot({ path: join(out, 'meter-mono-api.png') });
  } catch (e) {
    problems.push(e.message);
  }
  expect(problems.length === 0, `the deep link is clean ${problems.slice(0, 3).join(' | ')}`);

  // Topo Map images
  problems.length = 0;
  requested.clear();
  try {
    await open(page, 'instruments');
    await scrollThrough(page);
    await idle();
  } catch (e) {
    problems.push(e.message);
  }
  const tiles = [...requested].filter((p) => p.startsWith(`${BASE}topo/dem/`));
  expect(requested.has(`${BASE}topo/heightmap.png`), 'the Topo Map heightmap loads from /eva-ui/topo/');
  expect(tiles.length > 0, `${tiles.length} Topo Map tiles load from /eva-ui/topo/dem/`);
  expect(problems.length === 0, `the maps are clean ${problems.slice(0, 3).join(' | ')}`);

  // the markdown links open
  const badMd = [];
  for (const route of ['components/getting-started', 'components/class-names', ...slugs.map((s) => `components/${s}`)]) {
    try {
      await page.goto(`${site}${route}`, { waitUntil: 'load' });
      const href = await (await page.waitForSelector('main a[href$=".md"]', { timeout: 5000 })).evaluate((a) => a.href);
      const res = await fetch(href);
      if (!href.startsWith(`${site}docs/`) || res.status !== 200 || !(await res.text()).startsWith('# ')) badMd.push(`${href.slice(origin.length)} ${res.status}`);
    } catch (e) {
      badMd.push(`${route}: ${e.message}`);
    }
  }
  expect(badMd.length === 0, `every page's markdown link opens (${badMd.slice(0, 4).join(', ')})`);
  try {
    await open(page, 'components/button');
    await Promise.all([page.waitForNavigation(), page.click('main a[href$=".md"]')]);
    const text = await page.evaluate(() => document.body.innerText);
    expect(page.url() === `${site}docs/button.md` && text.startsWith('# '), `clicking the link shows the markdown (${page.url().slice(origin.length)})`);
  } catch (e) {
    expect(false, `clicking the markdown link: ${e.message}`);
  }

  // llms.txt and what it links to
  const llms = await fetch(`${site}llms.txt`);
  const listed = llms.ok ? [...(await llms.text()).matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]) : [];
  const badLlms = [];
  for (const link of listed) {
    const url = new URL(link, `${site}llms.txt`);
    const res = await fetch(url);
    if (!url.href.startsWith(site) || res.status !== 200) badLlms.push(`${link} ${res.status}`);
  }
  expect(llms.status === 200 && listed.length > 50 && badLlms.length === 0, `llms.txt is served and its ${listed.length} links open (${badLlms.slice(0, 4).join(', ')})`);

  // an unknown path gets the 404 page
  for (const path of ['no/such/page', 'components/no-such-component/x']) {
    problems.length = 0;
    try {
      const response = await open(page, path);
      await settle();
      const heading = await page.$eval('main h2', (h) => h.textContent.trim());
      const home = await page.$eval('main a[href]', (a) => a.getAttribute('href'));
      // the document's own 404 is the one expected error
      const other = problems.filter((p) => !p.includes(`${site}${path}`));
      expect(response.status() === 404 && heading === 'Page not found' && home === BASE && other.length === 0, `/${path}: ${response.status()}, "${heading}", home link ${home} ${other.slice(0, 3).join(' | ')}`);
    } catch (e) {
      expect(false, `/${path}: ${e.message}`);
    }
  }
  await page.screenshot({ path: join(out, 'not-found.png') });
} finally {
  await browser.close();
  server.close();
}

console.log(`screenshots: ${out}`);
if (failures.length) {
  console.error(`pages-check: ${failures.length} failure(s)`);
  process.exit(1);
}
// not waiting for the event loop: a helper Chrome leaves behind can hold the
// browser's stderr pipe open for minutes
process.stdout.write('pages-check: ok\n', () => process.exit(0));
