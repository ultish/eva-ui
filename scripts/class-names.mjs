// Drives the Eva class names page of the built demo, then tries the CSS block it
// shows: compiled with Tailwind and daisyUI alone (light, dark), and with
// eva-daisyui (the three Eva themes, with and without the block).
//   node scripts/class-names.mjs [--out <dir>] [--against <git ref>]
// --against also requires every button the toggled-link rule is not about to
// compute the same styles as with eva-daisyui's CSS at that ref.
// Build first: pnpm --dir demo-app build. See
// .claude/skills/verify-eva-ui/features/class-names.md.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { holdAwake } from './awake.mjs';

holdAwake();

const DIST = 'demo-app/dist';
const { values } = parseArgs({ options: { out: { type: 'string' }, against: { type: 'string' } } });
const out = values.out ?? mkdtempSync(join(tmpdir(), 'eva-class-names-'));
mkdirSync(out, { recursive: true });

const ALIASES = [
  ['btn', 'btn-nominal', 'btn-success'],
  ['btn', 'btn-emergency', 'btn-error'],
  ['btn', 'btn-monolith', 'btn-neutral'],
  ['badge', 'badge-nominal', 'badge-success'],
  ['badge', 'badge-emergency', 'badge-error'],
  ['badge', 'badge-monolith', 'badge-neutral'],
];
const VARIANTS = [['badge', 'badge-plate'], ['progress', 'progress-grey'], ['progress', 'progress-sm'], ['progress', 'progress-lg']];
const COLOURS = ['background-color', 'color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color'];

let failed = 0;
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed++;
};

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2' };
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

/** The demo page: reached from the docs and by address, at both widths. */
async function thePage() {
  const page = await browser.newPage();
  const link = 'a[href="/components/class-names"]';
  let block = '';
  for (const width of [1440, 390]) {
    await page.setViewport({ width, height: 900, hasTouch: width === 390, isMobile: width === 390 });
    for (const [from, within] of [['/components', '[data-docs-landing]'], ['/components/getting-started', 'main']]) {
      await page.goto(base + from, { waitUntil: 'load' });
      const found = await page.waitForSelector(`${within} ${link}`, { visible: true, timeout: 5000 }).catch(() => null);
      expect(Boolean(found), `${from} at ${width}: a visible link to the page`);
      if (!found) continue;
      await found.click();
      expect(Boolean(await page.waitForSelector('[data-class-names]', { timeout: 5000 }).catch(() => null)), `${from} at ${width}: the link opens it`);
    }
    await page.goto(`${base}/components/class-names`, { waitUntil: 'load' });
    if (!(await page.waitForSelector('[data-class-names]', { timeout: 5000 }).catch(() => null))) {
      expect(false, `opened directly at ${width}: the page renders`);
      continue;
    }
    const seen = await page.evaluate(() => ({
      over: document.documentElement.scrollWidth - window.innerWidth,
      intro: document.querySelector('[data-class-names] header').textContent,
      groups: [...document.querySelectorAll('[data-class-group]')].map((g) => g.dataset.classGroup),
      names: [...document.querySelectorAll('[data-class]')].map((e) => e.dataset.class),
      block: document.querySelector('[data-port-css] pre code')?.textContent ?? '',
      monolith: document.querySelector('[data-class="btn-monolith"]')?.textContent ?? '',
    }));
    block = seen.block;
    expect(seen.over <= 0, `opened directly at ${width}: no horizontal overflow (${seen.over}px)`);
    expect(seen.intro.includes('[data-theme^="eva-"]') && seen.intro.includes('light') && seen.intro.includes('dark'), `${width}: opens with the scoping note`);
    expect(seen.groups.join() === 'aliases,variants,parts', `${width}: three groups (${seen.groups})`);
    const listed = [...ALIASES.map((a) => a[1]), ...VARIANTS.map((v) => v[1]), 'eva-hazard', 'eva-jp', 'eva-seg', 'eva-row', 'eva-card-episode', 'eva-toast'];
    const wrong = listed.filter((name) => seen.names.filter((n) => n === name).length !== 1);
    expect(wrong.length === 0, `${width}: each class listed once (${wrong})`);
    expect(seen.monolith.includes('btn-monolith') && !seen.monolith.includes('near-black'), `${width}: btn-monolith is not said to differ from btn-neutral in the Eva themes`);
    await page.screenshot({ path: join(out, `page-${width}.png`), fullPage: true });
  }
  const md = await fetch(`${base}/docs/class-names.md`);
  const text = md.ok ? await md.text() : '';
  expect(text.startsWith('# Eva class names') && Boolean(block) && text.includes(block.trimEnd()), 'the markdown is served and holds the same block');
  const llms = await (await fetch(`${base}/llms.txt`)).text();
  expect(llms.includes('(docs/class-names.md)'), 'llms.txt links the markdown');
  await page.close();
  return block;
}

