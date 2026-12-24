// Drives the docs section links of the built demo, the docs landing page and the
// Overview page, in the three themes at 1440 and 390.
//   node scripts/docs-nav.mjs [--out <dir>]
// Build first: pnpm --dir demo-app build. See
// .claude/skills/verify-eva-ui/features/docs-nav.md.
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
const out = values.out ?? mkdtempSync(join(tmpdir(), 'eva-docs-nav-'));
mkdirSync(out, { recursive: true });

const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const ENTRIES = [
  ['Index', '/components'],
  ['Getting started', '/components/getting-started'],
  ['Eva class names', '/components/class-names'],
];
const NAV = 'nav[aria-label="Documentation"]';

let failed = 0;
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed++;
};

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

// the theme of the address is carried on every link
const to = (path) => `:is([href="${path}"], [href^="${path}?"])`;

async function open(page, path, theme, ready) {
  await page.mouse.move(0, 0);
  await page.goto(`${base}${path}?theme=${theme}`, { waitUntil: 'load' });
  await page.waitForSelector(`html[data-theme="${theme}"]`);
  await page.waitForSelector(ready, { timeout: 10000 }).catch(() => null);
  await page.evaluate(() => document.fonts.ready);
}

/** What a reader sees of the three entries. */
const entries = (page) =>
  page.evaluate((nav) => {
    const root = document.querySelector(nav);
    const list = document.querySelector('[data-docs-picker]')?.checkVisibility()
      ? document.querySelector('[data-docs-picker]')
      : document.querySelector('[data-docs-filter]');
    return {
      gap: root && list ? list.getBoundingClientRect().top - root.getBoundingClientRect().bottom : -1,
      over: document.documentElement.scrollWidth - window.innerWidth,
      pickerOpen: document.querySelector('[data-docs-picker]')?.getAttribute('aria-expanded'),
      marked: document.querySelectorAll(`${nav} [aria-current]`).length,
      links: [...document.querySelectorAll(`${nav} a`)].map((a) => {
        const s = getComputedStyle(a);
        return {
          text: a.textContent.trim().replace(/\s+/g, ' '),
          href: new URL(a.href).pathname,
          current: a.getAttribute('aria-current'),
          visible: a.checkVisibility(),
          size: parseFloat(s.fontSize),
          height: a.getBoundingClientRect().height,
          underline: s.textDecorationLine,
          fill: s.backgroundColor,
          // the bar beside the current entry: a mark that is not the text colour
          bar: parseFloat(s.borderInlineStartWidth) > 0 && !/rgba\(.*, 0\)$|transparent|\/ 0\)$/.test(s.borderInlineStartColor),
        };
      }),
    };
  }, NAV);

function checkEntries(seen, path, at) {
  expect(seen.links.map((l) => `${l.text} ${l.href}`).join() === ENTRIES.map((e) => e.join(' ')).join(), `${at}: the three entries are in the Documentation landmark`);
  expect(seen.links.length === 3 && seen.links.every((l) => l.visible && l.size >= 16 && l.height >= 40 && l.underline === 'none'), `${at}: full-size entries, not underlined text (${seen.links.map((l) => `${l.size}px/${l.height}`)})`);
  const current = seen.links.filter((l) => l.current === 'page');
  const wanted = ENTRIES.filter((e) => e[1] === path).map((e) => e[1]);
  expect(current.map((l) => l.href).join() === wanted.join() && seen.marked === wanted.length, `${at}: aria-current="page" on ${wanted.join() || 'none'} (${current.map((l) => l.href).join() || 'none'})`);
  const others = seen.links.filter((l) => l.current !== 'page');
  expect(others.every((l) => !l.bar) && current.every((l) => l.bar && others.every((o) => o.fill !== l.fill)), `${at}: only the current entry has the bar and its own fill`);
  expect(seen.gap >= 8, `${at}: apart from the component list (${seen.gap}px)`);
  expect(seen.over <= 0, `${at}: no sideways overflow (${seen.over}px)`);
}

