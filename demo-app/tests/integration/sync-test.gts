import { find, render, rerender, waitUntil } from '@ember/test-helpers';
import { htmlSafe } from '@ember/template';
import { tracked } from '@glimmer/tracking';
import {
  EvaOffsetStrips,
  EvaPhasePlot,
  EvaScope,
  EvaSyncBlock,
  SyncModel,
  type SyncChannel,
} from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
import { preferReducedMotion } from 'demo-app/tests/helpers/canvas';
import emulate from 'demo-app/tests/helpers/emulate';

const CHANNELS: SyncChannel[] = [
  { id: 'a', label: 'LINK A', noise: 0 },
  { id: 'b', label: 'LINK B', noise: 0 },
];
const text = (selector: string) =>
  find(selector)?.textContent?.replace(/\s+/g, ' ').trim();
const texts = (selector: string) =>
  [...document.querySelectorAll(selector)].map((el) =>
    el.textContent?.replace(/\s+/g, ' ').trim(),
  );
const attr = (selector: string, name: string) =>
  find(selector)?.getAttribute(name);

class State {
  @tracked offsets: Record<string, number> = { a: 0, b: 0 };
}

module('Integration | sync', function (hooks) {
  setupRenderingTest(hooks);

  test('the block reads out the model and follows new offsets', async function (assert) {
    const state = new State();
    await render(
      <template>
        <EvaSyncBlock @channels={{CHANNELS}} @offsets={{state.offsets}} />
      </template>,
    );
    assert.dom('.eu-sync').hasAttribute('data-state', 'lock');
    assert.dom('.eu-sync').hasAttribute('data-scenario', 'controlled');
    assert.strictEqual(text('.eu-sync-plate'), 'IN PHASE 同期');
    assert.strictEqual(
      text('.eu-sync-meta'),
      '2 CH · REF 1.00 Hz · LIMIT ±30°',
    );

    state.offsets = { a: -60, b: 0 };
    await rerender();
    await waitUntil(
      () => find('.eu-sync')?.getAttribute('data-state') === 'out',
    );
    assert.strictEqual(text('.eu-sync-plate'), 'OUT OF PHASE 位相逸脱');
    assert.deepEqual(texts('.eu-sync-ro-v'), [
      '75.0 %',
      '−60.0 °',
      texts('.eu-sync-ro-v')[2],
      '1/2',
    ]);
    assert.strictEqual(texts('.eu-sync-val')[0], '−60.0°');
    assert.strictEqual(texts('.eu-sync-tag text')[0], 'OUT OF PHASE 位相逸脱');
  });

  test('each part draws on its own and says what it shows', async function (assert) {
    const offsets = { a: 45, b: 0 };
    await render(
      <template>
        <EvaPhasePlot @channels={{CHANNELS}} @offsets={{offsets}} />
        <EvaScope @channels={{CHANNELS}} @offsets={{offsets}} />
        <EvaOffsetStrips @channels={{CHANNELS}} @offsets={{offsets}} />
      </template>,
    );
    await waitUntil(() => attr('[data-sync-fan]', 'd'));
    // +45 of ±90 over x 16..470 is three quarters of the way
    assert.true(attr('[data-sync-fan]', 'd')!.endsWith('L356.5 226'));
    await waitUntil(() => attr('[data-sync-scope]', 'd'));
    assert.true(attr('[data-sync-scope]', 'd')!.startsWith('M0.0 '));
    await waitUntil(() => attr('[data-sync-hist-in]', 'd'));
    assert
      .dom('.eu-sync-phase')
      .hasAttribute(
        'aria-label',
        'PHASE CONVERGENCE: 2 channels, limit ±30 degrees',
      );
    assert
      .dom('.eu-sync-scope')
      .hasAttribute(
        'aria-label',
        'REFERENCE SCOPE: 2 channels against a reference',
      )
      .hasAttribute('data-state', 'out');
    assert
      .dom('.eu-sync-strips')
      .hasAttribute(
        'aria-label',
        'OFFSET HISTORY: 2 channels over the last 12 seconds, limit ±30 degrees',
      );
  });

  for (const [when, elapsed] of [
    ['within', 0.01],
    ['across', 0.06],
  ] as const) {
    test(`scenario and spread update NOW ${when} a sample boundary under reduced motion`, async function (assert) {
      const restore = preferReducedMotion(true);
      try {
        let now = 100;
        const channels = [{ id: 'a', label: 'LINK A', noise: 0, target: 45 }];
        const model = new SyncModel(channels, {}, () => now);
        await render(<template><EvaOffsetStrips @model={{model}} /></template>);

        const trace = find('[data-sync-hist-in]') as SVGPathElement;
        const endpoint = () => trace.getPointAtLength(trace.getTotalLength()).y;
        await waitUntil(() => trace.hasAttribute('d'));
        assert.strictEqual(endpoint(), 42, 'locked at 0°');

        now += elapsed;
        model.update({ scenario: 'drifting' });
        await waitUntil(() => text('.eu-sync-val') === '+45.0°');
        assert.strictEqual(endpoint(), 33, 'drifting at +45°');

        now += elapsed;
        model.update({ scenario: 'drifting', spread: 2 });
        await waitUntil(() => text('.eu-sync-val') === '+90.0°');
        assert.strictEqual(endpoint(), 24, 'spread to +90°');
      } finally {
        restore();
      }
    });
  }

  test('a shared model drives the block and strips through theme switches', async function (assert) {
    const root = document.documentElement;
    const previousTheme = root.dataset['theme'];
    const restoreMotion = preferReducedMotion(true);
    const restoreCSS = emulate('(prefers-reduced-motion: reduce)');
    root.dataset['theme'] = 'eva-original';
    let now = 100;
    const model = new SyncModel(CHANNELS, { offsets: { a: 45 } }, () => now);
    try {
      await render(
        <template>
          <EvaSyncBlock
            @model={{model}}
            @showPlot={{false}}
            @showScope={{false}}
          />
          <EvaOffsetStrips @model={{model}} />
        </template>,
      );
      const block = find('.eu-sync')!;
      const strips = find('.eu-sync + .eu-sync-strips')!;
      const trace = strips.querySelector('[data-sync-hist-in]')!;
      const blockTrace = block.querySelector('[data-sync-hist-in]')!;
      const tag = strips.querySelector('.eu-sync-tag')!;
      await waitUntil(
        () => trace.hasAttribute('d') && blockTrace.hasAttribute('d'),
      );
      assert.dom(block).hasAttribute('data-state', 'out');
      assert.dom(strips).hasAttribute('data-state', 'out');
      assert.dom(strips.querySelector('.eu-sync-val')).hasText('+45.0°');
      assert.strictEqual(getComputedStyle(tag).animationName, 'none');

      const path = trace.getAttribute('d');
      for (const [theme, stroke, background] of [
        ['eva-original', 'rgb(243, 215, 106)', 'rgb(6, 4, 5)'],
        ['eva-modern', 'rgb(138, 115, 63)', 'rgb(24, 24, 27)'],
        ['eva-mono', 'rgb(95, 95, 95)', 'rgb(23, 23, 23)'],
      ] as const) {
        root.dataset['theme'] = theme;
        assert.strictEqual(getComputedStyle(trace).stroke, stroke, theme);
        assert.strictEqual(getComputedStyle(blockTrace).stroke, stroke, theme);
        assert.strictEqual(
          getComputedStyle(block).backgroundColor,
          background,
          theme,
        );
      }
      model.update({ offsets: { a: 0 } });
      await waitUntil(() => strips.getAttribute('data-state') === 'lock');
      assert.dom(block).hasAttribute('data-state', 'lock');
      assert.dom(strips.querySelector('.eu-sync-val')).hasText('0.0°');
      assert.true(
        trace.getAttribute('d')!.endsWith(' 42.0'),
        'the history ends at the new offset',
      );
      assert.true(
        blockTrace.getAttribute('d')!.endsWith(' 42.0'),
        'the block plots the same offset',
      );
      const updatedPath = trace.getAttribute('d');
      assert.true(
        updatedPath !== path,
        'an explicit update redraws the still frame',
      );

      now += 1;
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      assert.true(
        trace.getAttribute('d') === updatedPath,
        'the clock stays still',
      );
      assert.strictEqual(find('.eu-sync + .eu-sync-strips'), strips);
    } finally {
      restoreMotion();
      restoreCSS();
      if (previousTheme === undefined) delete root.dataset['theme'];
      else root.dataset['theme'] = previousTheme;
    }
  });

  test('a narrow strip drawing is laid out again with short tags', async function (assert) {
    const offsets = { a: 45, b: 0 };
    await render(
      <template>
        <div style="width: 340px">
          <EvaOffsetStrips @channels={{CHANNELS}} @offsets={{offsets}} />
        </div>
      </template>,
    );
    await waitUntil(() => find('.eu-sync-strips[data-compact]'));
    assert.dom('.eu-sync-strips').hasAttribute('viewBox', /^0 0 3\d\d 142$/);
    assert.deepEqual(texts('.eu-sync-tag text'), ['OUT', 'LOCK']);
    assert.strictEqual(text('.eu-sync-strips .eu-sync-num[data-zero]'), 'NOW');
  });

  for (const [width, viewBoxWidth, left, right] of [
    [716, 1000, 98, 736],
    [342, 342, 58, 218],
  ] as const) {
    const containerStyle = htmlSafe(`width: ${width}px`);
    test(`offset strips paint the threshold edges and clip each history stroke at ${width}px`, async function (assert) {
      const offsets = { a: 45, b: -45 };
      await render(
        <template>
          <div style={{containerStyle}}>
            <EvaOffsetStrips @channels={{CHANNELS}} @offsets={{offsets}} />
          </div>
        </template>,
      );

      const svg = find('.eu-sync-strips') as SVGSVGElement;
      await waitUntil(
        () =>
          svg.viewBox.baseVal.width === viewBoxWidth &&
          attr('[data-sync-hist-in]', 'd'),
      );
      const rows = [...svg.querySelectorAll('.eu-sync-row')];
      assert.strictEqual(rows.length, 2);
      for (const [index, row] of rows.entries()) {
        const center = index === 0 ? 42 : 88;
        const edges = [
          ...row.querySelectorAll<SVGLineElement>('.eu-sync-edge'),
        ];
        assert.deepEqual(
          edges.map((edge) => [
            edge.x1.baseVal.value,
            edge.x2.baseVal.value,
            edge.y1.baseVal.value,
            edge.y2.baseVal.value,
          ]),
          [
            [left, right, center - 6, center - 6],
            [left, right, center + 6, center + 6],
          ],
          `channel ${index + 1} draws both ±30° edges`,
        );

        const x = (left + right) / 2;
        const samples = [
          new DOMPoint(x, center - 7),
          new DOMPoint(x, center - 5),
          new DOMPoint(x, center + 5),
          new DOMPoint(x, center + 7),
          new DOMPoint(left - 1, center),
          new DOMPoint(right + 1, center),
        ];
        for (const [name, expected] of [
          ['in', [false, true, true, false, false, false]],
          ['out', [true, false, false, true, false, false]],
        ] as const) {
          const stroke = row.querySelector(`[data-sync-hist-${name}]`)!;
          const clipId =
            getComputedStyle(stroke).clipPath.match(/^url\("#([^"]+)"\)$/)?.[1];
          const clip = clipId && document.getElementById(clipId);
          assert.true(
            clip instanceof SVGClipPathElement && svg.contains(clip),
            `channel ${index + 1} resolves its ${name} clip`,
          );
          const shapes =
            clip instanceof SVGClipPathElement
              ? [...clip.querySelectorAll<SVGGeometryElement>('path, rect')]
              : [];
          assert.deepEqual(
            samples.map((point) =>
              shapes.some((shape) => shape.isPointInFill(point)),
            ),
            [...expected],
            `channel ${index + 1} clips the ${name} stroke at both thresholds`,
          );
        }
      }
    });
  }

  test('the NOW label uses emphasis and its tick uses the time-axis stroke', async function (assert) {
    const root = document.documentElement;
    const previousTheme = root.dataset['theme'];

    try {
      await render(
        <template><EvaOffsetStrips @channels={{CHANNELS}} /></template>,
      );
      const label = find('.eu-sync-num[data-zero]')!;
      const nowTick = label.previousElementSibling!;
      const pastTick = find(
        '.eu-sync-tick:has(+ .eu-sync-num:not([data-zero]))',
      )!;
      assert.dom(label).hasText('NOW');
      assert.notStrictEqual(nowTick, pastTick);

      for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
        root.dataset['theme'] = theme;
        assert.strictEqual(
          getComputedStyle(nowTick).stroke,
          getComputedStyle(pastTick).stroke,
          `${theme} tick color`,
        );
        assert.strictEqual(
          getComputedStyle(nowTick).strokeWidth,
          getComputedStyle(pastTick).strokeWidth,
          `${theme} tick weight`,
        );
      }
    } finally {
      if (previousTheme === undefined) delete root.dataset['theme'];
      else root.dataset['theme'] = previousTheme;
    }
  });
});