/** A reader's stylesheet, compiled as Tailwind compiles it for them. */
async function compile(imports, block, extra = []) {
  const root = resolve('demo-app');
  const vite = createRequire(realpathSync(join(root, 'node_modules/@tailwindcss/vite/package.json')));
  const { compile } = await import(vite.resolve('@tailwindcss/node'));
  const built = await compile(`@import "tailwindcss" source(none);\n@plugin "daisyui";\n${imports}\n${block}`, { base: root, onDependency() {} });
  const classes = ['btn', 'badge', 'progress', 'btn-outline', 'btn-soft', 'btn-disabled', 'badge-outline', 'badge-soft'];
  return built.build([...classes, ...ALIASES.flatMap((a) => [a[1], a[2]]), ...VARIANTS.map((v) => v[1]), ...extra]);
}

const COMBOS = { btn: ['', 'btn-outline', 'btn-soft', 'btn-disabled'], badge: ['', 'badge-outline', 'badge-soft'] };
const element = (id, base, classes) =>
  base === 'progress'
    ? `<progress id="${id}" class="progress ${classes}" value="40" max="100"></progress>`
    : `<${base === 'btn' ? 'button' : 'span'} id="${id}" class="${base} ${classes}">Label</${base === 'btn' ? 'button' : 'span'}>`;

const cases = [];
for (const [base, alias, daisy] of ALIASES)
  for (const combo of COMBOS[base]) for (const name of [alias, daisy]) cases.push([`${name}--${combo}`, base, `${name} ${combo}`]);
for (const base of ['btn', 'badge', 'progress']) cases.push([`${base}--plain`, base, '']);
for (const [base, name] of VARIANTS) cases.push([name, base, name]);
const body = `<main style="width:300px">${cases.map(([id, base, classes]) => `<div>${element(id, base, classes)}</div>`).join('')}</main>`;

async function load(page, css, theme) {
  await page.mouse.move(0, 0);
  await page.setContent(`<!doctype html><html data-theme="${theme}"><head><style>${css}</style><style>*{transition:none!important;animation:none!important}</style></head><body>${body}</body></html>`);
}

/** Every computed value of each case, at rest and, for a button, hovered. */
async function styles(page) {
  const read = (id) =>
    page.evaluate((id) => {
      const el = document.getElementById(id);
      return Object.fromEntries(
        ['', '::before', '::after'].flatMap((pseudo) => {
          const s = getComputedStyle(el, pseudo || null);
          return [...s].map((p) => [`${pseudo}${p}`, s.getPropertyValue(p)]);
        }),
      );
    }, id);
  const found = {};
  for (const [id, base] of cases) {
    found[id] = await read(id);
    if (base !== 'btn') continue;
    await page.hover(`#${CSS_ID(id)}`);
    found[`${id}:hover`] = await read(id);
    await page.mouse.move(0, 0);
  }
  return found;
}
const CSS_ID = (id) => id.replace(/[^\w-]/g, '\\$&');

