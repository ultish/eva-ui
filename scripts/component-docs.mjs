// Drives the component detail pages in the built demo. See
// .claude/skills/verify-eva-ui/features/component-docs.md.
//   node scripts/component-docs.mjs [component ...] [--nav | --scroll] [--serial] [--out <dir>] [--dist <dir>]
// The work is split into parts that share nothing, run by three headless Chrome
// processes (each has its own focus and clipboard). --serial runs them one at a
// time in one Chrome.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import puppeteer from 'puppeteer-core';
import { serial } from './themes.mjs';
import { holdAwake } from './awake.mjs';

holdAwake();

// pages that have their scroll position checked; every other one is found by
// walking the galleries
const PAGES = { button: ['actions', 'eva-daisyui'], meter: ['instruments', 'eva-ember'], toast: ['feedback', 'eva-ember'] };
const INSTRUMENTS = ['alert-flash', 'emergency-hex', 'emergency', 'connectors', 'countdown', 'level-bars', 'stat-tile', 'status-plate', 'area-chart', 'bar-chart', 'line-chart', 'hex-field', 'waveform', 'phase-plot', 'scope', 'offset-strips', 'sync-block', 'flow', 'system-map', 'topo-map'];
const GALLERIES = ['actions', 'forms', 'feedback', 'data', 'navigation'];
const CONTENT = 'demo-app/app/docs/content';
const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const SECTIONS = ['purpose', 'install', 'import', 'usage', 'api', 'accessibility', 'themes', 'related'];
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };

// Each is one Chrome. Few, because the machine is often busy with other work.
const CHROMES = 3;
const slugs = readdirSync(CONTENT).map((f) => f.replace('.json', ''));

const usage = (problem) => {
  console.error(
    `${problem}\nusage: node scripts/component-docs.mjs [component ...] [--nav | --scroll] [--serial] [--out <dir>] [--dist <dir>]\ncomponents: ${slugs.join(', ')}`,
  );
  process.exit(2);
};
let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      // only the sidebar and picker navigation checks, and those that need no walk
      nav: { type: 'boolean', default: false },
      // only the scroll position, reload, Back and section address checks
      scroll: { type: 'boolean', default: false },
      serial: { type: 'boolean', default: false },
      out: { type: 'string' },
      dist: { type: 'string', default: 'demo-app/dist' },
    },
  });
} catch (e) {
  usage(e.message);
}
const { nav: navOnly, scroll: scrollOnly, dist: DIST } = args.values;
const names = new Set(args.positionals);
const unknown = [...names].filter((name) => !slugs.includes(name));
if (unknown.length) usage(`no component named: ${unknown.join(', ')}`);
if (navOnly + scrollOnly + (names.size > 0) > 1) usage('choose one of: component names, --nav, --scroll');
if (!existsSync(join(DIST, 'index.html'))) usage(`no build in ${DIST}: run pnpm --dir demo-app build`);
const selected = (name) => names.size === 0 || names.has(name);
const out = args.values.out ?? mkdtempSync(join(tmpdir(), 'eva-docs-'));
mkdirSync(out, { recursive: true });

const failures = [];
const external = [];
const errors = [];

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

// Opening a page directly shows its sidebar entry, and choosing a page in the
// narrow screen's picker moves focus to that page's title.

/** Where the sidebar entry of the page shown is. */
const entry = (page) =>
  page.evaluate(() => {
    const list = document.querySelector('[data-docs-scroll]').getBoundingClientRect();
    const at = document.querySelector('[data-docs-scroll] [aria-current="page"]').getBoundingClientRect();
    return {
      shown: at.top >= Math.max(list.top, 0) && at.bottom <= Math.min(list.bottom, window.innerHeight),
      y: window.scrollY,
      at: `${Math.round(at.top)}-${Math.round(at.bottom)}`,
    };
  });

