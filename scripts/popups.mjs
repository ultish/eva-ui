#!/usr/bin/env node
// Opens the demo's popups with a real mouse (modal, dropdown, hover tooltip,
// select list) in all three themes, checks each one is visible and readable,
// and screenshots it. Then opens the modal and the select from the keyboard. CSS :hover and the select picker only react to real
// input, so the Ember tests cannot cover them. `--no-shots` skips every screenshot, including the full-page gallery pass.
//   node scripts/popups.mjs [--out <dir>] [--no-shots] [--deadline <seconds>] [--serial]
// The themes run at once, one Chrome each; --serial runs them one at a time.
// A step whose page the dev server reloads is run again (reload-guard.mjs).
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';
import { reloadGuard } from './reload-guard.mjs';
import { eachTheme } from './themes.mjs';
import { POPUP_COMPONENT, POPUP_STEPS } from './scope-map.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['eva-original', 'eva-modern', 'eva-mono'];
const PAGES = [
  'actions',
  'forms',
  'feedback',
  'data',
  'navigation',
  'instruments',
];
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: {
      type: 'string',
      default:
        process.env.YAGURA_EVIDENCE ?? path.join(ROOT, 'screenshots/popups'),
    },
    // seconds for the whole run; a full run takes about two minutes
    deadline: { type: 'string', default: '240' },
    'no-shots': { type: 'boolean', default: false },
    serial: { type: 'boolean', default: false },
  },
});
// node scripts/popups.mjs [step | component ...]: run only those steps. No name: every step.
const stepOf = (name) => (POPUP_STEPS.includes(name) ? name : POPUP_COMPONENT[name]);
const badNames = positionals.filter((name) => !stepOf(name));
if (!(Number(values.deadline) > 0) || badNames.length) {
  console.error(
    `usage: node scripts/popups.mjs [step | component ...] [--out <dir>] [--no-shots] [--deadline <seconds>] [--serial]\n` +
      `${badNames.length ? `no popup step for: ${badNames.join(', ')}\n` : ''}` +
      `steps: ${POPUP_STEPS.join(', ')}\ncomponents: ${Object.keys(POPUP_COMPONENT).join(', ')}`,
  );
  process.exit(2);
}
const steps = new Set(positionals.length ? positionals.map(stepOf) : POPUP_STEPS);
const want = (step) => steps.has(step);