/** Real Tab presses from the top of the page; the ring on each entry reached. */
async function rings(page) {
  const found = [];
  for (let i = 0; i < 40 && found.length < 3; i++) {
    await page.keyboard.press('Tab');
    const ring = await page.evaluate((nav) => {
      const el = document.activeElement;
      if (!el?.closest(nav)) return null;
      const s = getComputedStyle(el);
      return { text: el.textContent.trim().replace(/\s+/g, ' '), ring: el.matches(':focus-visible') && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1 && !/, 0\)$/.test(s.outlineColor) };
    }, NAV);
    if (ring) found.push(ring);
  }
  return found;
}

const button = (page, selector) =>
  page.evaluate((selector) => {
    const el = document.querySelector(selector);
    if (!el?.checkVisibility()) return null;
    const s = getComputedStyle(el);
    return { text: el.textContent.trim().replace(/\s+/g, ' '), fill: s.backgroundColor, bottom: el.getBoundingClientRect().bottom };
  }, selector);

try {
  const page = await browser.newPage();
  for (const theme of THEMES) {
    for (const width of [1440, 390]) {
      const at = `${theme} ${width}`;
      await page.setViewport({ width, height: 900, hasTouch: width === 390, isMobile: width === 390 });

      for (const [path, name] of [...ENTRIES.map((e) => [e[1], e[0]]), ['/components/button', 'a component page']]) {
        await open(page, path, theme, '[data-docs-nav]');
        checkEntries(await entries(page), path, `${at}, ${name}`);
      }

      await open(page, '/components/button', theme, '[data-docs-nav]');
      const reached = await rings(page);
      expect(reached.map((r) => r.text).join() === ENTRIES.map((e) => e[0]).join() && reached.every((r) => r.ring), `${at}: Tab reaches each entry with a focus ring (${reached.map((r) => `${r.text}:${r.ring}`)})`);

      // following an entry moves the mark
      await open(page, '/components', theme, '[data-docs-nav]');
      for (const [text, href] of [ENTRIES[1], ENTRIES[2], ENTRIES[0]]) {
        const link = await page.$(`${NAV} a${to(href)}`);
        if (!link) {
          expect(false, `${at}: no entry to follow to ${text}`);
          continue;
        }
        await link.click();
        const moved = await page.waitForSelector(`${NAV} a${to(href)}[aria-current="page"]`, { timeout: 5000 }).catch(() => null);
        expect(Boolean(moved) && (await entries(page)).marked === 1, `${at}: following ${text} marks it alone`);
      }

      await open(page, '/components', theme, '[data-docs-landing]');
      const start = await button(page, `[data-docs-landing] a.btn-primary${to('/components/getting-started')}`);
      const names = await button(page, `[data-docs-landing] a.btn${to('/components/class-names')}`);
      expect(Boolean(start) && start.bottom <= 900, `${at}: the landing page opens with a Getting started button on screen`);
      expect(Boolean(start && names) && names.fill !== start.fill, `${at}: Eva class names is a secondary button there`);
      await page.screenshot({ path: join(out, `docs-${theme}-${width}.png`) });

      await open(page, '/components/getting-started', theme, '[data-guide]');
      await page.screenshot({ path: join(out, `getting-started-${theme}-${width}.png`) });

      await open(page, '/', theme, 'nav[aria-label="Component groups"]');
      const go = await button(page, `main a.btn-primary${to('/components/getting-started')}`);
      const index = await button(page, `main a.btn${to('/components')}`);
      expect(Boolean(go && index) && go.fill !== index.fill && go.bottom <= 900, `${at}: Overview has a primary Getting started and a secondary component index button`);
      await page.screenshot({ path: join(out, `overview-${theme}-${width}.png`) });
      expect((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `${at}: Overview has no sideways overflow`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`screenshots: ${out}`);
process.stdout.write(`${failed ? `docs-nav: ${failed} failed` : 'docs-nav: ok'}\n`, () => process.exit(failed ? 1 : 0));