const differing = (a, b, props = Object.keys(a)) => props.filter((p) => a[p] !== b[p]).map((p) => `${p}: ${a[p]} != ${b[p]}`);

// eva-daisyui's coloured buttons with daisyUI's button styles. Names in one group
// are aliases and must look alike; `floor` is a contrast the group also has to reach.
const STYLED = [
  { names: ['btn-neutral', 'btn-monolith'], floor: 4.5 },
  { names: ['btn-error', 'btn-emergency'], floor: 0 },
  { names: ['btn-primary'], floor: 0 },
];
// looked at and reported, not required: docs/COVERAGE.md records what they lack
const REPORTED = ['btn-success', 'btn-nominal', 'btn-info'];
const STYLES = ['btn-outline', 'btn-soft', 'btn-dash', 'btn-ghost', 'btn-link'];
const SIDES = ['top', 'right', 'bottom', 'left'];
const SAME = [
  'color', 'text-decoration-color', 'background-color', 'background-image',
  'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing',
  ...SIDES.flatMap((side) => ['color', 'style', 'width'].map((k) => `border-${side}-${k}`)),
];

/** The label colour and what is painted behind it, as 8-bit sRGB. A canvas
 * reads any CSS colour and blends the see-through ones; the hover filter
 * brightens both. */
