// A gallery visit must not download the docs' examples, their source text or
// the generated API data; opening a docs page does, from the app's own origin.
// Build first: pnpm --dir demo-app build.
// See .claude/skills/verify-eva-ui/features/packages.md.
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';

const DIST = 'demo-app/dist';
const APP = 'demo-app/app';

// The docs text is found in the built JavaScript by its longest run of
// characters that minifying and string escaping leave alone.
const marker = (text) =>
  (text.match(/[A-Za-z0-9 ,.]+/g) ?? []).sort((a, b) => b.length - a.length)[0] ?? '';
// text the app also holds outside the docs data would prove nothing
const elsewhere = readdirSync(APP, { recursive: true })
  .filter((f) => /\.(gts|ts)$|getting-started\.json$/.test(f) && !f.startsWith('docs/examples/'))
  .map((f) => readFileSync(join(APP, f), 'utf8'))
  .join('\n');
const usable = (text) => {
  const found = marker(text);
  return found.length >= 25 && !elsewhere.includes(found) ? [found] : [];
};

const example = (file) => usable(readFileSync(join(APP, 'docs/examples', file), 'utf8'));
const descriptions = (value) =>
  value && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, child]) =>
        key === 'description' && typeof child === 'string' ? usable(child) : descriptions(child),
      )
    : [];
const generated = JSON.parse(readFileSync(join(APP, 'docs/generated.json'), 'utf8'));
const examples = readdirSync(join(APP, 'docs/examples')).flatMap(example);
const api = descriptions(generated);
const button = {
  examples: JSON.parse(readFileSync(join(APP, 'docs/content/button.json'), 'utf8')).examples.flatMap(
    ({ file }) => example(`${file}.gts`),
  ),
  api: descriptions(generated.button),
};

const failures = [];
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};
expect(
  examples.length > 40 && api.length > 50 && button.examples.length > 0 && button.api.length > 0,
  `looking for ${examples.length} example sources and ${api.length} API descriptions`,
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
  const holding = (paths, markers) => {
    const code = paths.map((p) => readFileSync(join(DIST, p), 'utf8')).join('\n');
    return markers.filter((m) => code.includes(m)).length;
  };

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
    holding(scripts, button.examples) === button.examples.length && holding(scripts, button.api) === button.api.length,
    `/components/button: the button's example source and API data are loaded`,
  );
  const shown = await page.evaluate(() => ({
    source: document.querySelector('[data-source] pre code')?.textContent.length ?? 0,
    api: document.querySelectorAll('[data-doc-section="api"] [data-api]').length,
  }));
  expect(shown.source > 0 && shown.api > 0, `/components/button: shows code (${shown.source} characters) and ${shown.api} API entries`);
  expect(external.length === 0, `every request is same-origin (${external.join(', ') || 'no other'})`);
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.error(`first-visit: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('first-visit: ok');
