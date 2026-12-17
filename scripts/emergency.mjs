#!/usr/bin/env node
// Compares the open Emergency takeover, demo beside the live Eva page, in all
// three themes at 1440px and at 390px with touch: every part's computed style,
// the tile layout, reduced motion, and dismissal by keyboard and pointer.
// The live side is read from baselines/emergency/, which --refresh fetches
// again. Exits 1 on any difference not expected below. See the verify-eva-ui compare-with-live page.
import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { fileURLToPath } from 'node:url';
import { readJson, writeJson } from './baseline.mjs';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';

const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'screenshots' },
    refresh: { type: 'boolean', default: false },
    deadline: { type: 'string', default: '280' },
  },
});
const LIVE = 'https://www.ff.bio/ui/evangelion/components/emergency';
const THEMES = { 'eva-original': 'original', 'eva-modern': 'modern', 'eva-mono': 'mono' };
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844, isMobile: true, hasTouch: true },
];
const TRIGGERS = ['RAISE EMERGENCY', 'RAISE WITH MESSAGE', 'RAISE EVACUATION'];
const PARTS = [
  ['.eu-emg'], ['.eu-emg', '::backdrop'], ['.eu-emg-wall'], ['.eu-emg-wall', '::before'],
  ['.eu-emg-tile'], ['.eu-hex'], ['.eu-hex-plate'], ['.eu-hex-mark'], ['.eu-hex-word'],
  ['.eu-hex[data-lit] .eu-hex-plate'], ['.eu-hex[data-lit] .eu-hex-mark'], ['.eu-hex[data-lit] .eu-hex-word'],
  ['.eu-hex-grain'], ['.eu-emg-crt'], ['.eu-emg-dock'], ['.eu-emg-head'], ['.eu-emg-jp'],
  ['.eu-emg-title'], ['.eu-emg-code'], ['.eu-emg-msg'], ['.eu-emg-ack'],
];
const PROPS = [
  'position', 'top', 'left', 'zIndex', 'width', 'height', 'display', 'flexWrap', 'alignItems', 'flexGrow',
  'flexBasis', 'gap', 'margin', 'padding', 'borderTopWidth', 'borderTopStyle', 'borderTopColor',
  'borderRadius', 'outlineStyle', 'backgroundColor', 'backgroundImage', 'boxShadow', 'color',
  'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'opacity',
  'transform', 'transformOrigin', 'filter', 'mixBlendMode', 'fill', 'fillOpacity', 'stroke',
  'strokeWidth', 'strokeOpacity', 'strokeLinejoin', 'vectorEffect', 'transitionProperty',
  'transitionDuration', 'transitionTimingFunction', 'animationName', 'animationDuration',
  'animationDelay', 'animationTimingFunction', 'animationIterationCount', 'animationDirection',
  'animationFillMode',
];
/** Where the strobe (500ms, starting at 3040ms) is lit, and where it is dark. */
const PHASES = { lit: 8140, dark: 8390 };

const out = path.resolve(values.out, 'emergency');
const failures = [];
const lines = [];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const check = (ok, message) => {
  if (!ok) failures.push(message);
  lines.push(`${ok ? 'ok  ' : 'FAIL'} ${message}`);
};