function painted(page, id) {
  return page.evaluate((id, props) => {
    const el = document.getElementById(id);
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const paint = (colour) => {
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const style = getComputedStyle(el);
    const gain = Number(/brightness\(([\d.]+)\)/.exec(style.filter)?.[1] ?? 1);
    const lit = (rgb) => rgb.map((v) => Math.min(255, Math.round(v * gain)));
    const chain = [];
    for (let e = el; e; e = e.parentElement) chain.unshift(getComputedStyle(e).backgroundColor);
    paint('#fff');
    const behind = chain.map(paint).at(-1);
    return {
      behind: lit(behind),
      label: lit(paint(style.color)),
      hovered: el.matches(':hover'),
      opacity: style.opacity,
      same: Object.fromEntries(props.map((p) => [p, style.getPropertyValue(p)])),
    };
  }, id, SAME);
}

const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Each coloured button in each daisyUI style keeps the plain button's label ink
 * and contrast, and aliases share one look. */
async function buttonStyles(page, css, theme) {
  const button = (name, style) => `<button id="${name}--${style || 'plain'}" class="btn ${name} ${style}">${style || name}</button>`;
  const rows = [...STYLED.flatMap((g) => g.names), ...REPORTED].map(
    (name) => `<div style="display:flex;gap:12px;padding:8px">${['', ...STYLES].map((style) => button(name, style)).join('')}</div>`,
  );
  // below the rows, where no button is
  const away = () => page.mouse.move(790, 890);
  await away();
  await page.setContent(`<!doctype html><html data-theme="${theme}"><head><style>${css}</style><style>*{transition:none!important;animation:none!important}</style></head><body>${rows.join('')}</body></html>`);
  await page.screenshot({ path: join(out, `buttons-${theme}.png`) });

  const look = async (id, state) => {
    await away();
    if (state === 'hover') await page.hover(`#${id}`);
    const seen = await painted(page, id);
    return { ...seen, ratio: contrast(seen.label, seen.behind) };
  };
  const says = (seen) => `label rgb(${seen.label}) on rgb(${seen.behind}), ${seen.ratio.toFixed(2)}:1`;

  for (const state of ['rest', 'hover']) {
    for (const { names, floor } of STYLED) {
      const plain = {};
      for (const name of names) plain[name] = await look(`${name}--plain`, state);
      for (const style of STYLES) {
        const got = [];
        for (const name of names) {
          const seen = await look(`${name}--${style}`, state);
          const base = plain[name];
          expect(
            seen.same.color === base.same.color && seen.ratio >= base.ratio && seen.ratio >= floor &&
              seen.opacity === '1' && seen.hovered === (state === 'hover'),
            `${theme}: ${name} ${style} ${state}: ${says(seen)}; plain ${says(base)}`,
          );
          got.push(seen.same);
        }
        if (names.length < 2) continue;
        const bad = differing(got[0], got[1]);
        expect(bad.length === 0, `${theme}: ${style} ${state}: ${names.join(' and ')} look the same ${bad.slice(0, 3).join('; ')}`);
      }
    }
    for (const name of REPORTED) {
      const plain = await look(`${name}--plain`, state);
      for (const style of STYLES) {
        const seen = await look(`${name}--${style}`, state);
        console.log(`note ${theme}: ${name} ${style} ${state}: ${says(seen)}; plain ${says(plain)}`);
      }
    }
  }
}

// A toggled btn-link on a role whose plain label ink differs from its fill: by
// class, pressed inside a join, and as a checked input.
const LINK_ROLES = ['btn-primary', 'btn-error', 'btn-emergency'];
const TOGGLES = {
  'btn-active': (id, cls) => `<button id="${id}" class="btn ${cls} btn-active">Toggled</button>`,
  'aria-pressed in a join': (id, cls) => `<div class="join"><button id="${id}" class="btn join-item ${cls}" aria-pressed="true">Toggled</button></div>`,
  checked: (id, cls) => `<input id="${id}" type="checkbox" class="btn ${cls}" aria-label="Toggled" checked>`,
};
const TOGGLE_IDS = Object.keys(TOGGLES);

const sheet = (theme, css, html) =>
  `<!doctype html><html data-theme="${theme}"><head><style>${css}</style><style>*{transition:none!important;animation:none!important}</style></head><body>${html}</body></html>`;

/** Each toggled link button is lettered like the plain button of its role. */
async function toggledLinks(page, css, theme) {
  const away = () => page.mouse.move(790, 890);
  await away();
  const rows = LINK_ROLES.map(
    (role) => `<div style="display:flex;gap:12px;padding:8px"><button id="${role}--plain" class="btn ${role}">Plain</button>${TOGGLE_IDS.map(
      (how, i) => TOGGLES[how](`${role}--${i}`, `${role} btn-link`),
    ).join('')}</div>`,
  );
  await page.setContent(sheet(theme, css, rows.join('')));
  await page.screenshot({ path: join(out, `toggled-links-${theme}.png`) });
  const look = async (id, state) => {
    await away();
    if (state === 'hover') await page.hover(`#${id}`);
    const seen = await painted(page, id);
    return { ...seen, ratio: contrast(seen.label, seen.behind) };
  };
  for (const state of ['rest', 'hover'])
    for (const role of LINK_ROLES) {
      const plain = await look(`${role}--plain`, state);
      for (const [i, how] of TOGGLE_IDS.entries()) {
        const seen = await look(`${role}--${i}`, state);
        expect(
          seen.same.color === plain.same.color && String(seen.label) !== String(seen.behind) &&
            seen.opacity === '1' && seen.hovered === (state === 'hover'),
          `${theme}: toggled ${role} btn-link (${how}) ${state}: label rgb(${seen.label}) on rgb(${seen.behind}), ${seen.ratio.toFixed(2)}:1; plain label rgb(${plain.label}), ${plain.ratio.toFixed(2)}:1`,
        );
      }
    }
  // standalone Toggle buttons are another matter: measured, not required
  for (const role of LINK_ROLES)
    for (const pressed of [false, true]) {
      await away();
      await page.setContent(sheet(theme, css, `<button id="t" class="btn ${role} btn-link" aria-pressed="${pressed}">Toggle</button>`));
      const seen = await painted(page, 't');
      console.log(`note ${theme}: standalone Toggle ${role} btn-link aria-pressed=${pressed}: label rgb(${seen.label}) on rgb(${seen.behind}), ${contrast(seen.label, seen.behind).toFixed(2)}:1`);
    }
}

/** Every button that must not change, keyed by id. */
function untouched() {
  const roles = ['', 'btn-secondary', 'btn-neutral', 'btn-monolith', 'btn-info', 'btn-success', 'btn-nominal', ...LINK_ROLES];
  const found = [];
  const add = (role, style, state, html) => found.push([`${role || 'btn'}--${style || 'plain'}--${state}`, html]);
  for (const role of roles)
    for (const style of ['', ...STYLES]) {
      const cls = `${role} ${style}`;
      const button = (state, attrs, more = '') =>
        add(role, style, state, `<button id="${role || 'btn'}--${style || 'plain'}--${state}" class="btn ${cls} ${more}" ${attrs}>Label</button>`);
      button('rest', '');
      button('disabled', 'disabled');
      button('btn-disabled', '', 'btn-disabled');
      button('disabled-active', 'disabled', 'btn-active');
      button('toggle-off', 'aria-pressed="false"');
      button('toggle-on', 'aria-pressed="true"');
      button('toggle-active', 'aria-pressed="false"', 'btn-active');
      if (style === 'btn-link' && LINK_ROLES.includes(role)) continue;
      for (const [i, how] of TOGGLE_IDS.entries()) add(role, style, `toggled-${i}`, TOGGLES[how](`${role || 'btn'}--${style || 'plain'}--toggled-${i}`, cls));
    }
  return found;
}

/** Computed styles of the buttons above are the same under both stylesheets. */
async function unchanged(page, css, before, theme) {
  const list = untouched();
  const read = async (sheetCss) => {
    await page.mouse.move(790, 890);
    await page.setContent(sheet(theme, sheetCss, `<main style="display:flex;flex-wrap:wrap;gap:8px;width:760px">${list.map(([, html]) => html).join('')}</main>`));
    const all = () =>
      page.evaluate((ids) => ids.map((id) => {
        const el = document.getElementById(id);
        return ['', '::before', '::after'].flatMap((pseudo) => {
          const s = getComputedStyle(el, pseudo || null);
          return [...s].map((p) => `${pseudo}${p}: ${s.getPropertyValue(p)}`);
        });
      }), list.map(([id]) => id));
    const rest = await all();
    const hover = [];
    for (const [id] of list) {
      await page.hover(`#${CSS_ID(id)}`);
      hover.push(
        await page.evaluate((id) => {
          const el = document.getElementById(id);
          return ['', '::before', '::after'].flatMap((pseudo) => {
            const s = getComputedStyle(el, pseudo || null);
            return [...s].map((p) => `${pseudo}${p}: ${s.getPropertyValue(p)}`);
          });
        }, id),
      );
    }
    return [...rest, ...hover];
  };
  const [now, then] = [await read(css), await read(before)];
  const bad = now.flatMap((props, i) => {
    const other = new Set(then[i]);
    const first = props.find((p) => !other.has(p));
    return first || props.length !== then[i].length ? [`${list[i % list.length][0]}${i < list.length ? '' : ':hover'} ${first}`] : [];
  });
  expect(list.length > 500 && bad.length === 0, `${theme}: ${list.length} other buttons compute at rest and hover as at ${values.against} (${bad.length}: ${bad.slice(0, 3).join('; ')})`);
}

/** eva-daisyui's CSS as committed at a ref, to compile in place of the checkout's. */
function cssAt(ref) {
  const src = 'packages/eva-daisyui/src';
  const dir = mkdtempSync(join(tmpdir(), 'eva-css-'));
  for (const file of execFileSync('git', ['ls-tree', '-r', '--name-only', ref, '--', src], { encoding: 'utf8' }).trim().split('\n')) {
    const to = join(dir, relative(src, file));
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, execFileSync('git', ['show', `${ref}:${file}`]));
  }
  // for the @fontsource imports
  symlinkSync(resolve('packages/eva-daisyui/node_modules'), join(dir, 'node_modules'));
  return join(dir, 'index.css');
}

