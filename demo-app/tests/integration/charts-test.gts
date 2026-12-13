import {
  click,
  find,
  findAll,
  render,
  settled,
  triggerEvent,
  waitUntil,
} from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import { EvaAreaChart, EvaBarChart, EvaLineChart } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const ROWS = [
  { x: 'ALPHA', s: 10, t: 30 },
  { x: 'BRAVO', s: 20, t: 60 },
];
const SERIES = [
  { key: 's', label: 'SYNC', tone: 'amber' as const },
  { key: 't', label: 'FIELD', tone: 'red' as const },
];
const MINT = [{ key: 's', label: 'SYNC', tone: 'mint' as const }];
const RANGES = [
  { label: 'ALL', points: 3 },
  { label: 'LAST', points: 2 },
];
const THREE = [{ x: 'ZERO', s: 500, t: 500 }, ...ROWS];

const texts = (selector: string) =>
  findAll(selector).map((el) => el.textContent.trim());

/** Every y coordinate in an SVG path written with M, L and Z only. */
const ys = (d: string) =>
  [...d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => Number(m[2]));

const series = (tone: string, part: string) =>
  find(`.eu-ac-series[data-tone="${tone}"] ${part}`)!.getAttribute('d')!;

/** Points at a fraction of the plot's width. */
async function point(at: number) {
  const svg = find('.eu-ac-plot svg')!;
  const box = svg.getBoundingClientRect();
  await triggerEvent(svg, 'pointermove', {
    clientX: box.left + box.width * at,
    clientY: box.top + 20,
  });
}

