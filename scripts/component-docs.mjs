// Drives the component detail pages in the built demo. See
// .claude/skills/verify-eva-ui/features/component-docs.md.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';

// pages that have their scroll position checked; every other one is found by
// walking the galleries
const PAGES = { button: ['actions', 'eva-daisyui'], meter: ['instruments', 'eva-ember'], toast: ['feedback', 'eva-ember'] };
const INSTRUMENTS = ['alert-flash', 'emergency-hex', 'emergency', 'connectors', 'countdown', 'level-bars', 'stat-tile', 'status-plate', 'area-chart', 'bar-chart', 'line-chart', 'hex-field', 'waveform', 'phase-plot', 'scope', 'offset-strips', 'sync-block'];
const GALLERIES = ['actions', 'forms', 'feedback', 'data', 'navigation'];
const CONTENT = 'demo-app/app/docs/content';
const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const SECTIONS = ['purpose', 'install', 'examples', 'api', 'accessibility', 'themes', 'related'];
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };

const flag = process.argv.indexOf('--out');
const out = flag > 0 ? process.argv[flag + 1] : mkdtempSync(join(tmpdir(), 'eva-docs-'));
mkdirSync(out, { recursive: true });

const failures = [];
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};

const DIST = 'demo-app/dist';
const server = createServer((req, res) => {
  let file = join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!existsSync(file) || statSync(file).isDirectory()) {
    // app routes fall back to the index; a missing file stays missing
    if (extname(file)) return res.writeHead(404).end();
    file = join(DIST, 'index.html');
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});

async function tabTo(page, selector) {
  for (let i = 0; i < 600; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return true;
  }
  return false;
}

