import { click, find, render, rerender, waitUntil } from '@ember/test-helpers';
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
import SyncDemos from 'demo-app/components/sync-demos';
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

/** Where a scope trace starts, in viewBox units; 128 is the zero line. */
const startY = (trace: Element) =>
  Number(trace.getAttribute('d')?.match(/^M0\.0 (-?[\d.]+)/)?.[1]);
const twoFrames = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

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
      assert.notStrictEqual(
        updatedPath,
        path,
        'an explicit update redraws the still frame',
      );

      now += 1;
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      assert.strictEqual(
        trace.getAttribute('d'),
        updatedPath,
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
            clip instanceof SVGClipPathElement,
            `channel ${index + 1} resolves its ${name} clip`,
          );
          assert.true(
            svg.contains(clip || null),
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

  test('the gallery scope draws its channel traces from the model and raises the alarm plate', async function (assert) {
    const root = document.documentElement;
    const previousTheme = root.dataset['theme'];
    const restoreMotion = preferReducedMotion(true);
    root.dataset['theme'] = 'eva-original';
    try {
      await render(<template><SyncDemos /></template>);
      const specimen = find('[data-component="scope"]')!;
      const scope = specimen.querySelector('.eu-sync-scope')!;
      const traces = [...scope.querySelectorAll('[data-sync-scope]')];
      const plate = scope.querySelector('.eu-sync-alarm')!;
      await waitUntil(() => traces.every((trace) => trace.hasAttribute('d')));

      // LINK 03 heads for +47° at 0.985 Hz and amplitude 0.97. The slower
      // frequency adds 10.8° at the left edge: 128 - 0.97 sin 57.8° × 72.5 ≈ 68.5
      // drifting, and 128 - 0.97 sin 10.8° × 72.5 ≈ 115 locked.
      assert.strictEqual(traces.length, 6);
      assert.dom(scope).hasAttribute('data-state', 'out');
      assert.dom(traces[2]).hasAttribute('data-state', 'out');
      assert.true(
        Math.abs(startY(traces[2]!) - 68.5) < 3,
        `LINK 03 stands off the reference (${startY(traces[2]!)})`,
      );
      assert.strictEqual(getComputedStyle(plate).display, 'inline');
      assert.dom(plate).includesText('OUT OF PHASE');

      const locked = [...specimen.querySelectorAll('button')].find(
        (button) => button.textContent?.trim() === 'LOCKED',
      )!;
      await click(locked);
      await waitUntil(() => scope.getAttribute('data-state') === 'lock');
      await waitUntil(() => Math.abs(startY(traces[2]!) - 115) < 3);
      assert.dom(traces[2]).hasAttribute('data-state', 'lock');
      assert.strictEqual(getComputedStyle(plate).display, 'none');
    } finally {
      restoreMotion();
      if (previousTheme === undefined) delete root.dataset['theme'];
      else root.dataset['theme'] = previousTheme;
    }
  });

  test('a mounted scope is recoloured by each theme', async function (assert) {
    const root = document.documentElement;
    const previousTheme = root.dataset['theme'];
    const offsets = { a: 45, b: 0 };
    root.dataset['theme'] = 'eva-original';
    try {
      await render(
        <template>
          <EvaScope @channels={{CHANNELS}} @offsets={{offsets}} />
        </template>,
      );
      const scope = find('.eu-sync-scope')!;
      await waitUntil(() => scope.getAttribute('data-state') === 'out');
      const part = (selector: string) =>
        getComputedStyle(scope.querySelector(selector)!);
      // the reference stylesheet's colours (fixtures/style/oracle/scope.json)
      for (const [theme, frame, reference, lock, out] of [
        [
          'eva-original',
          'rgb(240, 135, 36)',
          'rgb(244, 232, 220)',
          'rgb(243, 215, 106)',
          'rgb(227, 28, 24)',
        ],
        [
          'eva-modern',
          'rgba(255, 255, 255, 0.15)',
          'rgb(143, 155, 220)',
          'rgb(138, 115, 63)',
          'rgb(224, 54, 28)',
        ],
        [
          'eva-mono',
          'rgba(255, 255, 255, 0.16)',
          'rgb(138, 138, 138)',
          'rgb(95, 95, 95)',
          'rgb(255, 255, 255)',
        ],
        [
          'eva-original',
          'rgb(240, 135, 36)',
          'rgb(244, 232, 220)',
          'rgb(243, 215, 106)',
          'rgb(227, 28, 24)',
        ],
      ] as const) {
        root.dataset['theme'] = theme;
        assert.deepEqual(
          [
            part('.eu-sync-scope-frame').stroke,
            part('.eu-sync-ref').stroke,
            part('.eu-sync-trace[data-state="lock"]').stroke,
            part('.eu-sync-trace[data-state="out"]').stroke,
            part('.eu-sync-alarm rect').fill,
          ],
          [frame, reference, lock, out, out],
          theme,
        );
      }
      assert.strictEqual(find('.eu-sync-scope'), scope, 'never remounted');
    } finally {
      if (previousTheme === undefined) delete root.dataset['theme'];
      else root.dataset['theme'] = previousTheme;
    }
  });

  const renderScope = async (now: () => number) => {
    const channels = [{ id: 'a', label: 'LINK A', noise: 2, drift: 20 }];
    const model = new SyncModel(channels, { scenario: 'lost' }, now);
    await render(<template><EvaScope @model={{model}} /></template>);
    const trace = find('[data-sync-scope]')!;
    await waitUntil(() => trace.hasAttribute('d'));
    return { model, trace };
  };

  test('scope traces move as time advances', async function (assert) {
    const restoreMotion = preferReducedMotion(false);
    try {
      let now = 100;
      const { trace } = await renderScope(() => now);
      const first = trace.getAttribute('d');
      now += 5;
      await waitUntil(() => trace.getAttribute('d') !== first);
      assert.notStrictEqual(trace.getAttribute('d'), first);
    } finally {
      restoreMotion();
    }
  });

  test('scope traces hold still under reduced motion until the offsets change', async function (assert) {
    const restoreMotion = preferReducedMotion(true);
    try {
      let now = 100;
      const { model, trace } = await renderScope(() => now);
      const first = trace.getAttribute('d');
      now += 5;
      await twoFrames();
      assert.strictEqual(trace.getAttribute('d'), first);

      // +90° at full amplitude starts one half-height (72.5) above zero
      model.update({ scenario: 'lost', offsets: { a: 90 } });
      await waitUntil(() => startY(trace) === 55.5);
      assert.strictEqual(startY(trace), 55.5);
      const redrawn = trace.getAttribute('d');
      now += 5;
      await twoFrames();
      assert.strictEqual(trace.getAttribute('d'), redrawn);
    } finally {
      restoreMotion();
    }
  });

  test('the gallery phase plot draws each lead and endpoint at its signed offset', async function (assert) {
    const restoreMotion = preferReducedMotion(true);
    try {
      await render(<template><SyncDemos /></template>);
      const specimen = find('[data-component="phase-plot"]')!;
      const [plot, bare] = specimen.querySelectorAll('.eu-sync-phase');
      const leads = (svg: Element) => [
        ...svg.querySelectorAll('[data-sync-fan]'),
      ];
      await waitUntil(() =>
        leads(plot!).every((lead) => lead.hasAttribute('d')),
      );

      // The critical preset drifts to these degrees, each with up to 1.6° of
      // noise. The scale puts ±0 at x 243 and ±90° 227 either side of it.
      const assertAt = (svg: Element, degrees: number[], start: number) => {
        const ends = svg.querySelectorAll('[data-sync-end]');
        assert.strictEqual(leads(svg).length, degrees.length);
        degrees.forEach((deg, k) => {
          const d = leads(svg)[k]!.getAttribute('d')!;
          const [, from, x] = d.match(/^M(\d+) [\d.]+H\d+L([\d.]+) 226$/) ?? [];
          assert.strictEqual(Number(from), start, `lead ${k + 1} starts`);
          assert.true(
            Math.abs(Number(x) - (243 + (deg / 90) * 227)) <= 4.1,
            `lead ${k + 1} bends to ${deg}° (x ${x})`,
          );
          const end = ends[k] as SVGRectElement;
          assert.true(
            Math.abs(end.x.baseVal.value + 3.5 - Number(x)) <= 0.11,
            `endpoint ${k + 1} is centred on its lead`,
          );
        });
      };
      const states = () =>
        [...plot!.querySelectorAll('.eu-sync-fan-row')].map((row) =>
          row.getAttribute('data-state'),
        );

      assertAt(plot!, [9, -17, 47, -24, 36, 13], 84);
      assertAt(bare!, [9, -17, 47, -24, 36, 13], 16);
      assert.deepEqual(states(), [
        'lock',
        'drift',
        'out',
        'drift',
        'out',
        'lock',
      ]);

      const locked = [...specimen.querySelectorAll('button')].find(
        (button) => button.textContent?.trim() === 'LOCKED',
      )!;
      await click(locked);
      await waitUntil(() => states().every((state) => state === 'lock'));
      await twoFrames();
      assertAt(plot!, [0, 0, 0, 0, 0, 0], 84);
    } finally {
      restoreMotion();
    }
  });

  test('a mounted phase plot is recoloured by each theme', async function (assert) {
    const root = document.documentElement;
    const previousTheme = root.dataset['theme'];
    const channels = [
      { id: 'a', label: 'LINK A', noise: 0 },
      { id: 'b', label: 'LINK B', noise: 0 },
      { id: 'c', label: 'LINK C', noise: 0 },
    ];
    const offsets = { a: 4, b: -20, c: 45 };
    root.dataset['theme'] = 'eva-original';
    try {
      await render(
        <template>
          <EvaPhasePlot @channels={{channels}} @offsets={{offsets}} />
        </template>,
      );
      const plot = find('.eu-sync-phase')!;
      await waitUntil(() => plot.getAttribute('data-state') === 'out');
      const paint = (selector: string, property: 'fill' | 'stroke') =>
        getComputedStyle(plot.querySelector(selector)!)[property];
      const row = (state: string) => `.eu-sync-fan-row[data-state="${state}"]`;
      // the reference stylesheet's colours (fixtures/style/oracle/phase-plot.json):
      // axis, limit, band, lock / drift / out lead, out endpoint, label, number
      const original = [
        'rgb(240, 135, 36)',
        'rgba(94, 227, 155, 0.55)',
        'rgba(94, 227, 155, 0.1)',
        'rgb(243, 215, 106)',
        'rgb(240, 135, 36)',
        'rgb(227, 28, 24)',
        'rgb(227, 28, 24)',
        'rgb(244, 232, 220)',
        'rgba(244, 232, 220, 0.58)',
      ];
      for (const [theme, expected] of [
        ['eva-original', original],
        [
          'eva-modern',
          [
            'rgb(113, 113, 123)',
            'rgb(113, 113, 123)',
            'rgb(31, 31, 35)',
            'rgb(138, 115, 63)',
            'rgb(213, 180, 101)',
            'rgb(224, 54, 28)',
            'rgb(224, 54, 28)',
            'rgb(250, 250, 250)',
            'rgb(113, 113, 123)',
          ],
        ],
        [
          'eva-mono',
          [
            'rgb(95, 95, 95)',
            'rgb(95, 95, 95)',
            'rgb(26, 26, 26)',
            'rgb(95, 95, 95)',
            'rgb(180, 180, 180)',
            'rgb(255, 255, 255)',
            'rgb(255, 255, 255)',
            'rgb(255, 255, 255)',
            'rgb(95, 95, 95)',
          ],
        ],
        ['eva-original', original],
      ] as const) {
        root.dataset['theme'] = theme;
        assert.deepEqual(
          [
            paint('.eu-sync-axis', 'stroke'),
            paint('.eu-sync-limit', 'stroke'),
            paint('.eu-sync-band', 'fill'),
            paint(`${row('lock')} .eu-sync-fan`, 'stroke'),
            paint(`${row('drift')} .eu-sync-fan`, 'stroke'),
            paint(`${row('out')} .eu-sync-fan`, 'stroke'),
            paint(`${row('out')} .eu-sync-end`, 'fill'),
            paint(`${row('lock')} .eu-sync-lbl`, 'fill'),
            paint('.eu-sync-num:not([data-zero])', 'fill'),
          ],
          expected,
          theme,
        );
      }
      assert.strictEqual(find('.eu-sync-phase'), plot, 'never remounted');
    } finally {
      if (previousTheme === undefined) delete root.dataset['theme'];
      else root.dataset['theme'] = previousTheme;
    }
  });

  const renderPhasePlot = async (now: () => number) => {
    const channels = [{ id: 'a', label: 'LINK A', noise: 2, drift: 20 }];
    const model = new SyncModel(channels, { scenario: 'lost' }, now);
    await render(<template><EvaPhasePlot @model={{model}} /></template>);
    const lead = find('[data-sync-fan]')!;
    const end = find('[data-sync-end]')!;
    await waitUntil(() => lead.hasAttribute('d'));
    const geometry = () => [lead.getAttribute('d'), end.getAttribute('x')];
    return { model, geometry };
  };

  test('phase plot leads and endpoints move as time advances', async function (assert) {
    const restoreMotion = preferReducedMotion(false);
    try {
      let now = 100;
      const { geometry } = await renderPhasePlot(() => now);
      const [lead, end] = geometry();
      now += 1;
      await waitUntil(() => geometry()[0] !== lead);
      assert.notStrictEqual(geometry()[0], lead);
      assert.notStrictEqual(geometry()[1], end);
    } finally {
      restoreMotion();
    }
  });

  test('phase plot geometry holds still under reduced motion until the offsets change', async function (assert) {
    const restoreMotion = preferReducedMotion(true);
    try {
      let now = 100;
      const { model, geometry } = await renderPhasePlot(() => now);
      const first = geometry();
      now += 5;
      await twoFrames();
      assert.deepEqual(geometry(), first);

      // +45 of ±90 is three quarters of the way from x 16 to 470
      model.update({ scenario: 'lost', offsets: { a: 45 } });
      await waitUntil(() => geometry()[1] === '353.0');
      const redrawn = ['M84 38.0H150L356.5 226', '353.0'];
      assert.deepEqual(geometry(), redrawn);
      now += 5;
      await twoFrames();
      assert.deepEqual(geometry(), redrawn);
    } finally {
      restoreMotion();
    }
  });
});