// Eva's values, read from reference/evangelion-react/styles: the list frame, the
// highlighted item's text, and the muted mono dialog description.
const EVA = {
  'eva-original': {
    frame: '2px rgb(240, 135, 36)',
    highlight: 'rgb(6, 4, 5)',
    description: '"Share Tech Mono" rgba(244, 232, 220, 0.62)',
  },
  'eva-modern': {
    frame: '1px rgba(255, 255, 255, 0.1)',
    highlight: 'rgb(213, 180, 101)',
    description: '"Geist Mono" rgb(159, 159, 169)',
  },
  'eva-mono': {
    frame: '1px rgba(255, 255, 255, 0.1)',
    highlight: 'rgb(233, 233, 233)',
    description: '"Geist Mono" rgb(161, 161, 161)',
  },
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits until no transition or animation of the element is still running, 10s at most. */
const settled = (page, selector) =>
  page.$eval(selector, (el) => {
    const finished = async () => {
      let running;
      while ((running = el.getAnimations().filter((a) => a.playState !== 'finished')).length) {
        // a cancelled transition rejects, and may have been replaced
        await Promise.allSettled(running.map((a) => a.finished));
      }
    };
    return Promise.race([finished(), new Promise((resolve) => setTimeout(resolve, 10_000))]);
  });

/** The Phase 2 widgets, keyboard only, then a screenshot of each. */
async function widgets(page, theme, open, shot, equal) {
  const press = async (key) => {
    await page.keyboard.press(key);
    await sleep(350);
  };
  const reach = async (name, selector) =>
    equal(`${theme} ${name} reachable`, await tabTo(page, selector), true);
  const text = (selector) =>
    page.$$eval(selector, (all) =>
      all.map((el) => el.textContent.trim()).join(' | '),
    );
  const focus = () =>
    page.evaluate(() => document.activeElement.textContent.trim());
  const count = (selector) => page.$$eval(selector, (all) => all.length);

  // a step that is run again must not inherit the motion it was cut short in
  await page.emulateMediaFeatures([]);
  await open('navigation', theme);
  const trigger = '[data-open="popover"]';
  await reach('popover', trigger);
  await press('Enter');
  equal(`${theme} popover opens`, await count('.eva-popover[role="dialog"]'), 1);
  equal(
    `${theme} popover takes focus`,
    await page.evaluate(() => !!document.activeElement.closest('.eva-popover')),
    true,
  );
  await shot(`${theme}-popover`);
  await press('Escape');
  equal(`${theme} popover closes`, await count('.eva-popover'), 0);
  equal(
    `${theme} popover returns focus`,
    await page.evaluate((s) => document.activeElement.matches(s), trigger),
    true,
  );

  await open('feedback', theme);
  await reach('alert dialog', '[data-open="alert-dialog"]');
  await press('Enter');
  equal(`${theme} alert dialog focus`, await focus(), 'Abort');
  await shot(`${theme}-alert-dialog`);
  await press('Escape');
  equal(`${theme} alert dialog closes`, await count('dialog[open]'), 0);

  await reach('toast', '[data-toast="emergency"]');
  await press('Enter');
  equal(
    `${theme} toast added`,
    await count('.eva-toast[data-variant="emergency"]'),
    1,
  );
  await shot(`${theme}-toast`);
  const toasts = await count('.eva-toast');
  await reach('toast dismiss', '.eva-toast-x');
  await press('Enter');
  equal(`${theme} toast dismissed`, await count('.eva-toast'), toasts - 1);

  await open('actions', theme);
  const segment = '[data-component="segmented-control"] [aria-checked="true"]';
  await reach('segmented control', segment);
  const before = await text(segment);
  await press('ArrowRight');
  equal(`${theme} segmented arrow selects`, (await text(segment)) !== before, true);
  equal(`${theme} segmented focus follows`, await focus(), await text(segment));
  await shot(`${theme}-segmented`);

  // held down with a real mouse: 0.97. Under reduced motion segments and toggles
  // stay still, and buttons keep the press, as live's .eu-btn does
  for (const [name, item, reducedScale] of [
    ['segment', '.eva-seg-item', 'none'],
    ['toggle', '[data-component="toggle-group"] button', 'none'],
    ['button', '[data-component="button"] .btn-primary', '0.97'],
    ['join item', '[data-component="join"] .join-item', '0.97'],
  ]) {
    for (const [motion, expected] of [['no-preference', '0.97'], ['reduce', reducedScale]]) {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion }]);
      await (await page.$(item)).hover();
      await page.mouse.down();
      await settled(page, item);
      equal(
        `${theme} ${name} pressed, motion ${motion}`,
        await page.$eval(item, (el) => getComputedStyle(el).scale),
        expected,
      );
      await page.mouse.up();
    }
  }
  await page.emulateMediaFeatures([]);

  const toggle = '[data-component="toggle-group"] button';
  await reach('toggle group', toggle);
  await press('ArrowRight');
  const pressed = () =>
    page.evaluate(() => document.activeElement.getAttribute('aria-pressed'));
  const was = await pressed();
  await press('Space');
  equal(`${theme} toggle Space flips`, await pressed(), String(was !== 'true'));
  await shot(`${theme}-toggle-group`);

  await open('forms', theme);
  await reach('clear button', '.eva-input-clear');
  await press('Enter');
  equal(
    `${theme} clear empties and refocuses`,
    await page.evaluate(
      () => document.activeElement.matches('.eva-input-group input') && document.activeElement.value === '',
    ),
    true,
  );
  await shot(`${theme}-input-group`);

  // Eva's chip has a bare ×: choices-ember's divider and fill must stay unseen
  equal(
    `${theme} chip remove button at rest`,
    await page.$eval('[data-test-choices="multiple"] .choices__button', (el) => {
      const style = getComputedStyle(el);
      return `border ${style.borderLeftColor}, fill ${style.backgroundColor}`;
    }),
    'border rgba(0, 0, 0, 0), fill rgba(0, 0, 0, 0)',
  );

  // Topo Map fullscreen, keyboard only: the first map's button opens a modal
  // dialog, Tab stays inside it, Escape closes it and focus returns.
  await open('instruments', theme);
  const expand = '[data-component="topo-map"] [aria-label="Open fullscreen"]';
  equal(`${theme} fullscreen reachable`, await tabTo(page, expand, 900), true);
  await press('Enter');
  const inside = () => page.evaluate(() => !!document.activeElement.closest('.eu-tm-fs-dialog:modal'));
  equal(`${theme} fullscreen opens`, await count('.eu-tm-fs-dialog:modal'), 1);
  equal(`${theme} fullscreen takes focus`, await inside(), true);
  for (let i = 0; i < 12; i++) await page.keyboard.press('Tab');
  equal(
    `${theme} fullscreen keeps focus`,
    await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('.eu-tm-fs-dialog')),
    true,
  );
  await shot(`${theme}-topo-fullscreen`);
  await press('Escape');
  equal(`${theme} fullscreen closes`, await count('.eu-tm-fs-dialog'), 0);
  equal(
    `${theme} fullscreen returns focus`,
    await page.evaluate((s) => document.activeElement === document.querySelector(s), expand),
    true,
  );

  // The Topo Map region controls, found by accessible name.
  await open('instruments', theme);
  const where = () => text('[aria-label="Region map"] .eu-tm-telemetry');
  const settles = async (name, read, pattern) => {
    for (let i = 0; i < 40 && !pattern.test(await read()); i++) await sleep(100);
    equal(`${theme} ${name}`, pattern.test(await read()), true);
  };
  equal(`${theme} region select reachable`, await tabTo(page, '::-p-aria([name="REGION"][role="combobox"])', 900), true);
  await press('Space');
  await press('ArrowDown');
  await press('Enter');
  await settles('region chosen by keyboard', where, /35\.25°N 139\.82°E|35\.25°N 139\.83°E/);
  const hotspots = () => count('[aria-label="Region map"] .eu-tm-hotspot');
  for (const name of ['MARKERS', 'SPIKES', 'ZONES', 'THERMAL', 'ISOLINES', 'INDEX GRID']) {
    const box = `::-p-aria([name="${name}"][role="checkbox"])`;
    await reach(`${name} toggle`, box);
    await press('Space');
    equal(`${theme} ${name} toggles off`, await page.$eval(box, (el) => el.checked), false);
    if (name === 'MARKERS') equal(`${theme} markers hidden`, await hotspots(), 0);
  }
  for (const [label, value] of [['LATITUDE', '35.31'], ['LONGITUDE', '139.66']]) {
    await reach(`${label} field`, `::-p-aria([name="${label}"][role="textbox"])`);
    await page.evaluate(() => document.activeElement.select());
    await page.keyboard.type(value);
  }
  await press('Enter');
  await settles('coordinates submitted by keyboard', where, /35\.31°N 139\.66°E/);
  await reach('Recentre button', '::-p-aria([name="RECENTRE"][role="button"])');
  await shot(`${theme}-topo-region`);
}

