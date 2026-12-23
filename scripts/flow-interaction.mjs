// Drives Logic Flow on /instruments with a real mouse, finger and keyboard.
//   node scripts/flow-interaction.mjs [--deadline <seconds>]
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer-core';
import { deadline } from './deadline.mjs';
import { startDemo } from './demo-server.mjs';

const { values } = parseArgs({ options: { deadline: { type: 'string', default: '150' } } });
const watch = deadline('flow-interaction', Number(values.deadline));

const DEMO = '[data-component="flow"] .eu-flow-demo';
const STILL = '[data-component="flow"] [data-flow="still"]';
const node = (id, root = DEMO) => `${root} .react-flow__node[data-id="${id}"]`;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const { url, stop } = await startDemo();
const browser = await puppeteer.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
watch.watch(browser);
let failed = 0;

async function open(width) {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  await page.setViewport({ width, height: width === 390 ? 844 : 900, isMobile: width === 390, hasTouch: width === 390 });
  await page.goto(`${url}/instruments?theme=eva-original&post=0`, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => document.querySelectorAll('[data-component="flow"] [data-ready="true"]').length === 2);
  await page.evaluate(() => document.fonts.ready);
  await show(page, DEMO);
  return page;
}
const show = async (page, root) => {
  await page.$eval(`${root} .eu-flow`, (el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(150);
};
const rect = (page, sel) => page.$eval(sel, (el) => el.getBoundingClientRect().toJSON());
const selected = (page) =>
  page.$$eval(`${DEMO} .react-flow__node.selected`, (all) => all.map((n) => n.dataset.id).sort());
const scroll = (page) =>
  page.$eval(`${DEMO} .react-flow`, (el) => [el.scrollLeft, el.scrollTop, el.parentElement.scrollLeft, el.parentElement.scrollTop]);
const view = (page, root = DEMO) => page.$eval(`${root} .react-flow__viewport`, (el) => el.style.transform);
const grip = async (page, id, root = DEMO) => {
  const box = await rect(page, `${node(id, root)} :is(.eu-flow-column, .eu-flow-listing-box)`);
  return { x: box.x + 4, y: box.y + box.height / 2 };
};
async function mouseDrag(page, from, dx, dy) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + dx, from.y + dy, { steps: 6 });
  await page.mouse.up();
  await sleep(50);
}
async function touchDrag(page, from, dx, dy) {
  const touch = await page.touchscreen.touchStart(from.x, from.y);
  for (let i = 1; i <= 6; i++) await touch.move(from.x + (dx * i) / 6, from.y + (dy * i) / 6);
  await touch.end();
  await sleep(200);
}
const moved = (before, after, dx, dy) =>
  assert.ok(
    Math.abs(after.x - before.x - dx) < 2 && Math.abs(after.y - before.y - dy) < 2,
    `moved ${after.x - before.x},${after.y - before.y}, expected ${dx},${dy}`,
  );

async function check(name, width, run) {
  watch.step(`${name} at ${width}`);
  let page;
  try {
    page = await open(width);
    await run(page);
    console.log(`ok   ${width} ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL ${width} ${name}: ${error.message.replace(/\s+/g, ' ')}`);
  } finally {
    await page?.close();
  }
}

await check('a finger drags and selects a node, the page stays put', 390, async (page) => {
  const before = await rect(page, node('sync'));
  const y = await page.evaluate(() => scrollY);
  await touchDrag(page, await grip(page, 'sync'), 40, 30);
  assert.equal(await page.evaluate(() => scrollY), y, 'page scrolled');
  moved(before, await rect(page, node('sync')), 40, 30);
  assert.deepEqual(await selected(page), ['sync']);
});

await check('mouse drags and selects a node', 1440, async (page) => {
  const before = await rect(page, node('sync'));
  await mouseDrag(page, await grip(page, 'sync'), 40, 30);
  moved(before, await rect(page, node('sync')), 40, 30);
  assert.deepEqual(await selected(page), ['sync']);
});

