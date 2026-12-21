import assert from 'node:assert/strict';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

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
          assert.equal(evidence.strike, strikeColor);
        }
        console.log(`ok ${theme} ${width} ${preference}`);
      }
    }
  }
  console.log('flow motion: ok');
} finally {
  await browser.close();
}