async function load(page, side, demoUrl, theme) {
  if (side === 'demo') {
    await page.goto(`${demoUrl}/instruments?theme=${theme}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('[data-component="emergency"]', { timeout: 60_000 });
  } else {
    await page.goto(`${LIVE}?theme=${THEMES[theme]}&post=0`, { waitUntil: 'networkidle2', timeout: 60_000 });
    await page.waitForSelector('main.eu-main button');
  }
  await page.evaluate(() => document.fonts.ready);
}

const triggerSelector = (side, label) =>
  `${side === 'demo' ? '[data-component="emergency"]' : 'main.eu-main'} button ::-p-text(${label})`;

async function press(page, element, touch) {
  // Not element.tap(): an overflowing mobile page offsets the visual viewport
  // inside the layout, and Puppeteer's aim is off by that much.
  const { x, y } = await element.evaluate((el) => {
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const box = el.getBoundingClientRect();
    return {
      x: box.x + box.width / 2 - visualViewport.offsetLeft,
      y: box.y + box.height / 2 - visualViewport.offsetTop,
    };
  });
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function open(page, side, label, touch) {
  const trigger = await page.waitForSelector(triggerSelector(side, label), { timeout: 10_000 });
  await press(page, trigger, touch);
  await page.waitForSelector('.eu-emg-wall[data-settled]', { timeout: 10_000 });
  // the dock's entrance ends after the wall settles
  await wait(400);
}

const closed = async (page) => {
  await wait(500);
  return page.evaluate(() => ({
    open: !!document.querySelector('.eu-emg'),
    overflow: document.documentElement.style.overflow,
    focus: document.activeElement?.textContent.trim(),
  }));
};

/** Every part's computed style with every animation held at one instant. */
const read = (page, at) =>
  page.evaluate(
    (parts, props, at) => {
      for (const animation of document.getAnimations()) {
        if (animation instanceof CSSTransition) continue;
        animation.pause();
        animation.currentTime = at;
      }
      return Object.fromEntries(
        parts.map(([selector, pseudo]) => {
          const scoped = selector === '.eu-emg' ? selector : `.eu-emg ${selector}`;
          const element = document.querySelector(scoped);
          if (!element) return [`${selector}${pseudo ?? ''}`, { missing: 'true' }];
          const style = getComputedStyle(element, pseudo);
          return [`${selector}${pseudo ?? ''}`, // first family only: next/font and --eva-wide differ in their fallbacks
            Object.fromEntries(
              props.map((p) => [p, p === 'fontFamily' ? style[p].split(',')[0] : style[p]]),
            )];
        }),
      );
    },
    PARTS,
    PROPS,
    at,
  );

const layout = (page) =>
  page.evaluate(() => ({
    pulse: document.querySelector('.eu-emg-wall').dataset.pulse,
    tiles: [...document.querySelectorAll('.eu-emg-tile')]
      .map((tile) => {
        const n = (v) => Math.round(parseFloat(v) * 10) / 10;
        const s = tile.style;
        return [n(s.left), n(s.top), s.getPropertyValue('--emg-d'), s.getPropertyValue('--emg-hi'),
          tile.firstElementChild.hasAttribute('data-lit'), tile.textContent.trim()].join(' ');
      })
      .join('; '),
    dock: document.querySelector('.eu-emg-dock').innerText,
    role: document.querySelector('.eu-emg').getAttribute('role'),
    focus: document.activeElement?.textContent.trim(),
    overflow: document.documentElement.style.overflow,
  }));

/** The same face under the demo's bundled name, and each side's own element ids. */
const normalise = (value) =>
  value
    ?.replace(/^"?Geist( Sans| Mono)?"?$/, 'Geist')
    .replace(/^"?(Shippori Mincho B1|mincho)"?$/, 'Shippori Mincho B1')
    .replace(/url\("#.*-grain"\)/, 'url(grain)');

/**
 * Differences that are not the takeover's. ACKNOWLEDGE is the gallery's button,
 * which daisyUI gives a transparent noise and shadow and its own transitions.
 * In Modern and Mono the bundled Geist is a few px wider than the live one, which
 * moves the dock's text boxes.
 */
function expected(heading, key, live, demo) {
  if (heading.endsWith('.eu-emg-ack')) {
    if (key === 'backgroundImage' || key === 'boxShadow') return true;
    // under reduced motion neither may have a transition
    if (key === 'transitionTimingFunction') return true;
    if (key.startsWith('transition') && !heading.includes('reduced-motion')) return true;
  }
  if (!/eva-(modern|mono) .*\.eu-emg-(head|title|code|msg|ack)$/.test(heading)) return false;
  if (!['width', 'margin', 'transformOrigin'].includes(key)) return false;
  const numbers = (v) => v.match(/-?[\d.]+/g).map(Number);
  return numbers(live).every((n, i) => Math.abs(n - numbers(demo)[i]) <= 8);
}

function compare(heading, live, demo) {
  const differences = [];
  for (const key of Object.keys(live)) {
    const [a, b] = [live[key], demo[key]].map(normalise);
    if (a !== b && !expected(heading, key, a, b)) {
      differences.push(`! ${key}: live=${live[key]} | demo=${demo[key]}`);
    }
  }
  check(!differences.length, `${heading}: ${differences.length} differences`);
  lines.push(...differences);
}

const baseline = fileURLToPath(new URL('../baselines/emergency', import.meta.url));
const liveFile = path.join(baseline, 'takeover.json');
const saved = values.refresh ? {} : await readJson(liveFile);
if (!saved) {
  console.error('emergency: there are no saved live values: run again with --refresh (needs www.ff.bio)');
  process.exit(1);
}
const run = deadline('emergency', Number(values.deadline));
run.step('start the demo server');
const demo = await startDemo();
await mkdir(out, { recursive: true });
if (values.refresh) await mkdir(baseline, { recursive: true });

/** One theme at one width, in a browser of its own so the six run at once. */
async function pass(theme, viewport) {
  const browser = await puppeteer.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  );
  try {
    const pages = { demo: await browser.newPage() };
    if (values.refresh) pages.live = await browser.newPage();
      const touch = !!viewport.hasTouch;
      const at = `${theme} ${viewport.width}`;
      const seen = {};
      for (const [side, page] of Object.entries(pages)) {
        console.log(`step: ${side} ${at}`);
        await page.bringToFront();
        await page.setViewport(viewport);
        const result = (seen[side] = {});
        for (const label of TRIGGERS) {
          await load(page, side, demo.url, theme);
          await open(page, side, label, touch);
          result[label] = { layout: await layout(page) };
          for (const [phase, time] of Object.entries(PHASES)) {
            result[label][phase] = await read(page, time);
            if (label === 'RAISE WITH MESSAGE') {
              const name = `${theme}-${viewport.width}-${side}-${phase}`;
              await page.screenshot(
                side === 'live'
                  ? { path: path.join(baseline, `${name}.webp`), quality: 60 }
                  : { path: path.join(out, `${name}.png`) },
              );
            }
          }
          await page.keyboard.press('Tab');
          result[label].tab = await page.evaluate(() => document.activeElement?.textContent.trim());
          await page.keyboard.press('Escape');
          result[label].escape = await closed(page);
          await open(page, side, label, touch);
          await press(page, await page.$('.eu-emg-ack'), touch);
          result[label].acknowledge = await closed(page);
        }
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        await load(page, side, demo.url, theme);
        await open(page, side, 'RAISE WITH MESSAGE', touch);
        result.reduced = await read(page, PHASES.dark);
        await page.emulateMediaFeatures([]);
      }
      if (values.refresh) saved[at] = seen.live;
      else seen.live = saved[at];
      for (const label of TRIGGERS) {
        const [live, ours] = [seen.live[label], seen.demo[label]];
        compare(`${at} ${label} layout`, live.layout, ours.layout);
        for (const phase of Object.keys(PHASES)) {
          for (const part of Object.keys(live[phase])) {
            compare(`${at} ${label} ${phase} ${part}`, live[phase][part], ours[phase][part]);
          }
        }
        check(ours.tab === 'ACKNOWLEDGE', `${at} ${label} Tab keeps focus on ACKNOWLEDGE (${ours.tab})`);
        for (const how of ['escape', 'acknowledge']) {
          const s = ours[how];
          check(
            !s.open && s.overflow === '' && s.focus === label,
            `${at} ${label} ${how} closes, unlocks scroll, returns focus (${JSON.stringify(s)})`,
          );
        }
      }
      for (const part of Object.keys(seen.live.reduced)) {
        compare(`${at} reduced-motion ${part}`, seen.live.reduced[part], seen.demo.reduced[part]);
      }
  } finally {
    await browser.close();
  }
}

try {
  run.step('compare every theme and width');
  await Promise.all(
    Object.keys(THEMES).flatMap((theme) =>
      VIEWPORTS.map((viewport) => pass(theme, viewport)),
    ),
  );
  if (values.refresh) await writeJson(liveFile, saved);
  for (const file of await readdir(baseline)) {
    if (/-(lit|dark)\.webp$/.test(file)) await copyFile(path.join(baseline, file), path.join(out, file));
  }
} catch (error) {
  failures.push(error.message);
  lines.push(`FAIL ${error.stack}`);
} finally {
  run.step('clean up');
  await writeFile(path.join(out, 'styles.txt'), lines.join('\n') + '\n').catch(() => {});
  await demo.stop();
  run.done?.();
}
console.log(lines.filter((l) => !l.startsWith('ok')).slice(0, 80).join('\n'));
console.log(failures.length ? `emergency: ${failures.length} failures (${path.join(out, 'styles.txt')})` : 'emergency: ok');
process.exit(failures.length ? 1 : 0);