async function openedDirectly({ page, expect }, theme) {
  const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.setViewport({ width: 1440, height: 900 });
  const hidden = [];
  for (const slug of slugs) {
    await page.goto(`${base}/components/${slug}?theme=${theme}`, { waitUntil: 'load' });
    await page.waitForSelector('[data-docs-scroll] [aria-current="page"]');
    await page.evaluate(() => document.fonts.ready);
    await frames();
    const state = await entry(page);
    if (!state.shown || state.y !== 0) hidden.push(`${slug} (${state.at}, scrollY ${state.y})`);
  }
  expect(slugs.length > 50 && hidden.length === 0, `${theme} 1440x900: all ${slugs.length} pages opened directly show their sidebar entry (hidden: ${hidden.join(', ')})`);
}

async function reachedFromGallery({ page, expect }) {
  await page.setViewport({ width: 1440, height: 900 });
  // from the foot of a gallery, where the page is scrolled when the sidebar appears
  for (const slug of ['topo-map', 'sync-model']) {
    await page.goto(`${base}/instruments`, { waitUntil: 'networkidle0' });
    await page.$eval(`a[href="/components/${slug}"]`, (a) => {
      a.scrollIntoView({ block: 'center' });
      a.click();
    });
    await page.waitForSelector(`[data-doc="${slug}"]`);
    await new Promise((resolve) => setTimeout(resolve, 500));
    const state = await entry(page);
    expect(state.shown, `${slug} from the gallery: its sidebar entry is shown (${state.at}, scrollY ${state.y})`);
  }
}

