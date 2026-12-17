// Every card of a chart page, not only the first match of each part: computed
// styles, own text and box of every element, the hover tooltip, and what SPIKE
// and RESET do. screenshots.mjs runs it for the charts and writes cards.txt.

export const CHARTS = ['area-chart', 'bar-chart', 'line-chart'];

const PROPS = [
  'display', 'visibility', 'padding', 'margin', 'gap', 'borderTopWidth',
  'borderTopStyle', 'borderTopColor', 'borderRadius', 'backgroundColor',
  'color', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight',
  'letterSpacing', 'textTransform', 'textShadow', 'boxShadow', 'opacity',
  'filter', 'fill', 'fillOpacity', 'stroke', 'strokeWidth', 'strokeDasharray',
  'stopColor', 'animationName', 'animationDuration', 'transitionProperty',
  'transitionDuration',
];
// The same font, named differently by the two builds.
const FONTS = { Geist: 'Geist Sans', mincho: 'Shippori Mincho B1' };
// Font files differ slightly between the builds, so text boxes may too.
const TOLERANCE = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Finished entry animations; endless blinks held at their first frame. */
const still = (page, scope) =>
  page.$eval(scope, (root) =>
    Promise.all(
      root.getAnimations({ subtree: true }).map((animation) => {
        if (animation.effect.getComputedTiming().endTime !== Infinity) {
          return animation.finished.catch(() => {});
        }
        animation.pause();
        // the start of the first run, the same rule as screenshots.mjs
        animation.currentTime = animation.effect.getTiming().delay;
      }),
    ),
  );

function collect(root, props, fonts) {
  return [...root.querySelectorAll('.eu-ac')].map((card) => {
    const origin = card.getBoundingClientRect();
    const seen = {};
    return Object.fromEntries(
      [card, ...card.querySelectorAll('*')].map((el) => {
        const name =
          el.getAttribute('class') ||
          `${el.parentElement.getAttribute('class')}>${el.localName}`;
        seen[name] = (seen[name] ?? -1) + 1;
        const style = getComputedStyle(el);
        const values = Object.fromEntries(
          props.map((prop) => [prop, style[prop].replace(/url\([^)]*\)/g, 'url()')]),
        );
        const family = style.fontFamily.split(',')[0].replace(/["']/g, '');
        values.fontFamily = fonts[family] ?? family;
        values.text = [...el.childNodes]
          .filter((node) => node.nodeType === 3)
          .map((node) => node.textContent)
          .join('')
          .replace(/\s+/g, '');
        const box = el.getBoundingClientRect();
        // what is not rendered has no place to compare
        values.box = (
          box.width || box.height
            ? [box.x - origin.x, box.y - origin.y, box.width, box.height]
            : [0, 0, 0, 0]
        )
          .map(Math.round)
          .join(' ');
        return [`${name} #${seen[name]}`, values];
      }),
    );
  });
}

async function hovers(page, scope) {
  const tips = [];
  for (const svg of await page.$$(`${scope} .eu-ac-plot svg`)) {
    await svg.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const box = await svg.boundingBox();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
    await sleep(150);
    tips.push(
      await svg.evaluate(
        (el) =>
          el.parentElement
            .querySelector('.eu-ac-tip')
            ?.textContent.replace(/\s+/g, '') ?? 'no tooltip',
      ),
    );
    await page.mouse.move(0, 0);
  }
  return tips;
}

/** Bars at each level in the first card, after SPIKE and again after RESET. */
async function spikes(page, scope) {
  const states = {};
  for (const label of ['SPIKE', 'RESET']) {
    await page.$$eval(
      `${scope} button`,
      (buttons, label) =>
        buttons.find((b) => b.textContent.trim() === label).click(),
      label,
    );
    await sleep(1200);
    states[label] = await page.$eval(`${scope} .eu-bc`, (card) => {
      const count = (selector) => card.querySelectorAll(selector).length;
      return `spiking=${card.hasAttribute('data-spike')} alert=${count('[data-level="alert"]')} warn=${count('[data-level="warn"]')}`;
    });
  }
  return states;
}

/**
 * What the open page's cards look like and do. The page must be in front: a
 * background tab gets no frames, so the spike clock would never run.
 */
export async function readCards(page, scope, component, width) {
  await still(page, scope);
  const result = {
    cards: await page.$eval(scope, collect, PROPS, FONTS),
    hovers: width > 600 ? await hovers(page, scope) : [],
  };
  if (component === 'bar-chart') result.spikes = await spikes(page, scope);
  return result;
}

const near = (a, b) => {
  const other = b.split(' ').map(Number);
  return a.split(' ').every((n, i) => Math.abs(n - other[i]) <= TOLERANCE);
};

/** One section of cards.txt: a `!` line for each difference. */
export function compareCards(heading, live, demo) {
  const lines = [];
  const differ = (what, a, b) => lines.push(`! ${what}: live=${a} | demo=${b}`);
  if (live.cards.length !== demo.cards.length) {
    differ('cards', live.cards.length, demo.cards.length);
  }
  let elements = 0;
  live.cards.forEach((card, i) => {
    const other = demo.cards[i] ?? {};
    for (const key of new Set([...Object.keys(card), ...Object.keys(other)])) {
      const [a, b] = [card[key], other[key]];
      elements++;
      if (!a || !b) {
        differ(`card${i} ${key}`, a ? 'present' : 'absent', b ? 'present' : 'absent');
        continue;
      }
      for (const prop of Object.keys(a)) {
        const same = prop === 'box' ? near(a.box, b.box) : a[prop] === b[prop];
        if (!same) differ(`card${i} ${key} ${prop}`, a[prop], b[prop]);
      }
    }
  });
  for (const what of ['hovers', 'spikes']) {
    const [a, b] = [live[what], demo[what]].map((v) => JSON.stringify(v));
    if (a !== b) differ(what, a, b);
  }
  const summary = `cards=${demo.cards.length} elements=${elements} hovers=${demo.hovers.length}${demo.spikes ? ` spike="${demo.spikes.SPIKE}"` : ''} differences=${lines.length}`;
  return { summary, text: `## ${heading}: ${summary}\n${lines.join('\n')}\n` };
}
