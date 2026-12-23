#!/usr/bin/env node
// Tabs to every theme button, in all three themes at 1440px and at 390px with
// touch, and fails when any ancestor or the viewport cuts off part of its focus
// ring, or when /actions or /instruments scrolls sideways. Writes sheet-*.png,
// a contact sheet of the focused buttons to look at. Exits 1 on any failure.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';

const { values } = parseArgs({
  options: { out: { type: 'string', default: 'screenshots' }, deadline: { type: 'string', default: '200' } },
});
const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const VIEWPORTS = [
  { width: 1440, height: 900, deviceScaleFactor: 2 },
  { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];
const out = path.resolve(values.out, 'theme-switcher');
const failures = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${message}`);
};

/** The focused element's outline box, and whatever cuts it off. */
const ring = () => {
  const el = document.activeElement;
  const style = getComputedStyle(el);
  const width = parseFloat(style.outlineWidth);
  const reach = width + parseFloat(style.outlineOffset);
  const box = el.getBoundingClientRect();
  const edges = { left: box.left - reach, top: box.top - reach, right: box.right + reach, bottom: box.bottom + reach };
  const cut = [];
  const against = (name, clip, x, y) => {
    for (const [side, sign, clips] of [['left', 1, x], ['right', -1, x], ['top', 1, y], ['bottom', -1, y]]) {
      const lost = (clip[side] - edges[side]) * sign;
      if (clips && lost > 0.5) cut.push(`${side} by ${lost.toFixed(1)}px (${name})`);
    }
  };
  for (let node = el.parentElement; node && node !== document.documentElement; node = node.parentElement) {
    const s = getComputedStyle(node);
    const paint = /paint|strict|content/.test(s.contain) || s.clipPath !== 'none';
    const r = node.getBoundingClientRect();
    const padding = {
      left: r.left + node.clientLeft,
      top: r.top + node.clientTop,
      right: r.left + node.clientLeft + node.clientWidth,
      bottom: r.top + node.clientTop + node.clientHeight,
    };
    against(`${node.tagName.toLowerCase()}.${node.classList[0] ?? ''}`, padding,
      paint || s.overflowX !== 'visible', paint || s.overflowY !== 'visible');
  }
  against('viewport', { left: 0, top: 0, right: innerWidth, bottom: innerHeight }, true, true);
  return {
    text: el.textContent.trim(),
    visible: el.matches(':focus-visible') && style.outlineStyle !== 'none' && width > 0,
    reach,
    cut,
    clip: { x: Math.max(0, edges.left - 6), y: Math.max(0, edges.top - 6), width: box.width + 2 * reach + 12, height: box.height + 2 * reach + 12 },
  };
};

const watchdog = deadline('theme-switcher', Number(values.deadline));
let demo;
let browser;
try {
  await mkdir(out, { recursive: true });
  watchdog.step('start the demo server');
  demo = await startDemo();
  watchdog.step('start the browser');
  browser = await puppeteer.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  );
  watchdog.watch(browser);
  const page = await browser.newPage();
  const open = async (route, theme) => {
    await page.goto(`${demo.url}${route}?theme=${theme}`, { waitUntil: 'load' });
    await page.waitForSelector(`html[data-theme="${theme}"] nav[aria-label="Component groups"]`, { timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);
  };

  for (const viewport of VIEWPORTS) {
    await page.setViewport(viewport);
    const shots = [];
    for (const theme of THEMES) {
      watchdog.step(`${theme} ${viewport.width}`);
      await open('/actions', theme);
      // forward from the top of the page, then back again, so the switcher is
      // also checked at whatever scroll position the last button left it
      const moves = [[0, false], [1, false], [2, false], [1, true], [0, true]];
      for (const [index, back] of moves) {
        if (back) await page.keyboard.down('Shift');
        await page.keyboard.press('Tab');
        if (back) await page.keyboard.up('Shift');
        await new Promise((resolve) => setTimeout(resolve, 250));
        const state = await page.evaluate(ring);
        const at = `${theme} ${viewport.width} ${back ? 'shift-tab' : 'tab'} ${THEMES[index]}`;
        check(state.text === THEMES[index], `${at}: focus is on "${state.text}"`);
        check(state.visible, `${at}: ring drawn, reaching ${state.reach}px`);
        check(state.cut.length === 0, `${at}: ring whole${state.cut.length ? `, cut off ${state.cut.join(', ')}` : ''}`);
        if (!back) {
          shots.push({ label: at, width: state.clip.width, data: await page.screenshot({ clip: state.clip, encoding: 'base64' }) });
        }
      }
      for (const route of ['/actions', '/instruments']) {
        await open(route, theme);
        const wide = await page.evaluate(() => document.documentElement.scrollWidth);
        check(wide <= viewport.width, `${theme} ${viewport.width} ${route}: page is ${wide}px wide`);
      }
    }
    const sheet = await browser.newPage();
    await sheet.setViewport({ width: 900, height: 200 });
    await sheet.setContent(
      `<body style="margin:0;padding:8px;background:#777;display:grid;grid-template-columns:repeat(3,max-content);gap:8px;font:11px sans-serif">${shots
        .map((s) => `<figure style="margin:0">${s.label}<br><img width="${Math.round(s.width * 1.5)}" src="data:image/png;base64,${s.data}"></figure>`)
        .join('')}</body>`,
    );
    await writeFile(path.join(out, `sheet-${viewport.width}.png`), await sheet.screenshot({ fullPage: true }));
    await sheet.close();
  }
} finally {
  watchdog.step('clean up');
  await browser?.close();
  demo?.stop();
  watchdog.done();
}
process.stdout.write(`${failures.length ? `theme-switcher: ${failures.length} failure(s)` : 'theme-switcher: ok'}\n`, () => process.exit(failures.length ? 1 : 0));
