#!/usr/bin/env node
// Compares the open Emergency takeover, demo beside the live Eva page, in all
// three themes at 1440px and at 390px with touch: every part's computed style,
// the tile layout, reduced motion, and dismissal by keyboard and pointer.
// Exits 1 on any difference. See the verify-eva-ui compare-with-live page.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';

const { values } = parseArgs({
  options: { out: { type: 'string', default: 'screenshots' }, deadline: { type: 'string', default: '280' } },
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
    await page.goto(`${demoUrl}/instruments?theme=${theme}`, { waitUntil: 'load' });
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
  await element.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  if (touch) await element.tap();
  else await element.click();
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
          const element = document.querySelector(selector);
          if (!element) return [`${selector}${pseudo ?? ''}`, { missing: 'true' }];
          const style = getComputedStyle(element, pseudo);
          return [`${selector}${pseudo ?? ''}`, Object.fromEntries(props.map((p) => [p, style[p]]))];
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

function compare(heading, live, demo) {
  const differences = [];
  for (const key of Object.keys(live)) {
    if (live[key] !== demo[key]) differences.push(`! ${key}: live=${live[key]} | demo=${demo[key]}`);
  }
  check(!differences.length, `${heading}: ${differences.length} differences`);
  lines.push(...differences);
}

const run = deadline('emergency', Number(values.deadline));
run.step('start the demo server');
const demo = await startDemo();
let browser;
try {
  run.step('start the browser');
  browser = await puppeteer.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  );
  run.watch(browser);
  await mkdir(out, { recursive: true });
  const pages = { demo: await browser.newPage(), live: await browser.newPage() };
  for (const [theme] of Object.entries(THEMES)) {
    for (const viewport of VIEWPORTS) {
      const touch = !!viewport.hasTouch;
      const at = `${theme} ${viewport.width}`;
      const seen = {};
      for (const [side, page] of Object.entries(pages)) {
        run.step(`${side} ${at}`);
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
              await page.screenshot({ path: path.join(out, `${theme}-${viewport.width}-${side}-${phase}.png`) });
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
    }
  }
} catch (error) {
  failures.push(error.message);
  lines.push(`FAIL ${error.stack}`);
} finally {
  run.step('clean up');
  await writeFile(path.join(out, 'styles.txt'), lines.join('\n') + '\n').catch(() => {});
  await browser?.close();
  await demo.stop();
  run.done?.();
}
console.log(lines.filter((l) => !l.startsWith('ok')).slice(0, 80).join('\n'));
console.log(failures.length ? `emergency: ${failures.length} failures (${path.join(out, 'styles.txt')})` : 'emergency: ok');
process.exit(failures.length ? 1 : 0);