async function picker({ page, expect }) {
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

const settle = () => new Promise((resolve) => setTimeout(resolve, 500));

// every specimen links to a page; the pages found are what the other parts check
const found = new Map([['meter', ['instruments', 'meter']]]);

async function walk({ page, expect }) {
  // every specimen on these galleries links to a page
  await page.setViewport({ width: 1440, height: 900 });
  for (const gallery of GALLERIES) {
    await page.goto(`${base}/${gallery}`, { waitUntil: 'networkidle0' });
    const specimens = await page.$$eval('[data-component]', (els) =>
      els.map((el) => [el.dataset.component, el.querySelector('a[data-doc-link]')?.getAttribute('href') ?? null]),
    );
    if (!names.size) expect(specimens.length > 0, `${gallery}: has specimens`);
    for (const [name, href] of specimens) {
      if (selected(name)) expect(href !== null, `${gallery}: ${name} links to a detail page`);
      const slug = href?.replace('/components/', '').split('?')[0];
      if (slug && !found.has(slug)) found.set(slug, [gallery, name]);
    }
  }
  await page.goto(`${base}/`, { waitUntil: 'networkidle0' });
  if (selected('theme')) expect((await page.$('a[href="/components/theme"]')) !== null, 'overview links the theme service page');
  found.set('theme', ['', null]);

  // the instrument and chart specimens: the other addons' widgets have no page
  await page.goto(`${base}/instruments`, { waitUntil: 'networkidle0' });
  for (const name of INSTRUMENTS) {
    const href = await page.$eval(`[data-component="${name}"]`, (el) => el.querySelector('a[data-doc-link]')?.getAttribute('href') ?? null);
    if (selected(name)) expect(href === `/components/${name}`, `instruments: ${name} links to its detail page`);
    found.set(name, ['instruments', name]);
  }
  if (selected('sync-model')) expect((await page.$('a[href="/components/sync-model"]')) !== null, 'instruments links the sync model page');
  found.set('sync-model', ['instruments', null]);
  // no specimen: it is reached from the docs sidebar
  found.set('post-layer', ['components', null]);
}

/**
 * The code blocks and live example boxes of the page shown. Each needs an edge
 * a reader can tell from what is behind it. A code block also needs such a fill,
 * readable text on it, and, when a line is too long, its own sideways scroll
 * inside the screen. An example box keeps the page's fill, and its edge has the
 * code blocks' colour.
 */
const codeBlocks = (page) =>
  page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    // the colour seen when each of these is painted over the one before
    const paint = (colours) => {
      for (const colour of ['#000', ...colours]) {
        ctx.fillStyle = colour;
        ctx.fillRect(0, 0, 1, 1);
      }
      return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const light = (rgb) => {
      const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
    const blocks = [...document.querySelectorAll('main pre')];
    const bad = [];
    let scrolled = 0;
    const backdrop = (node) => {
      const behind = [];
      for (let el = node.parentElement; el; el = el.parentElement) behind.unshift(getComputedStyle(el).backgroundColor);
      return behind;
    };
    const faintEdges = (name, node) => {
      const behind = backdrop(node);
      const style = getComputedStyle(node);
      const around = paint(behind);
      return ['Top', 'Right', 'Bottom', 'Left'].flatMap((side) => {
        const edge = paint([...behind, style.backgroundColor, style[`border${side}Color`]]);
        const seen = parseFloat(style[`border${side}Width`]) >= 1 && style[`border${side}Style`] !== 'none' && contrast(edge, around) >= 1.3;
        return seen ? [] : [`${name}: no visible ${side.toLowerCase()} edge (${contrast(edge, around).toFixed(2)}:1)`];
      });
    };
    blocks.forEach((pre, i) => {
      const behind = backdrop(pre);
      const style = getComputedStyle(pre);
      const around = paint(behind);
      const fill = paint([...behind, style.backgroundColor]);
      if (fill.join() === around.join()) bad.push(`block ${i}: fill ${fill} is the page's`);
      bad.push(...faintEdges(`block ${i}`, pre));
      const text = contrast(paint([...behind, style.backgroundColor, getComputedStyle(pre.querySelector('code')).color]), fill);
      if (text < 4.5) bad.push(`block ${i}: text ${text.toFixed(2)}:1`);
      // a block behind the Code tab has no box
      if (!pre.checkVisibility()) return;
      const box = pre.getBoundingClientRect();
      if (box.left < 0 || box.right > document.documentElement.clientWidth + 0.5) bad.push(`block ${i}: leaves the screen (${box.left}-${box.right})`);
      if (pre.scrollWidth <= pre.clientWidth) return;
      pre.scrollLeft = pre.scrollWidth;
      if (['auto', 'scroll'].includes(style.overflowX) && pre.scrollLeft > 0) scrolled++;
      else bad.push(`block ${i}: a long line does not scroll`);
      pre.scrollLeft = 0;
    });
    const sides = (node) => ['Top', 'Right', 'Bottom', 'Left'].map((side) => getComputedStyle(node)[`border${side}Color`]);
    const codeEdges = [...new Set(blocks.flatMap(sides))];
    const boxes = [...document.querySelectorAll('main [data-example-preview]')];
    const boxBad = boxes.flatMap((box) => {
      const own = [...new Set(sides(box))];
      return [
        ...(box.checkVisibility() ? [] : ['box: not shown']),
        ...faintEdges('box', box),
        ...(codeEdges.length === 1 && own.join() === codeEdges.join() ? [] : [`box: edge ${own.join(' ')}, code blocks ${codeEdges.join(' ')}`]),
      ];
    });
    return { count: blocks.length, scrolled, bad, boxes: boxes.length, boxBad };
  });

/** The box of every example on a component page, each example chosen in turn. */
async function exampleBoxes(page) {
  const tabs = await page.$$('[data-doc-tabs="examples"] [role="tab"]');
  const examples = Math.max(tabs.length, 1);
  let count = 0;
  const bad = [];
  for (let i = 0; i < examples; i++) {
    if (tabs.length) await tabs[i].click();
    const { boxes, boxBad } = await codeBlocks(page);
    count += boxes;
    bad.push(...boxBad.map((what) => `example ${i}, ${what}`));
  }
  return { count, examples, bad };
}

/** The docs pages with code blocks that no component has. */
async function guides({ page, expect }) {
  for (const theme of THEMES) {
    for (const width of [1440, 390]) {
      await page.setViewport({ width, height: 900, hasTouch: width === 390 });
      for (const slug of ['getting-started', 'class-names']) {
        await page.goto(`${base}/components/${slug}?theme=${theme}`, { waitUntil: 'networkidle0' });
        const { count, scrolled, bad } = await codeBlocks(page);
        const applied = await page.evaluate(() => document.documentElement.dataset.theme);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(applied === theme && count > 0 && (width === 1440 || scrolled > 0) && over <= 0 && bad.length === 0, `${slug} ${theme} ${width}: ${count} code blocks stand out, ${scrolled} scroll, overflow ${over}px (${bad.slice(0, 3).join('; ')})`);
        await page.screenshot({ path: join(out, `${slug}-${theme}-${width}.png`), fullPage: true });
      }
    }
  }
}

async function componentPage({ page, expect }, slug) {
  const [gallery, specimen] = found.get(slug);
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${base}/${gallery}`, { waitUntil: 'networkidle0' });
  const link = specimen ? `[data-component="${specimen}"] a[data-doc-link]` : `a[href="/components/${slug}"]`;
  const linked = (await page.$(link)) !== null && (await tabTo(page, link));
  expect(linked, `${slug}: gallery link is reached with Tab`);
  if (linked) await page.keyboard.press('Enter');
  else await page.goto(`${base}/components/${slug}`, { waitUntil: 'networkidle0' });
  const shown = await page.waitForSelector(`[data-doc="${slug}"]`, { timeout: 5000 }).catch(() => null);
  expect(shown !== null && new URL(page.url()).pathname === `/components/${slug}`, `${slug}: detail page at /components/${slug}`);
  if (!shown) return;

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
      const code = await codeBlocks(page);
      expect(code.count > 0 && code.bad.length === 0, `${slug} ${theme} ${width}: ${code.count} code blocks stand out, ${code.scrolled} scroll (${code.bad.slice(0, 3).join('; ')})`);
      const box = await exampleBoxes(page);
      expect(box.count === box.examples && box.bad.length === 0, `${slug} ${theme} ${width}: ${box.count} of ${box.examples} example boxes have the code blocks' edge (${box.bad.slice(0, 3).join('; ')})`);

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

async function linksAndBack({ page, expect }) {
  // Following a link from part way down a page starts at the title of the next
  // one, and Back returns to where the reader was.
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
}

async function reloads({ page, expect }) {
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
}

async function sectionAddresses({ page, expect }) {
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
}

async function landing({ page, expect }) {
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
}

async function served({ expect }) {
  const get = async (path) => {
    const res = await fetch(base + path);
    return res.ok ? res.text() : null;
  };
  const index = await get('/llms.txt');
  expect(index !== null, '/llms.txt is served');
  for (const slug of [...found.keys()].filter(selected)) {
    const md = await get(`/docs/${slug}.md`);
    expect(Boolean(index?.includes(`(docs/${slug}.md)`)) && Boolean(md?.startsWith('# ')), `${slug}: llms.txt links docs/${slug}.md and it is served`);
  }
}

const run = promisify(execFile);

async function packed({ expect }) {
  for (const pkg of ['eva-daisyui', 'eva-ember', 'eva-ember-flow', 'eva-ember-topo', 'eva-ember-post']) {
    const dest = mkdtempSync(join(tmpdir(), 'eva-pack-'));
    // not the Sync forms: they would stall the server every Chrome reads from
    await run('pnpm', ['pack', '--pack-destination', dest], { cwd: join('packages', pkg) });
    const [tgz] = readdirSync(dest);
    const listed = (await run('tar', ['-tzf', join(dest, tgz)])).stdout.split('\n').filter((f) => /^package\/docs\/.*\.md$/.test(f)).map((f) => f.slice('package/docs/'.length)).sort();
    const own = readdirSync(CONTENT).map((f) => JSON.parse(readFileSync(join(CONTENT, f), 'utf8'))).filter((c) => c.package === pkg).map((c) => `${c.slug}.md`).concat(pkg === 'eva-daisyui' ? ['class-names.md', 'getting-started.md'] : []).sort();
    expect(JSON.stringify(listed) === JSON.stringify(own), `pnpm pack ${pkg} lists ${own} (got ${listed})`);
    rmSync(dest, { recursive: true, force: true });
  }
}

// One Chrome process per lane, started when the lane takes its first part.
const lanes = Array.from({ length: serial ? 1 : CHROMES }, () => null);
let aborted = false;

const launch = async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    // Back from another document must load the page again, not wake a kept one
    args: ['--disable-features=BackForwardCache'],
  });
  await browser.defaultBrowserContext().overridePermissions(base, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  return browser;
};

