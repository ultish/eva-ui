import { tracked } from '@glimmer/tracking';
import { click, find, findAll, render, settled, triggerEvent, waitUntil } from '@ember/test-helpers';
import { EvaTopoMap, type EvaTopoMarker } from 'eva-ember-topo';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
import TopoMapDemo from 'demo-app/components/topo-map-demo.gts';

const MARKERS: EvaTopoMarker[] = [
  { id: 'a', label: 'ALPHA', detail: 'first site', x: -0.3, z: 0.2, tone: 'red', altitude: 100 },
  { id: 'b', label: 'BRAVO', x: 0.4, z: -0.2, tone: 'mint' },
];
const hdr = { title: 'TOPOLOGY', subtitle: 'SECTOR 07' };
const SURFACE = { type: 'custom' as const, seed: 3, range: [0, 2000] as [number, number] };

const nativeRaf = window.requestAnimationFrame.bind(window);
const frame = () => new Promise((r) => nativeRaf(() => r(null)));
const canvasOf = () => find('.eu-tm-canvas') as HTMLCanvasElement;

class State {
  @tracked markers: EvaTopoMarker[] = MARKERS;
  @tracked yaw = 22;
  @tracked width = 'width: 700px';
  @tracked show = true;
}

const telemetry = () => find('.eu-tm-telemetry span')!.textContent!.trim();
/** Frames until the easing camera stops moving. */
async function settledCamera() {
  let last = '';
  let same = 0;
  while (same < 15) {
    await frame();
    same = telemetry() === last ? same + 1 : 0;
    last = telemetry();
  }
  return last;
}
/** Orbit with a real pointer gesture; synthetic pointers cannot be captured. */
async function orbit(dx: number, dy: number) {
  const stage = find('.eu-tm-stage') as HTMLElement;
  stage.setPointerCapture = () => {};
  stage.hasPointerCapture = () => false;
  await triggerEvent(stage, 'pointerdown', { button: 0, pointerId: 1, clientX: 200, clientY: 100 });
  await triggerEvent(stage, 'pointermove', { pointerId: 1, clientX: 200 + dx, clientY: 100 + dy });
  await triggerEvent(stage, 'pointerup', { button: 0, pointerId: 1 });
}
const viewButton = (name: string) =>
  findAll('.eu-tm-view-btn').find((b) => b.textContent!.trim() === name)!;
const ticks = () => findAll('.eu-tm-ruler-val').map((t) => t.textContent!.trim());