/**
 * The gallery's Markdown editor is left by Tab and Shift+Tab, from the places
 * where it would keep the key: a list item, a table cell and a code block. The
 * code block and table bring controls of their own, which Tab passes on the way.
 */
async function editor(page, theme, open, equal) {
  const root = '[data-component="markdown-editor"]';
  for (const [name, target, index] of [['list item', '.ProseMirror li p', 1], ['table cell', '.ProseMirror td p', 0], ['code block', '.cm-content', 0]]) {
    for (const [key, outside] of [['Tab', 'past the editor'], ['Shift+Tab', 'the How to use link']]) {
      await open('forms', theme);
      await page.$eval(`${root} .ProseMirror`, (el) => el.scrollIntoView({ block: 'center' }));
      await page.waitForSelector(`${root} .cm-content`);
      const start = (await page.$$(`${root} ${target}`))[index];
      await start.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await sleep(500);
      await start.click();
      const count = () => page.$eval(`${root} .ProseMirror`, (el) => el.querySelectorAll('ul, ol').length);
      const lists = await count();
      let left = 'still inside';
      let presses = 0;
      for (let i = 0; i < 12 && left === 'still inside'; i++) {
        if (key === 'Shift+Tab') await page.keyboard.down('Shift');
        await page.keyboard.press('Tab');
        presses++;
        if (key === 'Shift+Tab') await page.keyboard.up('Shift');
        await sleep(100);
        left = await page.evaluate((s) => {
          const active = document.activeElement;
          if (active === document.body || active.closest('header')) return 'past the editor';
          if (active.closest(`${s} .milkdown`)) return 'still inside';
          return active.matches(`${s} a[data-doc-link]`) ? 'the How to use link' : active.outerHTML.slice(0, 80);
        }, root);
      }
      // back out takes one press; forward passes the editor's own buttons
      const once = key === 'Shift+Tab' ? `, ${presses} press` : '';
      equal(`${theme} editor ${key} from a ${name}`, `${left}${once}, ${(await count()) - lists} lists added`, `${outside}${key === 'Shift+Tab' ? ', 1 press' : ''}, 0 lists added`);
    }
  }
}

