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
const INSTRUMENTS = ['alert-flash', 'emergency-hex', 'emergency', 'connectors', 'countdown', 'level-bars', 'stat-tile', 'status-plate', 'area-chart', 'bar-chart', 'line-chart', 'hex-field', 'waveform', 'phase-plot', 'scope', 'offset-strips', 'sync-block', 'flow', 'system-map', 'topo-map'];
const GALLERIES = ['actions', 'forms', 'feedback', 'data', 'navigation'];
const CONTENT = 'demo-app/app/docs/content';
const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const SECTIONS = ['purpose', 'install', 'import', 'usage', 'api', 'accessibility', 'themes', 'related'];
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };

// --nav: only the sidebar and picker navigation checks
const navOnly = process.argv.includes('--nav');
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
  // Back from another document must load the page again, not wake a kept one
  args: ['--disable-features=BackForwardCache'],
});

/**
 * Opening a page directly shows its sidebar entry, and choosing a page in the
 * narrow screen's picker moves focus to that page's title.
 */
async function navigation(page) {
  const slugs = readdirSync(CONTENT).map((f) => f.replace('.json', ''));
  const entry = () =>
    page.evaluate(() => {
      const list = document.querySelector('[data-docs-scroll]').getBoundingClientRect();
      const at = document.querySelector('[data-docs-scroll] [aria-current="page"]').getBoundingClientRect();
      return {
        shown: at.top >= Math.max(list.top, 0) && at.bottom <= Math.min(list.bottom, window.innerHeight),
        y: window.scrollY,
        at: `${Math.round(at.top)}-${Math.round(at.bottom)}`,
      };
    });
  const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.setViewport({ width: 1440, height: 900 });
  for (const theme of THEMES) {
    const hidden = [];
    for (const slug of slugs) {
      await page.goto(`${base}/components/${slug}?theme=${theme}`, { waitUntil: 'load' });
      await page.waitForSelector('[data-docs-scroll] [aria-current="page"]');
      await page.evaluate(() => document.fonts.ready);
      await frames();
      const state = await entry();
      if (!state.shown || state.y !== 0) hidden.push(`${slug} (${state.at}, scrollY ${state.y})`);
    }
    expect(slugs.length > 50 && hidden.length === 0, `${theme} 1440x900: all ${slugs.length} pages opened directly show their sidebar entry (hidden: ${hidden.join(', ')})`);
  }

  // from the foot of a gallery, where the page is scrolled when the sidebar appears
  for (const slug of ['topo-map', 'sync-model']) {
    await page.goto(`${base}/instruments`, { waitUntil: 'networkidle0' });
    await page.$eval(`a[href="/components/${slug}"]`, (a) => {
      a.scrollIntoView({ block: 'center' });
      a.click();
    });
    await page.waitForSelector(`[data-doc="${slug}"]`);
    await new Promise((resolve) => setTimeout(resolve, 500));
    const state = await entry();
    expect(state.shown, `${slug} from the gallery: its sidebar entry is shown (${state.at}, scrollY ${state.y})`);
  }

  const focused = async (slug) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return page.evaluate((s) => {
      const title = document.querySelector(`[data-doc="${s}"] h2`);
      const box = title?.getBoundingClientRect();
      const active = document.activeElement;
      const picker = document.querySelector('[data-docs-picker]').getAttribute('aria-expanded');
      return `picker ${picker}, focus ${active === title ? 'title' : active.tagName}, title ${box && box.top >= 0 && box.bottom <= window.innerHeight ? 'in view' : 'out of view'}`;
    }, slug);
  };
  const open = async () => {
    await tabTo(page, '[data-docs-picker]');
    await page.keyboard.press('Enter');
  };
  const wanted = 'picker false, focus title, title in view';
  await page.setViewport({ width: 390, height: 844, hasTouch: true });
  for (const theme of THEMES) {
    for (const [from, slug] of [['/components/button', 'toast'], ['/components', 'meter'], ['/components/toast', 'toast']]) {
      await page.goto(`${base}${from}?theme=${theme}`, { waitUntil: 'networkidle0' });
      await open();
      await tabTo(page, `[data-docs-nav] a[href^="/components/${slug}"]`);
      await page.keyboard.press('Enter');
      let got = await focused(slug);
      expect(got === wanted, `${theme} 390, Enter on the ${slug} link from ${from}: ${got}`);

      await page.goto(`${base}${from}?theme=${theme}`, { waitUntil: 'networkidle0' });
      await open();
      await tabTo(page, '[data-docs-filter]');
      await page.keyboard.type(slug);
      await page.keyboard.press('Enter');
      got = await focused(slug);
      expect(got === wanted, `${theme} 390, Enter in the filter for ${slug} from ${from}: ${got}`);
    }
  }
  await page.screenshot({ path: join(out, 'picker-title-390.png') });
}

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

  await navigation(page);
  const found = new Map([['meter', ['instruments', 'meter']]]);
  if (!navOnly) {
  // every specimen on these galleries links to a page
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
  // no specimen: it is reached from the docs sidebar
  found.set('post-layer', ['components', null]);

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
            live: document.querySelectorAll('[data-doc-part="usage"] :is(input, select, textarea, canvas, [role="tab"], button:not([data-copy]), [data-example-preview])').length,
            preview: document.querySelectorAll('[data-doc-part="preview"] [data-example-preview]').length,
            over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            theme: document.documentElement.dataset.theme,
          }),
          SECTIONS,
        );
        expect(state.theme === theme && state.missing.length === 0 && state.preview === 1 && state.live === 0 && state.over <= 0, `${slug} ${theme} ${width}: sections (missing: ${state.missing}), ${state.preview} preview, ${state.live} live in how-to-use, overflow ${state.over}px`);
        await page.screenshot({ path: join(out, `${slug}-${theme}-${width}.png`), fullPage: true });

        // every other page is one click away: in the sidebar, or through the picker
        const reach = () =>
          page.evaluate(() =>
            [...document.querySelectorAll('[data-docs-nav] a')].filter((a) => a.checkVisibility()).length,
          );
        const before = await reach();
        if (width === 390) await page.click('[data-docs-picker]').catch(() => {});
        const after = await reach();
        expect(
          width === 390 ? before === 0 && after >= found.size : before >= found.size,
          `${slug} ${theme} ${width}: ${before} links listed, ${after} with the picker`,
        );
      }
    }

    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${base}/components/${slug}`, { waitUntil: 'networkidle0' });
    const copiesShownSource = async () => {
      await page.evaluate(() => navigator.clipboard.writeText(''));
      if (!(await tabTo(page, '[data-copy]'))) return false;
      await page.keyboard.press('Enter');
      return page
        .waitForFunction(
          async () => {
            const code = document.activeElement.closest('[data-source]').querySelector('pre code').textContent;
            return code.length > 0 && (await navigator.clipboard.readText()) === code;
          },
          { timeout: 3000 },
        )
        .then(() => true, () => false);
    };
    // the how-to-use blocks, in Tab order
    const count = await page.$$eval('[data-doc-part="usage"] [data-copy]', (els) => els.length);
    let copied = 0;
    for (let i = 0; i < count; i++) if (await copiesShownSource()) copied++;
    expect(count > 0 && copied === count, `${slug}: Tab and Enter copy the shown source (${copied}/${count})`);

    // each example: reach its tab and Code by keyboard, then copy
    await page.goto(`${base}/components/${slug}`, { waitUntil: 'networkidle0' });
    const examples = JSON.parse(readFileSync(join(CONTENT, `${slug}.json`), 'utf8')).examples;
    let shownCount = 0;
    for (let i = 0; i < examples.length; i++) {
      await page.goto(`${base}/components/${slug}`, { waitUntil: 'networkidle0' });
      if (examples.length > 1) {
        await tabTo(page, '[data-doc-tabs="examples"] [role="tab"]');
        for (let j = 0; j < i; j++) await page.keyboard.press('ArrowRight');
      }
      await tabTo(page, '[data-doc-tabs="view"] [role="tab"]');
      await page.keyboard.press('ArrowRight');
      const file = await page.$eval('[data-example]', (el) => el.dataset.example);
      if (file === examples[i].file && (await copiesShownSource())) shownCount++;
    }
    expect(shownCount === examples.length, `${slug}: every example's source is reached and copied by keyboard (${shownCount}/${examples.length})`);
  }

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

  // a reload, and Back from another document, return to where the reader was,
  // although the page renders only once its data has arrived
  await page.setViewport({ width: 1440, height: 700 });
  for (const path of ['/components/button', '/components/meter', '/components']) {
    await page.goto(`${base}${path}`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => window.scrollTo(0, 900));
    await settle();
    const from = await page.evaluate(() => window.scrollY);
    const returned = async (how) => {
      await settle();
      const now = await page.evaluate(() => window.scrollY);
      expect(from > 0 && Math.abs(now - from) <= 2, `${path}: ${how} returns to scrollY ${from} (at ${now})`);
    };
    await page.reload({ waitUntil: 'networkidle0' });
    await returned('a reload');
    await page.goto(`${base}/llms.txt`);
    await page.goBack({ waitUntil: 'networkidle0' });
    await returned('Back from another document');
  }

  // Back and Forward into a docs page from a reloaded gallery, when its data
  // has to be loaded again, return to where the reader was
  const scrollY = () => page.evaluate(() => window.scrollY);
  const at = async (from, label) => {
    await settle();
    const now = await scrollY();
    expect(from > 0 && Math.abs(now - from) <= 2, `${label} returns to scrollY ${from} (at ${now})`);
  };
  const scrollTo900 = async () => {
    await page.evaluate(() => window.scrollTo(0, 900));
    await settle();
    return scrollY();
  };
  // clicked from the script: the header is off screen, and must stay there
  const headerLink = async (gallery) => {
    await page.$eval(`a[href="/${gallery}"]`, (a) => a.click());
    await page.waitForSelector('[data-component]');
    await settle();
  };
  for (const width of [1440, 390]) {
    await page.setViewport({ width, height: 700, hasTouch: width === 390 });
    for (const [slug, gallery] of [['button', 'actions'], ['meter', 'forms']]) {
      const specimens = PAGES[slug][0];
      const label = `${slug} ${width}, ${gallery} reloaded`;
      await page.goto(`${base}/components/${slug}`, { waitUntil: 'networkidle0' });
      const from = await scrollTo900();
      await headerLink(gallery);
      await page.reload({ waitUntil: 'networkidle0' });
      await page.goBack({ waitUntil: 'networkidle0' });
      await at(from, `${label}: Back`);

      // Forward: the docs page is left by Back this time
      await page.goto(`${base}/${specimens}`, { waitUntil: 'networkidle0' });
      await page.$eval(`[data-component="${slug}"] a[data-doc-link]`, (a) => a.click());
      await page.waitForSelector(`[data-doc="${slug}"]`);
      await settle();
      const left = await scrollTo900();
      await page.goBack();
      await page.waitForSelector('[data-component]');
      await page.reload({ waitUntil: 'networkidle0' });
      await page.goForward({ waitUntil: 'networkidle0' });
      await at(left, `${label}: Forward from ${specimens}`);

      await page.goto(`${base}/${gallery}`, { waitUntil: 'networkidle0' });
      await page.$eval('a[href="/components"]', (a) => a.click());
      await page.waitForSelector('[data-docs-landing]');
      const index = await scrollTo900();
      await page.goBack();
      await page.waitForSelector('[data-component]');
      await page.reload({ waitUntil: 'networkidle0' });
      await page.goForward({ waitUntil: 'networkidle0' });
      await at(index, `${label}: Forward to the index`);
    }
  }

  // the sidebar keeps its place from one component to the next
  await page.setViewport({ width: 1440, height: 500 });
  await page.goto(`${base}/components/button`, { waitUntil: 'networkidle0' });
  await page.$eval('[data-docs-nav] a[href="/components/toggle-group"]', (a) => a.scrollIntoView({ block: 'nearest' }));
  const scroller = () => page.$eval('[data-docs-scroll]', (el) => el.scrollTop);
  await page.$eval('[data-docs-scroll]', (el) => (el.scrollTop = 200));
  const held = await scroller();
  const visibleLink = await page.$eval('[data-docs-scroll]', (el) => {
    const box = el.getBoundingClientRect();
    return [...el.querySelectorAll('a')].find((a) => {
      const r = a.getBoundingClientRect();
      return r.top > box.top + 40 && r.bottom < box.bottom - 40 && !a.hasAttribute('aria-current');
    })?.getAttribute('href');
  });
  await page.click(`[data-docs-nav] a[href="${visibleLink}"]`);
  await settle();
  expect(held > 0 && (await scroller()) === held, `sidebar scroll is kept (${held}, then ${await scroller()})`);

  // a section has its own address, and the on-this-page links use it
  const sectionTop = (id) => page.$eval(`#${id}`, (el) => Math.round(el.getBoundingClientRect().top));
  for (const width of [1440, 390]) {
    await page.setViewport({ width, height: 700, hasTouch: width === 390 });
    for (const id of SECTIONS) {
      await page.goto('about:blank');
      await page.goto(`${base}/components/meter#${id}`, { waitUntil: 'networkidle0' });
      await settle();
      const top = await sectionTop(id);
      const atEnd = await page.evaluate(() => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2);
      expect(top >= -2 && (top < 120 || atEnd), `direct link #${id} at ${width} (top ${top})`);
    }
    await page.goto(`${base}/actions`, { waitUntil: 'networkidle0' });
    await page.click('[data-component="button"] a[data-doc-link]');
    await page.waitForSelector('[data-doc="button"]');
    for (const id of SECTIONS) {
      await page.$eval(`nav[aria-label="On this page"] a[href="#${id}"]`, (a) => a.click());
      await settle();
      const top = await sectionTop(id);
      const atEnd = await page.evaluate(() => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2);
      expect(top >= -2 && (top < 120 || atEnd) && new URL(page.url()).hash === `#${id}`, `on this page #${id} at ${width} (top ${top}, ${new URL(page.url()).hash})`);
    }
    await page.goBack();
    await settle();
    expect(new URL(page.url()).pathname === '/actions', `Back from section links leaves the component at ${width} (${page.url()})`);
  }

  // the landing page, in every theme and width
  for (const theme of THEMES) {
    for (const width of [1440, 390]) {
      await page.setViewport({ width, height: 900, hasTouch: width === 390 });
      await page.goto(`${base}/components?theme=${theme}`, { waitUntil: 'networkidle0' });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect((await page.$('[data-docs-landing]')) !== null && over <= 0, `landing ${theme} ${width}: overflow ${over}px`);
      await page.screenshot({ path: join(out, `landing-${theme}-${width}.png`), fullPage: true });
    }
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

  for (const pkg of ['eva-daisyui', 'eva-ember', 'eva-ember-flow', 'eva-ember-topo', 'eva-ember-post']) {
    const dest = mkdtempSync(join(tmpdir(), 'eva-pack-'));
    execFileSync('pnpm', ['pack', '--pack-destination', dest], { cwd: join('packages', pkg), stdio: 'pipe' });
    const tgz = execFileSync('ls', [dest]).toString().trim();
    const listed = execFileSync('tar', ['-tzf', join(dest, tgz)]).toString().split('\n').filter((f) => /^package\/docs\/.*\.md$/.test(f)).map((f) => f.slice('package/docs/'.length)).sort();
    const own = readdirSync(CONTENT).map((f) => JSON.parse(readFileSync(join(CONTENT, f), 'utf8'))).filter((c) => c.package === pkg).map((c) => `${c.slug}.md`).concat(pkg === 'eva-daisyui' ? ['getting-started.md'] : []).sort();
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
