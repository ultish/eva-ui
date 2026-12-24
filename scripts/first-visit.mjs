// A gallery visit must not download the docs' examples, their source text or
// the generated API data; opening a docs page does, from the app's own origin.
// Build first: pnpm --dir demo-app build.
// See .claude/skills/verify-eva-ui/features/packages.md.
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { holdAwake } from './awake.mjs';

holdAwake();

const DIST = 'demo-app/dist';
const APP = 'demo-app/app';

// Text is compared without whitespace and backslashes, which minifying and
// string escaping change.
const plain = (text) => text.replace(/\\[nrt]/g, '').replace(/[\s\\]/g, '');
// text the app also holds outside the docs data would prove nothing
const elsewhere = plain(
  readdirSync(APP, { recursive: true })
    .filter((f) => /\.(gts|ts)$|getting-started\.json$|class-names(\.generated)?\.json$/.test(f) && !f.startsWith('docs/examples/'))
    .map((f) => readFileSync(join(APP, f), 'utf8'))
    .join('\n'),
);
const usable = (text) => {
  const found = plain(text);
  return found.length >= 25 && !elsewhere.includes(found) ? [found] : [];
};

const names = readdirSync(join(APP, 'docs/examples'));
const example = (file) => usable(readFileSync(join(APP, 'docs/examples', file), 'utf8'));
const descriptions = (value) =>
  value && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, child]) =>
        key === 'description' && typeof child === 'string' ? usable(child) : descriptions(child),
      )
    : [];
const generated = JSON.parse(readFileSync(join(APP, 'docs/generated.json'), 'utf8'));
const examples = names.flatMap(example);
const api = descriptions(generated);
const buttonFiles = JSON.parse(
  readFileSync(join(APP, 'docs/content/button.json'), 'utf8'),
).examples.map(({ file }) => `${file}.gts`);
const buttonExamples = buttonFiles.flatMap(example);
// button is CSS only, so meter stands for a page with generated API data
const meterApi = descriptions(generated.meter);

const code = (paths) => plain(paths.map((p) => readFileSync(join(DIST, p), 'utf8')).join('\n'));
const holding = (paths, markers) => {
  const text = code(paths);
  return markers.filter((m) => text.includes(m)).length;
};
const built = readdirSync(join(DIST, 'assets')).filter((f) => f.endsWith('.js')).map((f) => `assets/${f}`);

const failures = [];
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};
// a marker the build does not hold could never be found leaking
expect(
  examples.length === names.length &&
    buttonExamples.length === buttonFiles.length &&
    meterApi.length > 0 &&
    holding(built, examples) === examples.length &&
    holding(built, api) === api.length,
  `the build holds the ${examples.length} example sources and ${api.length} API descriptions looked for`,
);

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const server = createServer((req, res) => {
  let file = join(DIST, new URL(req.url, 'http://x').pathname);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (extname(file)) return res.writeHead(404).end();
    file = join(DIST, 'index.html');
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await puppeteer.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
try {
  // a fresh context, so nothing comes from the cache
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const scripts = [];
  const external = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith('data:')) external.push(r.url());
  });
  page.on('response', (r) => {
    const { pathname } = new URL(r.url());
    if (pathname.endsWith('.js')) scripts.push(pathname);
  });
  await page.goto(`${base}/actions`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('[data-component] a[data-doc-link]');
  const first = [...scripts];
  expect(first.length > 0, `/actions: ${first.length} JavaScript files`);
  const leaked = first.filter((p) => holding([p], examples) || holding([p], api));
  expect(
    leaked.length === 0,
    `/actions: no chunk holds docs examples or API data (${leaked.map((p) => `${p}: ${holding([p], examples)} examples, ${holding([p], api)} descriptions`).join('; ') || 'none'})`,
  );

  await page.click('a[data-doc-link][href="/components/button"]');
  await page.waitForSelector('[data-doc="button"] [data-doc-part="preview"] [data-example-preview]', { timeout: 10_000 });
  await page.waitForNetworkIdle({ idleTime: 500 });
  const added = scripts.slice(first.length);
  expect(added.length > 0, `/components/button: ${added.length} more JavaScript files`);
  expect(
    holding(scripts, buttonExamples) === buttonExamples.length,
    `/components/button: the button's example source is loaded`,
  );
  const shown = () =>
    page.evaluate(() => ({
      source: document.querySelector('[data-source] pre code')?.textContent.length ?? 0,
      api: document.querySelectorAll('[data-doc-section="api"] [data-api]').length,
    }));
  const onButton = await shown();
  expect(onButton.source > 0 && onButton.api > 0, `/components/button: shows code (${onButton.source} characters) and ${onButton.api} API entries`);

  await page.click('[data-docs-nav] a[href="/components/meter"]');
  await page.waitForSelector('[data-doc="meter"] [data-doc-section="api"] [data-api]', { timeout: 10_000 });
  const onMeter = await shown();
  expect(
    holding(scripts, meterApi) === meterApi.length && onMeter.source > 0 && onMeter.api > 0,
    `/components/meter: the generated API data is loaded, with code and ${onMeter.api} API entries shown`,
  );
  expect(external.length === 0, `every request is same-origin (${external.join(', ') || 'no other'})`);
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.error(`first-visit: ${failures.length} failure(s)`);
  process.exit(1);
}
// not waiting for the event loop: a helper Chrome leaves behind can hold the
// browser's stderr pipe open for minutes
process.stdout.write('first-visit: ok\n', () => process.exit(0));