async function newPage(browser) {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    if (r.url().startsWith(base) || r.url().startsWith('data:')) return r.continue().catch(() => {});
    external.push(r.url());
    return r.abort().catch(() => {});
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return page;
}

const closeAll = () => Promise.all(lanes.map((browser) => browser?.close().catch(() => {})));

/**
 * Runs the parts, as many at once as there are lanes, and prints each part's
 * lines in the order given. The first part to throw stops the run.
 */
async function runParts(parts) {
  const logs = parts.map(() => []);
  const done = parts.map(() => false);
  let printed = 0;
  let next = 0;
  const flush = (all) => {
    while (printed < parts.length && (all || done[printed])) {
      for (const line of logs[printed++]) console.log(line);
    }
  };
  const lane = async (_, at) => {
    while (!aborted && next < parts.length) {
      const i = next++;
      const [name, task] = parts[i];
      const expect = (ok, what) => {
        logs[i].push(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
        if (!ok) failures.push(what);
      };
      const started = Date.now();
      try {
        lanes[at] ??= await launch();
        if (aborted) return;
        const page = await newPage(lanes[at]);
        await task({ page, expect });
        await page.close();
        logs[i].push(`part ${name}: ${Math.round((Date.now() - started) / 1000)}s`);
      } catch (e) {
        // the other lanes fail too once their Chrome is closed: not news
        if (aborted) return;
        aborted = true;
        expect(false, `part ${name} threw: ${e.stack ?? e}`);
        await closeAll();
      }
      done[i] = true;
      flush(false);
    }
  };
  await Promise.all(lanes.map(lane));
  flush(true);
}

const scrollParts = [
  ['scroll: links, Back and sidebar', linksAndBack],
  ['scroll: reload', reloads],
  ['scroll: section addresses', sectionAddresses],
];
const pagePart = (slug) => [`page ${slug}`, (at) => componentPage(at, slug)];

try {
  if (!navOnly && !scrollOnly) await runParts([['gallery walk', walk]]);
  let parts;
  if (names.size) {
    const pages = [...names].filter((slug) => found.has(slug));
    parts = [
      ...pages.map(pagePart),
      [
        'served markdown',
        async (at) => {
          for (const slug of names) at.expect(found.has(slug), `${slug}: has a gallery link or a known route`);
          await served(at);
        },
      ],
    ];
  } else if (scrollOnly) {
    parts = scrollParts;
  } else {
    parts = [
      // first: it takes longest of the parts that are not pages
      ['packed docs', packed],
      ['guide code blocks', guides],
      ...scrollParts,
      ['picker navigation', picker],
      ...THEMES.map((theme) => [`sidebar ${theme}`, (at) => openedDirectly(at, theme)]),
      ['sidebar from the gallery', reachedFromGallery],
      ...(navOnly ? [] : [...found.keys()].map(pagePart)),
      ['landing', landing],
      ['served markdown', served],
    ];
  }
  if (!aborted) await runParts(parts);
  console.log(`${external.length === 0 ? 'ok  ' : 'FAIL'} no request left the server (${external.join(' ')})`);
  if (external.length) failures.push('request left the server');
  console.log(`${errors.length === 0 ? 'ok  ' : 'FAIL'} no page errors (${errors.join('; ')})`);
  if (errors.length) failures.push('page errors');
} finally {
  await closeAll();
  server.closeAllConnections();
  server.close();
}

console.log(`screenshots in ${out}`);
if (failures.length) {
  console.error(`component-docs: ${failures.length} failure(s)`);
  process.exit(1);
}
// not waiting for the event loop: a helper Chrome leaves behind can hold the
// browser's stderr pipe open for minutes
process.stdout.write('component-docs: ok\n', () => process.exit(0));