try {
  await browser.defaultBrowserContext().overridePermissions(base, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  const page = await browser.newPage();
  const external = [];
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    if (r.url().startsWith(base) || r.url().startsWith('data:')) return r.continue();
    external.push(r.url());
    return r.abort();
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // every specimen on these galleries links to a page
  const found = new Map([['meter', ['instruments', 'meter']]]);
  await page.setViewport({ width: 1440, height: 900 });
  for (const gallery of GALLERIES) {
    await page.goto(`${base}/${gallery}`, { waitUntil: 'networkidle0' });
    const specimens = await page.$$eval('[data-component]', (els) =>
      els.map((el) => [el.dataset.component, el.querySelector('a[data-doc-link]')?.getAttribute('href') ?? null]),
    );
    expect(specimens.length > 0, `${gallery}: has specimens`);
    for (const [name, href] of specimens) {
      expect(href !== null, `${gallery}: ${name} links to a detail page`);
      const slug = href?.replace('/components/', '').split('?')[0];
      if (slug && !found.has(slug)) found.set(slug, [gallery, name]);
    }
  }
  await page.goto(`${base}/`, { waitUntil: 'networkidle0' });
  expect((await page.$('a[href="/components/theme"]')) !== null, 'overview links the theme service page');
  found.set('theme', ['', null]);

  // the instrument and chart specimens: the other addons' widgets have no page
  await page.goto(`${base}/instruments`, { waitUntil: 'networkidle0' });
  for (const name of INSTRUMENTS) {
    const href = await page.$eval(`[data-component="${name}"]`, (el) => el.querySelector('a[data-doc-link]')?.getAttribute('href') ?? null);
    expect(href === `/components/${name}`, `instruments: ${name} links to its detail page`);
    found.set(name, ['instruments', name]);
  }
  expect((await page.$('a[href="/components/sync-model"]')) !== null, 'instruments links the sync model page');
  found.set('sync-model', ['instruments', null]);

  for (const [slug, [gallery, specimen]] of found) {
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${base}/${gallery}`, { waitUntil: 'networkidle0' });
    const link = specimen ? `[data-component="${specimen}"] a[data-doc-link]` : `a[href="/components/${slug}"]`;
    const linked = (await page.$(link)) !== null && (await tabTo(page, link));
    expect(linked, `${slug}: gallery link is reached with Tab`);
    if (linked) await page.keyboard.press('Enter');
    else await page.goto(`${base}/components/${slug}`, { waitUntil: 'networkidle0' });
    const shown = await page.waitForSelector(`[data-doc="${slug}"]`, { timeout: 5000 }).catch(() => null);
    expect(shown !== null && new URL(page.url()).pathname === `/components/${slug}`, `${slug}: detail page at /components/${slug}`);
    if (!shown) continue;

    for (const theme of THEMES) {
      for (const width of [1440, 390]) {
        await page.setViewport({ width, height: 900, hasTouch: width === 390 });
        await page.goto(`${base}/components/${slug}?theme=${theme}`, { waitUntil: 'networkidle0' });
        const state = await page.evaluate(
          (sections) => ({
            missing: sections.filter((s) => !document.querySelector(`[data-doc-section="${s}"]`)?.textContent.trim()),
            over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            theme: document.documentElement.dataset.theme,
          }),
          SECTIONS,
        );
        expect(state.theme === theme && state.missing.length === 0 && state.over <= 0, `${slug} ${theme} ${width}: sections (missing: ${state.missing}), overflow ${state.over}px`);
        await page.screenshot({ path: join(out, `${slug}-${theme}-${width}.png`), fullPage: true });
      }
    }

    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${base}/components/${slug}`, { waitUntil: 'networkidle0' });
    const count = await page.$$eval('[data-copy]', (els) => els.length);
    let copied = 0;
    for (let i = 0; i < count; i++) {
      await page.evaluate(() => navigator.clipboard.writeText(''));
      if (!(await tabTo(page, '[data-copy]'))) break;
      await page.keyboard.press('Enter');
      const same = await page
        .waitForFunction(
          async () => {
            const code = document.activeElement.closest('[data-source]').querySelector('pre code').textContent;
            return code.length > 0 && (await navigator.clipboard.readText()) === code;
          },
          { timeout: 3000 },
        )
        .catch(() => null);
      if (same) copied++;
    }
    expect(count > 0 && copied === count, `${slug}: Tab and Enter copy the shown source (${copied}/${count})`);
  }

  // Following a link from part way down a page starts at the title of the next
  // one, and Back returns to where the reader was.
  const settle = () => new Promise((resolve) => setTimeout(resolve, 500));
  async function follow(link, slug, label) {
    await page.$eval(link, (el) => el.scrollIntoView({ block: 'center' }));
    await settle();
    const from = await page.evaluate(() => window.scrollY);
    await page.click(link);
    await page.waitForSelector(`[data-doc="${slug}"]`, { timeout: 5000 });
    await settle();
    const title = await page.$eval(`[data-doc="${slug}"] h2`, (h) => {
      const { top, bottom } = h.getBoundingClientRect();
      return { top: Math.round(top), seen: top >= 0 && bottom <= window.innerHeight };
    });
    expect(from > 0 && title.seen, `${label}: from scrollY ${from}, the ${slug} title is in view (top ${title.top})`);
    return from;
  }
  async function back(from, label) {
    await page.goBack();
    await settle();
    const now = await page.evaluate(() => window.scrollY);
    expect(Math.abs(now - from) <= 2, `${label}: Back returns to scrollY ${from} (at ${now})`);
  }
  for (const width of [1440, 390]) {
    await page.setViewport({ width, height: 700, hasTouch: width === 390 });
    for (const [slug, [gallery]] of Object.entries(PAGES)) {
      await page.goto(`${base}/${gallery}`, { waitUntil: 'networkidle0' });
      // the button and meter specimens are near the top; leave room to scroll
      await page.addStyleTag({ content: '[data-component]:first-of-type { padding-top: 800px }' });
      const label = `${slug} ${width} from the gallery`;
      await back(await follow(`[data-component="${slug}"] a[data-doc-link]`, slug, label), label);
    }
    await page.goto(`${base}/components/button`, { waitUntil: 'networkidle0' });
    const label = `related link ${width}`;
    await back(await follow('[data-doc-section="related"] a[href^="/components/toast"]', 'toast', label), label);
  }

  const get = async (path) => {
    const res = await fetch(base + path);
    return res.ok ? res.text() : null;
  };
  const index = await get('/llms.txt');
  expect(index !== null, '/llms.txt is served');
  for (const slug of found.keys()) {
    const md = await get(`/docs/${slug}.md`);
    expect(Boolean(index?.includes(`(docs/${slug}.md)`)) && Boolean(md?.startsWith('# ')), `${slug}: llms.txt links docs/${slug}.md and it is served`);
  }

  for (const pkg of ['eva-daisyui', 'eva-ember']) {
    const dest = mkdtempSync(join(tmpdir(), 'eva-pack-'));
    execFileSync('pnpm', ['pack', '--pack-destination', dest], { cwd: join('packages', pkg), stdio: 'pipe' });
    const tgz = execFileSync('ls', [dest]).toString().trim();
    const listed = execFileSync('tar', ['-tzf', join(dest, tgz)]).toString().split('\n').filter((f) => /^package\/docs\/.*\.md$/.test(f)).map((f) => f.slice('package/docs/'.length)).sort();
    const own = readdirSync(CONTENT).map((f) => JSON.parse(readFileSync(join(CONTENT, f), 'utf8'))).filter((c) => c.package === pkg).map((c) => `${c.slug}.md`).sort();
    expect(JSON.stringify(listed) === JSON.stringify(own), `pnpm pack ${pkg} lists ${own} (got ${listed})`);
    rmSync(dest, { recursive: true, force: true });
  }

  expect(external.length === 0, `no request left the server (${external.join(' ')})`);
  expect(errors.length === 0, `no page errors (${errors.join('; ')})`);
} finally {
  await browser.close();
  server.close();
}

console.log(`screenshots in ${out}`);
if (failures.length) {
  console.error(`component-docs: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('component-docs: ok');