/**
 * The element's visibility, and the WCAG contrast of its text against the first
 * opaque background under it. Colours are painted on a canvas so that every CSS
 * colour syntax resolves to sRGB.
 */
function inspect(selector, pseudo) {
  const element = document.querySelector(selector);
  const style = getComputedStyle(element, pseudo);
  const context = document.createElement('canvas').getContext('2d', {
    willReadFrequently: true,
  });
  const rgba = (colour) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data];
  };
  const over = (top, bottom) =>
    bottom.map((c, i) => (top[i] * top[3] + c * (255 - top[3])) / 255);
  const layers = [];
  if (pseudo) layers.push(rgba(style.backgroundColor));
  for (let node = element; node; node = node.parentElement) {
    layers.push(rgba(getComputedStyle(node).backgroundColor));
  }
  const background = layers.reduceRight(
    (below, layer) => over(layer, below),
    [0, 0, 0],
  );
  const luminance = (rgb) => {
    const [r, g, b] = rgb.slice(0, 3).map((c) => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = luminance(over(rgba(style.color), background));
  const b = luminance(background);
  return {
    shown:
      // a closed popup hides its parent, which the element's own style does not say
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      style.visibility === 'visible' &&
      style.display !== 'none' &&
      Number(style.opacity) === 1,
    contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
    border: `${style.borderTopStyle} ${style.borderTopWidth} ${style.borderTopColor}`,
  };
}

const failures = [];
/** check, equal and fail for one try of a step: all go to its record (reload-guard.mjs). */
function reporter({ lines, failed }) {
  const log = (line) => lines.push(line);
  const fail = (name, why) => {
    log(`FAIL ${name}: ${why}`);
    failed.push(name);
  };
  const check = async (page, name, selector, pseudo) => {
    const result = await page.evaluate(inspect, selector, pseudo);
    const ok = result.shown && result.contrast >= 4.5;
    log(
      `${ok ? 'ok  ' : 'FAIL'} ${name}: shown=${result.shown} contrast=${result.contrast.toFixed(1)} border=${result.border}`,
    );
    if (!ok) failed.push(name);
  };
  const equal = (name, actual, expected) => {
    const ok = actual === expected;
    log(
      `${ok ? 'ok  ' : 'FAIL'} ${name}: ${actual}${ok ? '' : ` (expected ${expected})`}`,
    );
    if (!ok) failed.push(name);
  };
  return { check, equal, fail };
}

/** Presses Tab until the element has focus, so it gets :focus-visible. */
async function tabTo(page, selector, limit = 150) {
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press('Tab');
    if (await page.$eval(selector, (el) => el === document.activeElement)) {
      return true;
    }
  }
  return false;
}

/** Tab to the trigger, the key opens, Escape closes, focus stays on the trigger. */
async function keyboard(page, equal, name, trigger, key, isOpen) {
  const reached = await tabTo(page, trigger);
  await page.keyboard.press(key);
  await sleep(500);
  const opened = await page.evaluate(isOpen);
  await page.keyboard.press('Escape');
  await sleep(500);
  const closed = !(await page.evaluate(isOpen));
  const back = await page.$eval(
    trigger,
    (el) => el === document.activeElement,
  );
  equal(
    `${name} keyboard`,
    `reached=${reached} opened=${opened} closed=${closed} focusBack=${back}`,
    'reached=true opened=true closed=true focusBack=true',
  );
}