module('Integration | Component | charts', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('area: stacked series pile up against a rounded y axis', async function (assert) {
    await render(
      <template>
        <EvaAreaChart
          @data={{ROWS}}
          @xKey="x"
          @series={{SERIES}}
          @curve="linear"
          @stacked={{true}}
          @axes={{true}}
          @legend={{true}}
          @title="Field"
        />
      </template>,
    );
    assert.deepEqual(texts('.eu-ac-tick'), [
      '0',
      '25',
      '50',
      '75',
      '100',
      'ALPHA',
      'BRAVO',
    ]);
    // 220px plot: 10px above, 26px below, so 0..100 spans 184px from y=194.
    assert.deepEqual(ys(series('amber', '.eu-ac-line')), [175.6, 157.2]);
    assert.deepEqual(ys(series('red', '.eu-ac-line')), [120.4, 46.8]);
    assert.deepEqual(texts('.eu-ac-legend span'), ['SYNC', 'FIELD']);
  });

  test('area: expanded scales every x to 100%', async function (assert) {
    await render(
      <template>
        <EvaAreaChart
          @data={{ROWS}}
          @xKey="x"
          @series={{SERIES}}
          @curve="linear"
          @expanded={{true}}
          @axes={{true}}
        />
      </template>,
    );
    assert.deepEqual(ys(series('amber', '.eu-ac-line')), [148, 148]);
    assert.deepEqual(ys(series('red', '.eu-ac-line')), [10, 10]);
    await point(0.99);
    assert.deepEqual(texts('.eu-ac-tip-row b'), ['25%', '75%']);
    assert.deepEqual(texts('.eu-ac-tick').slice(0, 2), ['0%', '25%']);
  });

  test('area: the tooltip reads the nearest row and leaves with the pointer', async function (assert) {
    await render(
      <template>
        <EvaAreaChart @data={{ROWS}} @xKey="x" @series={{SERIES}} />
      </template>,
    );
    await point(0.05);
    assert.dom('.eu-ac-tip-x').hasText('ALPHA');
    assert.deepEqual(texts('.eu-ac-tip-row b'), ['10', '30']);
    await point(0.95);
    assert.dom('.eu-ac-tip-x').hasText('BRAVO');
    assert.deepEqual(texts('.eu-ac-tip-row b'), ['20', '60']);
    await triggerEvent('.eu-ac-plot svg', 'pointerleave');
    assert.dom('.eu-ac-tip').doesNotExist();
  });

  test('area: a range keeps the last rows', async function (assert) {
    await render(
      <template>
        <EvaAreaChart
          @data={{THREE}}
          @xKey="x"
          @series={{SERIES}}
          @ranges={{RANGES}}
        />
      </template>,
    );
    assert.deepEqual(texts('.eu-ac-tick'), ['ZERO', 'ALPHA', 'BRAVO']);
    await click('.eu-ac-range:last-child');
    assert.deepEqual(texts('.eu-ac-tick'), ['ALPHA', 'BRAVO']);
    assert.dom('.eu-ac-range:last-child').hasAria('pressed', 'true');
    assert.dom('.eu-ac-range:first-child').hasAria('pressed', 'false');
  });

  test('bar: stacks each column, flags thresholds and caps highlights', async function (assert) {
    const highlight = [0];
    await render(
      <template>
        <EvaBarChart
          @data={{ROWS}}
          @xKey="x"
          @series={{SERIES}}
          @highlight={{highlight}}
          @warn={{40}}
          @alert={{80}}
          @axes={{true}}
        />
      </template>,
    );
    assert.deepEqual(texts('.eu-ac-tick'), [
      '0',
      '25',
      '50',
      '75',
      '100',
      'ALPHA',
      'BRAVO',
    ]);
    const bars = findAll('.eu-bc-bar') as SVGRectElement[];
    // 240px plot: 6px above, 40px below, so 0..100 spans 194px.
    assert.deepEqual(
      bars.map((b) => Math.round(parseFloat(b.style.height) * 10) / 10),
      [19.4, 58.2, 38.8, 116.4],
    );
    assert.deepEqual(
      bars.map((b) => b.getAttribute('data-level')),
      ['warn', 'warn', 'alert', 'alert'],
    );
    assert.dom('.eu-bc-step').exists({ count: 2 }, 'no plate under capsules');
    // column ALPHA totals 40 of 100 on a 194px plot: 5 capsules of 15px
    assert.dom('.eu-bc-cap').exists({ count: 5 });
    await point(0.9);
    assert.dom('.eu-ac-tip-x').hasText('BRAVO');
    assert.deepEqual(texts('.eu-ac-tip-row b'), ['20', '60']);
  });

  test('bar: status lines, tags and footer are written out', async function (assert) {
    const status = [
      { label: 'RELAY', value: 'HOLDING', tone: 'mint' as const },
    ];
    const tags = ['SECTOR 9', 'CAGE 2'];
    await render(
      <template>
        <EvaBarChart
          @data={{ROWS}}
          @xKey="x"
          @series={{SERIES}}
          @status={{status}}
          @tags={{tags}}
          @title="Energy"
          @titleJp="出力"
          @description="Shift 3"
          @footer="Peak"
          @footerNote="Hourly"
        />
      </template>,
    );
    assert.dom('.eu-chart-status li').hasAttribute('data-tone', 'mint');
    assert.dom('.eu-chart-status li span').hasText('RELAY');
    assert.dom('.eu-chart-status li b').hasText('HOLDING');
    assert.deepEqual(texts('.eu-chart-tags li'), ['SECTOR 9', 'CAGE 2']);
    assert.dom('.eu-ac-title').includesText('Energy');
    assert.dom('.eu-ac-jp').hasText('出力');
    assert.dom('.eu-ac-desc').hasText('Shift 3');
    assert.dom('.eu-ac-foot-main').hasText('Peak');
    assert.dom('.eu-ac-foot-note').hasText('Hourly');
    assert.dom('.eu-ac-plot svg').hasAria('label', 'Energy');
  });

  test('bar: a spike lifts the columns to the ceiling and reset calms them', async function (assert) {
    class State {
      @tracked spike = false;
    }
    const state = new State();
    await render(
      <template>
        <EvaBarChart
          @data={{ROWS}}
          @xKey="x"
          @series={{SERIES}}
          @spike={{state.spike}}
        />
      </template>,
    );
    const tallest = () =>
      [...findAll('.eu-bc-bar')]
        .slice(2)
        .reduce(
          (sum, b) => sum + parseFloat((b as SVGRectElement).style.height),
          0,
        );
    // 80 on a scale of 80 * 2.8, over 194px
    assert.strictEqual(Math.round(tallest()), 69);
    assert.dom('.eu-bc').doesNotHaveAttribute('data-spike');

    state.spike = true;
    await settled();
    await waitUntil(() => tallest() > 170);
    assert.dom('.eu-bc').hasAttribute('data-spike');

    state.spike = false;
    await settled();
    await waitUntil(() => Math.round(tallest()) === 69);
    assert.dom('.eu-bc').doesNotHaveAttribute('data-spike');
  });

  test('line: draws the trace, its limit and the alarm only once reached', async function (assert) {
    class State {
      @tracked limit = 8;
    }
    const state = new State();
    const one = [SERIES[0]!];
    await render(
      <template>
        <EvaLineChart
          @data={{ROWS}}
          @xKey="x"
          @series={{one}}
          @curve="linear"
          @max={{40}}
          @ticks={{4}}
          @limit={{state.limit}}
          @dots={{true}}
          @legend={{true}}
        />
      </template>,
    );
    // 260px plot: 0..40 spans 224px up from y=234.
    assert.deepEqual(ys(series('amber', '.eu-lc-line')), [178, 122]);
    assert.dom('.eu-lc-dot').exists({ count: 2 });
    assert.deepEqual(texts('.eu-lc-ylabel'), ['0', '10', '20', '30', '40']);
    assert.dom('.eu-lc-limit').hasAttribute('y1', '189.2');
    assert.deepEqual(texts('.eu-lc-alarm span'), ['NEAR LIMIT', 'DANGER']);
    state.limit = 30;
    await settled();
    assert.dom('.eu-lc-alarm span').doesNotExist();
  });

  // evangelion-charts.css writes the plate gradient and the glows as literals
  // outside any theme, so Modern and Mono carry them too.
  for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
    test(`${theme}: plate gradients and glows are Eva's literals`, async function (assert) {
      document.documentElement.dataset['theme'] = theme;
      await render(
        <template>
          <EvaBarChart
            @data={{ROWS}}
            @xKey="x"
            @series={{MINT}}
            @title="Bars"
          />
          <EvaLineChart
            @data={{ROWS}}
            @xKey="x"
            @series={{MINT}}
            @title="Line"
          />
        </template>,
      );
      const css = (selector: string) => getComputedStyle(find(selector)!);
      assert.strictEqual(css('.eu-bc-stop-top').stopColor, 'rgb(167, 238, 58)');
      assert.strictEqual(css('.eu-bc-stop-low').stopColor, 'rgb(31, 179, 163)');
      assert.strictEqual(
        css('.eu-bc-step').filter,
        'drop-shadow(rgba(150, 240, 80, 0.28) 0px 0px 5px)',
      );
      assert.strictEqual(
        css('.eu-bc-axis-tick').filter,
        'drop-shadow(rgba(92, 242, 180, 0.6) 0px 0px 2px)',
      );
      assert.strictEqual(
        css('.eu-lc-floor').filter,
        'drop-shadow(rgba(255, 150, 20, 0.6) 0px 0px 4px)',
      );
    });
  }
});