module('Integration | Component | topo map', function (hooks) {
  setupRenderingTest(hooks);
  hooks.afterEach(() => {
    document.documentElement.dataset.theme = 'eva-original';
  });

  test('view buttons are a pressed-state group and report the choice', async function (assert) {
    const picked: string[] = [];
    const onViewChange = (v: string) => picked.push(v);
    await render(
      <template>
        <EvaTopoMap @surface={{SURFACE}} @markers={{MARKERS}} @onViewChange={{onViewChange}} />
      </template>,
    );
    const pressed = () =>
      findAll('.eu-tm-view-btn[aria-pressed="true"]').map((b) => b.textContent!.trim());
    assert.deepEqual(pressed(), ['3D']);
    const top = findAll('.eu-tm-view-btn').find((b) => b.textContent!.trim() === 'TOP')!;
    await click(top);
    assert.deepEqual(picked, ['top']);
    assert.deepEqual(pressed(), ['TOP'], 'uncontrolled view follows the click');
    assert.dom('.eu-tm').hasAttribute('role', 'region');
  });

  test('a marker opens its callout on hover and pins on click', async function (assert) {
    await render(
      <template>
        <EvaTopoMap @surface={{SURFACE}} @markers={{MARKERS}} @height={{360}} />
      </template>,
    );
    assert.dom('.eu-tm-hotspot').exists({ count: 2 });
    assert.dom('.eu-tm-callout-name').doesNotExist('nothing is displayed before a hover');
    const alpha = find('.eu-tm-hotspot')!;
    assert.true(alpha.getAttribute('aria-label')!.startsWith('ALPHA, coordinates -0.30, 0.20'));
    await triggerEvent(alpha, 'pointerenter');
    assert.dom('.eu-tm-callout-name').hasText('ALPHA');
    assert.dom('.eu-tm-callout-detail').hasText('first site');
    assert.dom('.eu-tm-callout-meta').includesText('GRID -0.30, +0.20 · VAL');
    assert.dom('.eu-tm-callout-tag').doesNotExist();
    await click(alpha);
    assert.dom(alpha).hasAttribute('aria-pressed', 'true');
    assert.dom('.eu-tm-callout-tag').hasText('PINNED');
    await triggerEvent(alpha, 'pointerleave');
    assert.dom('.eu-tm-callout-name').hasText('ALPHA', 'the pin keeps the callout');
    await click(alpha);
    assert.dom(alpha).hasAttribute('aria-pressed', 'false');
    assert.dom('.eu-tm-callout-name').doesNotExist();
  });

  test('the canvas skin comes from the theme tokens and follows a theme change', async function (assert) {
    document.documentElement.dataset.theme = 'eva-original';
    await render(<template><EvaTopoMap @surface={{SURFACE}} @height={{240}} /></template>);
    await waitUntil(() => canvasOf().dataset['skin'], { timeout: 4000 });
    assert.strictEqual(canvasOf().dataset['skin'], '#020503', 'Original bed');
    document.documentElement.dataset.theme = 'eva-modern';
    await waitUntil(() => canvasOf().dataset['skin'] === '#121215', { timeout: 4000 });
    assert.strictEqual(canvasOf().dataset['skin'], '#121215', 'Modern bed');
    document.documentElement.dataset.theme = 'eva-mono';
    await waitUntil(() => canvasOf().dataset['skin'] === '#121212', { timeout: 4000 });
    assert.strictEqual(canvasOf().dataset['skin'], '#121212', 'Mono bed');
  });

  test('leaving the page stops the animation loop and loses the WebGL context', async function (assert) {
    const raf = window.requestAnimationFrame;
    let scheduled = 0;
    let counting = false;
    window.requestAnimationFrame = (cb) => {
      if (counting) scheduled++;
      return raf.call(window, cb);
    };
    try {
      await render(
        <template>
          <EvaTopoMap @surface={{SURFACE}} @autoRotate={{true}} @height={{240}} />
        </template>,
      );
      const canvas = canvasOf();
      await waitUntil(() => canvas.dataset['skin'], { timeout: 4000 });
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        assert.ok(true, 'reduced motion: no loop to stop');
      }
      const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
      assert.ok(gl, 'the map drew with WebGL');
      assert.false(gl!.isContextLost(), 'context is live while mounted');
      await render(<template>{{! left the page }}</template>);
      await settled();
      await frame();
      counting = true;
      await frame();
      await frame();
      await frame();
      counting = false;
      assert.strictEqual(scheduled, 0, 'no frame is requested after the map is gone');
      assert.true(gl!.isContextLost(), 'the WebGL context was released');
    } finally {
      window.requestAnimationFrame = raf;
    }
  });

  for (const [theme, title] of [
    ['eva-original', { size: '15px', line: '16.5px' }],
    ['eva-modern', { size: '14px', line: '20px' }],
    ['eva-mono', { size: '14px', line: '20px' }],
  ] as const) {
    test(`${theme}: header type matches the live page`, async function (assert) {
      document.documentElement.dataset.theme = theme;
      await render(
        <template>
          <EvaTopoMap @surface={{SURFACE}} @header={{hdr}} @height={{200}} />
        </template>,
      );
      const root = getComputedStyle(find('.eu-tm')!);
      assert.strictEqual(root.fontSize, '14px');
      assert.strictEqual(root.lineHeight, '20px');
      const t = getComputedStyle(find('.eu-tm-title')!);
      assert.strictEqual(t.fontSize, title.size);
      assert.strictEqual(t.lineHeight, title.line);
      const family = (el: Element) => getComputedStyle(el).fontFamily;
      if (theme !== 'eva-original') {
        assert.strictEqual(family(find('.eu-tm-sub')!), family(find('.eu-tm')!), 'sub inherits the sans family');
        assert.strictEqual(family(find('.eu-tm-view-btn')!), family(find('.eu-tm')!), 'buttons inherit the sans family');
      }
    });
  }

  test('only a headerless map with controls keeps the ruler clear of the top-right buttons', async function (assert) {
    await render(
      <template>
        <EvaTopoMap @surface={{SURFACE}} @header={{hdr}} @elevationRuler={{true}} @height={{460}} />
      </template>,
    );
    assert.dom('.eu-tm-hud').doesNotHaveAttribute('data-has-top-right');
    assert.notStrictEqual(getComputedStyle(find('.eu-tm-ruler')!).top, '56px');
    await render(<template><EvaTopoMap @surface={{SURFACE}} @elevationRuler={{true}} @height={{460}} /></template>);
    assert.dom('.eu-tm-hud').hasAttribute('data-has-top-right');
    assert.strictEqual(getComputedStyle(find('.eu-tm-ruler')!).top, '56px');
    await render(<template><EvaTopoMap @surface={{SURFACE}} @controls={{false}} /></template>);
    assert.dom('.eu-tm-hud').doesNotHaveAttribute('data-has-top-right');
  });

  test('the orbited camera survives a resize and new data, and follows view and yaw', async function (assert) {
    const state = new State();
    await render(
      <template>
        <div style={{state.width}}>
          <EvaTopoMap @surface={{SURFACE}} @markers={{state.markers}} @yaw={{state.yaw}} @telemetry={{true}} @height={{300}} />
        </div>
      </template>,
    );
    assert.strictEqual(await settledCamera(), 'AZM 022° · ELV 38°');
    await orbit(-100, 100);
    const moved = await settledCamera();
    assert.notStrictEqual(moved, 'AZM 022° · ELV 38°', 'the drag orbited');

    state.width = 'width: 360px';
    await settled();
    assert.strictEqual(await settledCamera(), moved, 'resize keeps the orbit');

    state.markers = [...MARKERS];
    await settled();
    assert.strictEqual(await settledCamera(), moved, 'new markers keep the orbit');

    state.yaw = 90;
    await settled();
    assert.strictEqual(await settledCamera(), 'AZM 090° · ELV 38°', 'a new yaw re-frames');

    await click(viewButton('TOP'));
    assert.true((await settledCamera()).startsWith('AZM 000°'), 'a view change re-frames');
  });

  test('ctrl+scroll is taken only by an interactive map', async function (assert) {
    const taken = () => {
      const e = new WheelEvent('wheel', { ctrlKey: true, deltaY: 100, bubbles: true, cancelable: true });
      find('.eu-tm-stage')!.dispatchEvent(e);
      return e.defaultPrevented;
    };
    await render(<template><EvaTopoMap @surface={{SURFACE}} @height={{240}} /></template>);
    assert.true(taken(), 'interactive: zooms instead of the page');
    await render(<template><EvaTopoMap @surface={{SURFACE}} @interactive={{false}} @height={{240}} /></template>);
    assert.false(taken(), 'not interactive: the page keeps the scroll');
  });

  test('a readout at zero progress keeps its bar', async function (assert) {
    const readouts = [
      { label: 'ALT', value: '0M', progress: 0 },
      { label: 'ID', value: 'X' },
    ];
    await render(<template><EvaTopoMap @surface={{SURFACE}} @readouts={{readouts}} @height={{240}} /></template>);
    const rows = findAll('.eu-tm-readout-row');
    assert.dom('.eu-tm-readout-bar', rows[0]).exists();
    assert.dom('.eu-tm-readout-bar', rows[1]).doesNotExist();
  });

  test('the local matrix shows its high northeast and low southwest elevations', async function (assert) {
    await render(<template><div style="width: 342px"><TopoMapDemo /></div></template>);
    const matrix = find('[aria-label="Local elevation matrix"]');
    assert.ok(matrix, 'the gallery offers a local matrix');
    if (!matrix) return;

    assert.deepEqual(
      Array.from(matrix.querySelectorAll('.eu-tm-ruler-val'), (tick) => tick.textContent!.trim()),
      ['+1,400M', '+1,000M', '+600M', '+200M', '-200M'],
    );
    await waitUntil(() => matrix.querySelector('canvas[data-painted]'));
    for (const [label, sample, direction] of [
      ['NORTHEAST HIGH', 'GRID +0.25, -0.25 · VAL 1,400M', 1],
      ['SOUTHWEST LOW', 'GRID -0.25, +0.25 · VAL -200M', -1],
    ] as const) {
      const marker = Array.from(matrix.querySelectorAll('.eu-tm-hotspot')).find(
        (button) => button.getAttribute('aria-label')?.startsWith(label),
      )!;
      const box = marker.getBoundingClientRect();
      const stage = matrix.querySelector('.eu-tm-stage')!.getBoundingClientRect();
      const dx = box.x + box.width / 2 - (stage.x + stage.width / 2);
      const dy = box.y + box.height / 2 - (stage.y + stage.height / 2);
      assert.true(direction * dx > 0 && Math.abs(dx) < stage.width / 2, `${label} is in the correct column`);
      assert.true(direction * dy < 0 && Math.abs(dy) < stage.height / 2, `${label} is in the correct row`);
      await click(marker);
      assert.dom('.eu-tm-callout-meta', matrix).hasText(sample);
    }
  });

  test('a flat map scales its ruler to the marker altitudes', async function (assert) {
    const high = [{ id: 'h', label: 'HIGH', altitude: 1000 }];
    const range: [number, number] = [0, 200];
    await render(<template><EvaTopoMap @surface="flat" @markers={{high}} @elevationRuler={{true}} /></template>);
    assert.strictEqual(ticks()[0], '+1,400M');
    await render(<template><EvaTopoMap @surface="flat" @elevationRuler={{true}} /></template>);
    assert.strictEqual(ticks()[0], '+500M');
    await render(
      <template>
        <EvaTopoMap @surface="flat" @markers={{high}} @elevationRange={{range}} @elevationRuler={{true}} />
      </template>,
    );
    assert.strictEqual(ticks()[0], '+200M');
  });

  const TONES = ['amber', 'red', 'blue', 'yellow', 'mint'] as const;
  const toneReadouts = TONES.map((tone) => ({ label: tone, value: '1', progress: 0.5, tone }));
  const toneMarkers: EvaTopoMarker[] = TONES.map((tone) => ({ id: tone, label: tone, tone }));
  // eva-original: amber and blue are Eva's accent and blue, mint its mint, red its alert.
  const ORIGINAL = {
    amber: 'rgb(240, 135, 36)',
    red: 'rgb(227, 28, 24)',
    blue: 'rgb(76, 150, 255)',
    yellow: 'rgb(245, 200, 46)',
    mint: 'rgb(94, 227, 155)',
  };
  const MODERN = {
    amber: 'rgb(213, 180, 101)',
    red: 'rgb(232, 65, 37)',
    blue: 'rgb(110, 126, 224)',
    yellow: 'rgb(232, 196, 74)',
    mint: 'rgb(152, 166, 240)',
  };
  const all = (colour: string) => Object.fromEntries(TONES.map((t) => [t, colour])) as typeof ORIGINAL;

  for (const { theme, value, bar, tag, ink } of [
    { theme: 'eva-original', value: ORIGINAL, bar: ORIGINAL, tag: ORIGINAL, ink: 'rgb(6, 4, 5)' },
    // Modern and Mono override every tone, as the live page does.
    { theme: 'eva-modern', value: all('rgb(213, 180, 101)'), bar: all('rgb(213, 180, 101)'), tag: MODERN, ink: 'rgb(18, 18, 21)' },
    { theme: 'eva-mono', value: all('rgb(244, 244, 245)'), bar: all('rgb(229, 229, 229)'), tag: all('rgb(255, 255, 255)'), ink: 'rgb(18, 18, 18)' },
  ]) {
    test(`${theme}: toned readouts and PINNED tags have the live page's colours`, async function (assert) {
      document.documentElement.dataset.theme = theme;
      await render(
        <template>
          <EvaTopoMap @surface={{SURFACE}} @markers={{toneMarkers}} @readouts={{toneReadouts}} @height={{300}} />
        </template>,
      );
      for (const [i, tone] of TONES.entries()) {
        const row = findAll('.eu-tm-readout-row')[i]!;
        assert.strictEqual(getComputedStyle(row.querySelector('.eu-tm-readout-v')!).color, value[tone], `${tone} value`);
        assert.strictEqual(getComputedStyle(row.querySelector('.eu-tm-readout-bar > i')!).backgroundColor, bar[tone], `${tone} bar`);
        await click(findAll('.eu-tm-hotspot')[i]!);
        const pinned = getComputedStyle(find('.eu-tm-callout-tag')!);
        assert.strictEqual(pinned.backgroundColor, tag[tone], `${tone} tag`);
        assert.strictEqual(pinned.color, ink, `${tone} tag ink`);
      }
    });
  }

  test('new marker data keeps the focused hotspot and its focus', async function (assert) {
    const state = new State();
    await render(<template><EvaTopoMap @surface={{SURFACE}} @markers={{state.markers}} @height={{300}} /></template>);
    const button = find('.eu-tm-hotspot') as HTMLButtonElement;
    button.focus();
    await settled();
    state.markers = MARKERS.map((m) => ({ ...m, detail: 'updated' }));
    await settled();
    assert.strictEqual(find('.eu-tm-hotspot'), button, 'same button');
    assert.strictEqual(document.activeElement, button, 'still focused');
    assert.dom('.eu-tm-callout-detail').hasText('updated');
  });

  for (const [how, change] of [
    ['filtered out', (s: State) => (s.markers = MARKERS.slice(1))],
    ['hidden by @showMarkers', (s: State) => (s.show = false)],
  ] as const) {
    test(`a focused hotspot can be ${how}`, async function (assert) {
      const state = new State();
      await render(
        <template>
          <EvaTopoMap @surface={{SURFACE}} @markers={{state.markers}} @showMarkers={{state.show}} @height={{300}} />
        </template>,
      );
      (find('.eu-tm-hotspot') as HTMLButtonElement).focus();
      await settled();
      assert.dom('.eu-tm-callout-name').hasText('ALPHA');
      change(state);
      await settled();
      assert.dom('.eu-tm-callout-name').doesNotExist('nothing is left displayed');
      state.markers = [...MARKERS];
      state.show = true;
      await settled();
      assert.dom('.eu-tm-callout-name').doesNotExist('the returning marker is not still hovered');
    });
  }

  test('its buttons take a tap without double-tap zoom or a tap flash', async function (assert) {
    const check = (selector: string) => {
      const found = findAll(selector);
      assert.ok(found.length, `${selector} is on the page`);
      for (const el of found) {
        const style = getComputedStyle(el);
        assert.strictEqual(style.touchAction, 'manipulation', `${selector} touch-action`);
        assert.strictEqual(style.getPropertyValue('-webkit-tap-highlight-color'), 'rgba(0, 0, 0, 0)', `${selector} tap highlight`);
      }
    };
    await render(<template><EvaTopoMap @surface={{SURFACE}} @markers={{MARKERS}} @header={{hdr}} @height={{300}} /></template>);
    check('.eu-tm-views .eu-tm-view-btn');
    check('.eu-tm-hotspot');
    await render(<template><EvaTopoMap @surface={{SURFACE}} @height={{300}} /></template>);
    check('.eu-tm-floating-views .eu-tm-view-btn');
  });
});