await check('click, Meta-click, raise, flip, Shift box, Backspace', 1440, async (page) => {
  const mac = await page.evaluate(() => navigator.userAgent.includes('Mac'));
  const multi = mac ? 'Meta' : 'Control';
  await page.click(`${DEMO} [data-cell-id="k1"]`);
  assert.equal(await page.$eval(`${DEMO} [data-cell-id="k1"]`, (c) => c.ariaChecked), 'true');
  assert.deepEqual(await selected(page), [], 'a flip selects nothing');
  const tap = async (id) => {
    await page.click(`${node(id)} .eu-flow-name`);
  };
  await tap('dma');
  assert.deepEqual(await selected(page), ['dma']);
  await page.keyboard.down(multi);
  await tap('kr');
  await page.keyboard.up(multi);
  assert.deepEqual(await selected(page), ['dma', 'kr']);
  assert.equal(await page.$eval(node('kr'), (n) => getComputedStyle(n).zIndex), '1000');
  assert.equal(await page.$eval(node('sync'), (n) => getComputedStyle(n).zIndex), '0');
  await tap('sync');
  assert.deepEqual(await selected(page), ['sync']);
  const kr = await rect(page, node('kr'));
  await page.keyboard.down('Shift');
  await mouseDrag(page, { x: kr.x - 3, y: kr.y - 3 }, kr.width + 6, kr.height + 6);
  await page.keyboard.up('Shift');
  assert.deepEqual(await selected(page), ['kr']);
  await page.keyboard.press('Backspace');
  await page.waitForFunction((sel) => !document.querySelector(sel), {}, node('kr'));
  assert.equal((await page.$$(`${DEMO} .react-flow__edge`)).length, 3, 'its four links go');
});

await check('zoom buttons disable at the limits', 1440, async (page) => {
  for (const [on, off] of [['zoomin', 'zoomout'], ['zoomout', 'zoomin']]) {
    const button = `${DEMO} .react-flow__controls-${on}`;
    for (let i = 0; i < 30 && !(await page.$eval(button, (b) => b.disabled)); i++) await page.click(button);
    assert.ok(await page.$eval(button, (b) => b.disabled), `${on} never disabled`);
    assert.ok(!(await page.$eval(`${DEMO} .react-flow__controls-${off}`, (b) => b.disabled)), `${off} disabled`);
  }
});

await check('Tab pans to off-screen focus without scrolling the frame', 1440, async (page) => {
  for (let i = 0; i < 8; i++) await page.click(`${DEMO} .react-flow__controls-zoomin`);
  await sleep(100);
  await page.focus('[data-component="flow"] [data-flow="fit"]');
  let panned = 0;
  for (let i = 0; i < 30; i++) {
    const before = await view(page);
    await page.keyboard.press('Tab');
    await sleep(40);
    const seen = await page.evaluate((demo) => {
      const frame = document.querySelector(`${demo} .react-flow`).getBoundingClientRect();
      const box = document.activeElement.getBoundingClientRect();
      return box.right > frame.left && box.left < frame.right && box.bottom > frame.top && box.top < frame.bottom;
    }, DEMO);
    assert.ok(seen, `Tab ${i + 1}: focus is out of view`);
    assert.deepEqual(await scroll(page), [0, 0, 0, 0], `Tab ${i + 1}: the frame scrolled`);
    if (before !== (await view(page))) panned++;
  }
  assert.ok(panned > 0, 'the view never panned');
});

await check('Space-drag pans a still picture, which ignores drag, click and Backspace', 1440, async (page) => {
  await show(page, STILL);
  const before = await view(page, STILL);
  const at = await grip(page, 'a', STILL);
  await mouseDrag(page, at, 40, 30);
  await page.mouse.click(at.x, at.y);
  await page.keyboard.press('Backspace');
  assert.equal(await view(page, STILL), before);
  assert.equal((await page.$$(`${STILL} .react-flow__node.selected`)).length, 0);
  assert.equal((await page.$$(`${STILL} .react-flow__node`)).length, 2);
  assert.equal((await page.$$(`${STILL} .eu-flow-controls`)).length, 0);
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.down('Space');
  const frame = await rect(page, `${STILL} .eu-flow`);
  await mouseDrag(page, { x: frame.x + 20, y: frame.y + 20 }, 40, 30);
  await page.keyboard.up('Space');
  assert.notEqual(await view(page, STILL), before, 'Space-drag did not pan');
});

await check("React Flow's accessibility attributes", 1440, async (page) => {
  assert.equal(await page.$eval(`${DEMO} .react-flow`, (el) => el.getAttribute('role')), 'application');
  const n = await page.$eval(node('dma'), (el) => [
    el.tabIndex, el.getAttribute('role'), el.getAttribute('aria-roledescription'),
    document.getElementById(el.getAttribute('aria-describedby'))?.textContent.startsWith('Press enter or space'),
  ]);
  assert.deepEqual(n, [0, 'group', 'node', true]);
  const e = await page.$eval(`${DEMO} .react-flow__edge[data-id="dma-kr"]`, (el) => [
    el.getAttribute('role'), el.getAttribute('aria-label'), el.closest('[aria-hidden="true"]') === null,
  ]);
  assert.deepEqual(e, ['img', 'Edge from dma to kr', true]);
});

watch.done();
await browser.close();
stop();
process.stdout.write(`${failed ? `flow-interaction: ${failed} failed` : 'flow-interaction: ok'}\n`, () => process.exit(failed ? 1 : 0));