try {
  const block = await thePage();
  const page = await browser.newPage();
  await page.setViewport({ width: 800, height: 900 });

  const standard = await compile('', block);
  for (const theme of ['light', 'dark']) {
    await load(page, standard, theme);
    const s = await styles(page);
    for (const [base, alias, daisy] of ALIASES) {
      const bad = [];
      for (const combo of COMBOS[base])
        for (const state of base === 'btn' ? ['', ':hover'] : [''])
          bad.push(...differing(s[`${alias}--${combo}${state}`], s[`${daisy}--${combo}${state}`], COLOURS).map((d) => `${combo}${state} ${d}`));
      expect(bad.length === 0, `${theme}: ${alias} has the colours of ${daisy} ${bad.slice(0, 2).join('; ')}`);
      expect(s[`${alias}--`]['background-color'] !== s[`${base}--plain`]['background-color'], `${theme}: ${alias} is not the plain ${base}`);
    }
    expect(s['badge-plate']['background-color'] !== s['badge--plain']['background-color'], `${theme}: badge-plate is filled, unlike badge`);
    expect(s['progress-grey'].color !== s['progress--plain'].color, `${theme}: progress-grey has its own colour`);
    const [sm, plain, lg] = ['progress-sm', 'progress--plain', 'progress-lg'].map((id) => parseFloat(s[id].height));
    expect(sm < plain && plain < lg, `${theme}: progress heights ${sm} < ${plain} < ${lg}`);
    await load(page, standard, theme);
    await page.screenshot({ path: join(out, `block-${theme}.png`), fullPage: true });
  }

  const eva = await compile('@import "eva-daisyui";', '');
  const both = await compile('@import "eva-daisyui";', block);
  const coloured = [...STYLED.flatMap((g) => g.names), ...REPORTED];
  const candidates = ['btn', 'btn-secondary', ...coloured, ...STYLES, 'btn-active', 'btn-disabled', 'join', 'join-item'];
  const styled = await compile('@import "eva-daisyui";', '', candidates);
  for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
    await load(page, eva, theme);
    const without = await styles(page);
    await load(page, both, theme);
    const withBlock = await styles(page);
    const bad = Object.keys(without).flatMap((id) => differing(without[id], withBlock[id]).map((d) => `${id} ${d}`));
    expect(Object.keys(without).length > 50 && bad.length === 0, `${theme}: the block changes no computed style of ${Object.keys(without).length} states (${bad.length}: ${bad.slice(0, 3).join('; ')})`);
    // the differences the page states between an Eva name and its daisyUI class
    const seen = ALIASES.flatMap(([base, alias, daisy]) =>
      COMBOS[base].filter((combo) => differing(without[`${alias}--${combo}`], without[`${daisy}--${combo}`], COLOURS).length).map((combo) => `${alias} ${combo || 'plain'}`),
    );
    console.log(`note ${theme}: alias and daisyUI class differ in: ${seen.join(', ') || 'nothing'}`);
    // and in anything else they compute, custom properties aside
    for (const id of Object.keys(without)) {
      const [name, combo] = id.split('--');
      const pair = ALIASES.find((a) => a[1] === name);
      if (!pair) continue;
      const other = without[`${pair[2]}--${combo}`];
      const props = Object.keys(without[id]).filter((p) => !p.replace(/^::\w+/, '').startsWith('--') && without[id][p] !== other[p]);
      if (props.length) console.log(`note ${theme}: ${name} ${combo || 'plain'} differs in ${props.slice(0, 6).join(', ')}`);
    }
    expect(!seen.some((d) => d.endsWith(' plain')), `${theme}: a plain alias looks like its daisyUI class`);
  }
  const before = values.against && (await compile(`@import "${cssAt(values.against)}";`, '', candidates));
  for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
    await buttonStyles(page, styled, theme);
    await toggledLinks(page, styled, theme);
    if (before) await unchanged(page, styled, before, theme);
  }
} finally {
  await browser.close();
  server.close();
}
process.stdout.write(`${failed ? `class-names: ${failed} failed` : 'class-names: ok'}\n`, () => process.exit(failed ? 1 : 0));
