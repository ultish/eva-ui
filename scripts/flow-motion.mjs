import assert from 'node:assert/strict';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

/** On a phone the first view frames the leftmost fitted stack, and both FIT buttons return to it. */
async function checkPhoneFit(page, theme) {
  const demo = '[data-component="flow"] .eu-flow-demo';
  const view = () => page.$eval(`${demo} .react-flow__viewport`, (el) => el.style.transform);
  const framed = await page.$eval(demo, (root) => {
    const frame = root.querySelector('.eu-flow').getBoundingClientRect();
    const node = root.querySelector('.react-flow__node[data-id="sync"]').getBoundingClientRect();
    const label = root.querySelector('[data-id="sync"] .eu-flow-label');
    return {
      off: Math.max(
        Math.abs(node.left + node.width / 2 - frame.left - frame.width / 2),
        Math.abs(node.top + node.height / 2 - frame.top - frame.height / 2)),
      fill: Math.max(node.width / frame.width, node.height / frame.height),
      label: label.getBoundingClientRect().height / label.offsetHeight,
    };
  });
  assert.ok(framed.off < 1, `${theme}: sync is ${framed.off}px off centre`);
  assert.ok(framed.fill > 0.75 && framed.fill < 0.95, `${theme}: sync fills ${framed.fill} of the frame`);
  assert.ok(framed.label > 1, `${theme}: labels are scaled to ${framed.label}`);
  const first = await view();
  for (const fit of ['[data-flow="fit"]', '.react-flow__controls-fitview']) {
    await page.click(`${demo} .react-flow__controls-zoomin`);
    await page.waitForFunction((demo, first) =>
      document.querySelector(demo + ' .react-flow__viewport').style.transform !== first, {}, demo, first);
    await page.click(fit.startsWith('.') ? `${demo} ${fit}` : `[data-component="flow"] ${fit}`);
    await page.waitForFunction((demo, first) =>
      document.querySelector(demo + ' .react-flow__viewport').style.transform === first, {}, demo, first);
  }
}

const url = new URL('/instruments', process.argv[2]);
url.searchParams.set('post', '0');
const browser = await puppeteer.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: 'chrome' },
);

try {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  await page.setCacheEnabled(false);
  for (const width of [1440, 390]) {
    await page.setViewport({ width, height: 900, isMobile: width === 390, hasTouch: width === 390 });
    for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
      url.searchParams.set('theme', theme);
      for (const preference of ['no-preference', 'reduce']) {
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: preference }]);
        const response = await page.goto(url.href);
        assert.ok(response?.ok(), `HTTP ${response?.status()} for ${url}`);
        await page.waitForFunction((theme) =>
          document.documentElement.dataset.theme === theme &&
          document.querySelectorAll('[data-component="flow"] [data-ready="true"]').length === 2,
        {}, theme);
        await page.evaluate(() => document.fonts.ready);

        const shapes = await page.$$eval('[data-component="flow"] .eu-flow', (examples) =>
          examples.map((example) => ['stack', 'cell', 'edge', 'listing', 'tag'].map((part) =>
            example.querySelectorAll('.eu-flow-' + part).length)));
        assert.deepEqual(shapes, [[4, 90, 8, 2, 17], [2, 17, 3, 0, 3]]);

        if (width === 390) await checkPhoneFit(page, theme);

        const demo = '.eu-flow-demo';
        const listing = `${demo} [data-id="qprog"]`;
        await page.evaluate((demo, listing) => {
          const graph = document.querySelector(demo);
          const lines = [...document.querySelectorAll(listing + ' .eu-flow-line')];
          const events = [];
          graph.addEventListener('animationstart', (event) => {
            if (event.target.closest('.react-flow__node[data-id="trace"]')) return;
            events.push({
              name: event.animationName,
              color: getComputedStyle(event.target).backgroundColor,
              pseudo: event.pseudoElement,
            });
          });
          window.flowProof = { events, lines };
        }, demo, listing);

        // the strike lasts 50ms and a busy machine can run the handler above after
        // it: held on its first frame, the cell keeps the strike colour until read
        await page.addStyleTag({ content: '.eu-flow-cell { animation-play-state: paused !important; }' });

        const intrude = '[data-flow="intrusion"]';
        if (width === 390) await page.tap(intrude);
        else await page.click(intrude);
        await page.waitForSelector(`${listing} .eu-flow-listing[data-state="breach"]`);
        if (preference === 'no-preference') {
          await page.waitForFunction(() => window.flowProof.events.some(({ name }) =>
            name.startsWith('eu-flow-line-fall')));
        }
        const evidence = await page.evaluate((listing) => {
          const { events, lines } = window.flowProof;
          const current = [...document.querySelectorAll(listing + ' .eu-flow-line')];
          const strike = events.find(({ name }) => name === 'eu-flow-strike');
          const packet = document.querySelector('.eu-flow-demo .eu-flow-packet');
          return {
            names: [...new Set(events.map(({ name }) => name))],
            strike: strike?.color,
            scan: events.find(({ name }) => name === 'eu-flow-scan')?.pseudo,
            white: getComputedStyle(document.documentElement).getPropertyValue('--fx-white').trim(),
            sameLines: current.length === lines.length && current.every((line, i) => line === lines[i]),
            packetStyle: packet && getComputedStyle(packet).animationName,
          };
        }, listing);
        assert.ok(evidence.sameLines, 'Q-prog retains all its lines as the breach arrives');
        if (preference === 'reduce') {
          assert.deepEqual(evidence.names, []);
          assert.equal(evidence.packetStyle, 'none');
          const names = await page.$eval(listing, (node) => [
            getComputedStyle(node.querySelector('.eu-flow-lines'), '::after').animationName,
            getComputedStyle(node.querySelector('.eu-flow-line')).animationName,
            getComputedStyle(document.querySelector('.eu-flow-demo [aria-checked="true"]')).animationName,
          ]);
          assert.deepEqual(names, ['none', 'none', 'none']);
          if (process.env.YAGURA_EVIDENCE) {
            const section = await page.$('[data-component="flow"]');
            await section.screenshot({ path: path.join(process.env.YAGURA_EVIDENCE, `${theme}-${width}-flow.png`) });
          }
        } else {
          assert.ok(evidence.names.some((name) => /^eu-flow-packet(-rev)?$/.test(name)));
          assert.ok(evidence.names.includes('eu-flow-strike'));
          assert.equal(evidence.scan, '::after');
          assert.ok(evidence.names.includes(theme === 'eva-original' ? 'eu-flow-line-fall' : 'eu-flow-line-fall-fui'));
          const white = theme === 'eva-original' ? '#ffffff' : evidence.white;
          const strikeColor = await page.evaluate((value) => {
            const probe = document.createElement('span');
            probe.style.color = value;
            document.body.append(probe);
            const color = getComputedStyle(probe).color;
            probe.remove();
            return color;
          }, white);
          assert.equal(evidence.strike, strikeColor, `${theme} ${width}: strike colour`);
        }
        console.log(`ok ${theme} ${width} ${preference}`);
      }
    }
  }
} finally {
  await browser.close();
}
// not waiting for the event loop: a helper Chrome leaves behind can hold the
// browser's stderr pipe open for minutes
process.stdout.write('flow motion: ok\n', () => process.exit(0));
