#!/usr/bin/env node
// Demo against live, in all three themes: how long both dialogs animate, and
// what a button's transition and press do with and without reduced motion.
// Needs network access to www.ff.bio.
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';

const LIVE = 'https://www.ff.bio/ui/evangelion/components';
const THEMES = { 'eva-original': 'original', 'eva-modern': 'modern', 'eva-mono': 'mono' };
const DIALOGS = { dialog: 'OPEN PLUG CONFIG', 'alert-dialog': 'SEVER UMBILICAL CABLE' };
const BUTTONS = [
  ['primary', '.eu-btn[data-variant="primary"]:not(:disabled)', '.btn-primary'],
  ['emergency', '.eu-btn[data-variant="emergency"]:not(:disabled)', '.btn-emergency'],
  ['disabled', '.eu-btn:disabled', '.btn:disabled'],
];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The durations of the animations a dialog runs while `act` opens or closes it. */
async function durations(page, act) {
  await page.evaluate(() => {
    window.seen = new Set();
    const tick = () => {
      for (const animation of document.getAnimations()) {
        const target = animation.effect.target;
        if (target?.closest('dialog, .eu-dialog, .eu-dialog-backdrop')) {
          window.seen.add(animation.effect.getTiming().duration);
        }
      }
      window.frame = requestAnimationFrame(tick);
    };
    tick();
  });
  await act();
  await wait(700);
  return page.evaluate(() => {
    cancelAnimationFrame(window.frame);
    return [...window.seen].sort().join(',') || 'none';
  });
}

async function dialog(page, open) {
  return [
    `open ${await durations(page, open)}`,
    `close ${await durations(page, () => page.keyboard.press('Escape'))}`,
  ].join(', ');
}

// The press is read from the box, so it counts whether it is done with
// `transform` (live) or `scale` (the demo).
const read = (element) => {
  const s = getComputedStyle(element);
  return {
    transition: `${s.transitionProperty} ${s.transitionDuration}`,
    width: element.getBoundingClientRect().width,
  };
};

async function button(page, selector) {
  const element = await page.waitForSelector(selector);
  await element.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const rest = await element.evaluate(read);
  const box = await element.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await wait(300);
  const held = await element.evaluate(read);
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await wait(300);
  return {
    rest: { transition: rest.transition, press: '1.000' },
    held: { transition: held.transition, press: (held.width / rest.width).toFixed(3) },
  };
}

const reduce = (page, on) =>
  page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: on ? 'reduce' : 'no-preference' },
  ]);

const run = deadline('motion', 240);
run.step('start the demo server');
const demo = await startDemo();
let browser;
let failed = false;
const check = (label, live, mine, wanted = live) => {
  const ok = mine === wanted;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}: live=${live} | demo=${mine}`);
};
try {
  run.step('start the browser');
  browser = await puppeteer.launch(
    process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: 'chrome' },
  );
  run.watch(browser);
  const live = await browser.newPage();
  const page = await browser.newPage();
  for (const [theme, query] of Object.entries(THEMES)) {
    for (const [name, trigger] of Object.entries(DIALOGS)) {
      for (const reduced of [false, true]) {
        run.step(`${theme} ${name} reduced=${reduced}`);
        await live.bringToFront();
        await reduce(live, reduced);
        await live.goto(`${LIVE}/${name}?theme=${query}&post=0`, { waitUntil: 'networkidle2' });
        const opener = await live.waitForSelector(`main.eu-main button ::-p-text(${trigger})`);
        const theirs = await dialog(live, () => opener.click());
        await page.bringToFront();
        await reduce(page, reduced);
        await page.goto(`${demo.url}/feedback?theme=${theme}`, { waitUntil: 'load' });
        const mine = await page.waitForSelector(`[data-open="${name}"]`);
        check(`${theme} ${name}${reduced ? ' reduced' : ''} ms`, theirs, await dialog(page, () => mine.click()));
      }
    }
    for (const reduced of [false, true]) {
      run.step(`${theme} button reduced=${reduced}`);
      await live.bringToFront();
      await reduce(live, reduced);
      await live.goto(`${LIVE}/button?theme=${query}&post=0`, { waitUntil: 'networkidle2' });
      const theirs = [];
      for (const [, selector] of BUTTONS) theirs.push(await button(live, `main.eu-main ${selector}`));
      await page.bringToFront();
      await reduce(page, reduced);
      await page.goto(`${demo.url}/actions?theme=${theme}`, { waitUntil: 'load' });
      for (const [index, [name, , selector]] of BUTTONS.entries()) {
        const mine = await button(page, `[data-component="button"] ${selector}`);
        for (const state of ['rest', 'held']) {
          const show = ({ transition, press }) => `transition ${transition}, width x${press}`;
          // Without reduced motion the demo keeps its own colour ease; the
          // press matches live either way.
          const wanted = reduced
            ? theirs[index][state]
            : {
                transition:
                  'scale, filter, background-color, color, border-color 0.1s, 0.12s, 0.12s, 0.12s, 0.12s',
                press: theirs[index][state].press,
              };
          check(
            `${theme} button ${name} ${state}${reduced ? ' reduced' : ''}`,
            show(theirs[index][state]),
            show(mine[state]),
            show(wanted),
          );
        }
      }
    }
  }
} finally {
  run.step('close the browser and demo server');
  await browser?.close();
  demo.stop();
  run.done();
}
process.stdout.write(`${failed ? 'motion: failed' : 'motion: ok'}\n`, () => process.exit(failed ? 1 : 0));