await mkdir(values.out, { recursive: true });
const run = deadline('popups', Number(values.deadline));
run.step('start the demo server');
const demo = await startDemo();
const browsers = [];
try {
  run.step('start the browsers');
  await eachTheme(THEMES, async (theme, log) => {
  const browser = await puppeteer.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    // the deadline bounds the run: a navigation is a protocol command too, which
    // Puppeteer would otherwise end after 180s whatever goto was told
    protocolTimeout: 0,
  });
  run.watch(browser);
  browsers.push(browser);
  const page = await browser.newPage();
  page.setDefaultTimeout(20_000);
  const guard = reloadGuard(page, demo);
  const viewport = { width: 1100, height: 800, deviceScaleFactor: 1 };

  const open = async (route, theme) => {
    await guard.load(`${demo.url}/${route}?theme=${theme}`);
    // no limit on a slow page: the deadline bounds the run
    await page.waitForSelector(`html[data-theme="${theme}"]`, { timeout: 0 });
    await page.waitForSelector('[data-component]', { timeout: 0 });
    await page.evaluate(() => document.fonts.ready);
  };
  const shot = async (name, options) => {
    if (values['no-shots']) return;
    await writeFile(path.join(values.out, `${name}.png`), await guard.screenshot(options), 'base64');
  };

  /** Runs one step, again from its own page load if the page reloads under it. */
  const step = async (name, route, checks) => {
    const found = await guard.attempt(`${theme} ${name} (/${route})`, { viewport, log }, async (record, tries) => {
      const report = reporter(record);
      // a step that breaks off is a failure of its own, and the rest still run
      await checks(report, tries).catch((error) => report.fail(`${theme} ${name}`, error.message));
    });
    failures.push(...found);
  };

  {
    if (!values['no-shots']) {
      for (const route of PAGES) {
        await step(`page ${route}`, route, async () => {
          run.step(`${theme} page ${route}`);
          await open(route, theme);
          await shot(`${theme}-page-${route}`, { fullPage: true });
        });
      }
    }

    if (want('modal')) {
      await step('modal', 'feedback', async ({ check, equal }) => {
        run.step(`${theme} modal`);
        await open('feedback', theme);
        await page.click('[data-open="dialog"]');
        await sleep(500);
        await check(page, `${theme} modal title`, '#dialog h3');
        await check(page, `${theme} modal text`, '#dialog p');
        equal(
          `${theme} modal description`,
          await page.$eval('#dialog p', (el) => {
            const { fontFamily, color } = getComputedStyle(el);
            return `${fontFamily.split(',')[0]} ${color}`;
          }),
          EVA[theme].description,
        );
        await shot(`${theme}-modal`);
        await page.click('#dialog .modal-action button');
        await sleep(500);
      });
    }
    if (want('tooltip')) {
      await step('tooltip', 'feedback', async ({ check, equal }, tries) => {
        // on the page the modal step left open, unless this is another try
        if (!want('modal') || tries > 1) await open('feedback', theme);
        run.step(`${theme} tooltip`);
        // The mouse is still where the dialog was, so park it off the button.
        await page.mouse.move(0, 0);
        await sleep(500);
        equal(
          `${theme} tooltip opacity before hover`,
          await page.$eval(
            '.tooltip',
            (el) => getComputedStyle(el, '::before').opacity,
          ),
          '0',
        );
        await page.hover('.tooltip button');
        await sleep(500);
        await check(page, `${theme} tooltip`, '.tooltip', '::before');
        await shot(`${theme}-tooltip`);
      });
    }
    if (want('modal')) {
      await step('modal keyboard', 'feedback', async ({ equal }) => {
        run.step(`${theme} modal keyboard`);
        await open('feedback', theme);
        await keyboard(
          page,
          equal,
          `${theme} modal`,
          '[data-open="dialog"]',
          'Enter',
          () => document.querySelector('#dialog').open,
        );
      });
    }
    if (want('dropdown')) {
      await step('dropdown', 'navigation', async ({ check }) => {
        run.step(`${theme} dropdown`);
        await open('navigation', theme);
        await page.click('.dropdown > [role="button"]');
        await sleep(500);
        await check(page, `${theme} dropdown`, '.dropdown-content button');
        await page.hover('.dropdown-content li:last-child button');
        await sleep(300);
        await check(
          page,
          `${theme} dropdown highlighted`,
          '.dropdown-content li:last-child button',
        );
        await shot(`${theme}-dropdown`);
      });
    }
    if (want('select')) {
      await step('select', 'forms', async ({ check, equal, fail }) => {
        run.step(`${theme} select`);
        await open('forms', theme);
        await page.click('select.select');
        await sleep(500);
        const isOpen = await page.$eval('select.select', (el) =>
          el.matches(':open'),
        );
        if (!isOpen) fail(`${theme} select did not open`, 'the list is closed');
        await check(page, `${theme} select selected`, 'select.select option');
        await check(
          page,
          `${theme} select option`,
          'select.select option:nth-child(2)',
        );
        await page.hover('select.select option:nth-child(2)');
        await sleep(300);
        await check(
          page,
          `${theme} select highlighted`,
          'select.select option:nth-child(2)',
        );
        equal(
          `${theme} select list frame`,
          await page.$eval('select.select', (el) => {
            const style = getComputedStyle(el, '::picker(select)');
            return `${style.borderTopWidth} ${style.borderTopColor}`;
          }),
          EVA[theme].frame,
        );
        equal(
          `${theme} select highlighted text`,
          await page.$eval(
            'select.select option:nth-child(2)',
            (el) => getComputedStyle(el).color,
          ),
          EVA[theme].highlight,
        );
        equal(
          `${theme} select marker`,
          await page.$eval(
            'select.select option',
            (el) => getComputedStyle(el, '::checkmark').content,
          ),
          '"▶"',
        );
        await shot(`${theme}-select`);
        // Eva's list: 2px between rows, and at least 230px however narrow the
        // trigger is. The rows lose the 4px padding and the border on each side.
        const rows = await page.$eval('select.select', (el) => {
          el.style.width = '120px';
          const [first, second] = [...el.options].map((o) => o.getBoundingClientRect());
          const border = parseFloat(getComputedStyle(el, '::picker(select)').borderTopWidth);
          return `gap ${Math.round(second.top - first.bottom)}, list ${Math.round(first.width + 8 + 2 * border)}`;
      });
      equal(`${theme} select rows`, rows, 'gap 2, list 230');
      });
      await step('select keyboard', 'forms', async ({ equal }) => {
        run.step(`${theme} select keyboard`);
        await open('forms', theme);
        // Chrome opens a closed select with Space; Enter does not.
        await keyboard(page, equal, `${theme} select`, 'select.select', 'Space', () =>
          document.querySelector('select.select').matches(':open'),
        );
      });
    }
    if (want('editor')) {
      await step('editor keyboard', 'forms', async ({ equal }) => {
        run.step(`${theme} editor keyboard`);
        await editor(page, theme, open, equal);
      });
    }
    if (want('widgets')) {
      // the step goes from page to page; each load is one of its own
      await step('widgets keyboard', 'navigation, feedback, actions, forms, instruments', async ({ equal }) => {
        run.step(`${theme} widgets keyboard`);
        await widgets(page, theme, open, shot, equal);
      });
    }
  }
  await browser.close();
  });
} finally {
  run.step('close the browsers and demo server');
  await Promise.all(browsers.map((browser) => browser.close().catch(() => {})));
  demo.stop();
  run.done();
}

console.log(values.out);
// themes finish in any order; every failure name starts with its theme
const rank = (name) => THEMES.findIndex((theme) => name.startsWith(theme));
failures.sort((a, b) => rank(a) - rank(b));
if (failures.length) {
  console.error(`popups: ${failures.length} failed: ${failures.join(', ')}`);
  process.exit(1);
}
process.stdout.write('popups: ok\n', () => process.exit(0));
