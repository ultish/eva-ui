import { find, render, rerender, waitUntil } from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import { EvaWaveform } from 'eva-ember';
import { EvaSystemMap, EvaTopoMap, systemMapTriad } from 'eva-ember-topo';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
import { preferReducedMotion } from 'demo-app/tests/helpers/canvas';
import { holdIntersections } from 'demo-app/tests/helpers/intersections';

const SURFACE = {
  type: 'custom' as const,
  seed: 3,
  range: [0, 2000] as [number, number],
};

const nativeRaf = window.requestAnimationFrame.bind(window);
const frame = () => new Promise((r) => nativeRaf(() => r(null)));
async function frames(n: number) {
  for (let i = 0; i < n; i++) await frame();
}
/** Animation frames the page asks for over the next few. */
async function requested() {
  const raf = window.requestAnimationFrame.bind(window);
  let count = 0;
  window.requestAnimationFrame = (cb) => {
    count++;
    return raf(cb);
  };
  try {
    await frames(5);
  } finally {
    window.requestAnimationFrame = raf;
  }
  return count;
}

class State {
  @tracked yaw = 22;
  @tracked phase = 12;
}

/** The two instruments, each on its own engine: what they draw and how to change it. */
const INSTRUMENTS = [
  {
    name: 'topo map',
    observed: () => find('.eu-tm-stage')!,
    canvas: () => find('.eu-tm-canvas') as HTMLCanvasElement,
    change: (state: State) => (state.yaw += 40),
    still: async (state: State) => {
      await render(
        <template>
          <EvaTopoMap @surface={{SURFACE}} @yaw={{state.yaw}} @height={{240}} />
        </template>,
      );
      await waitUntil(() => find('canvas[data-painted]'), { timeout: 4000 });
    },
    moving: async () => {
      await render(
        <template>
          <EvaTopoMap
            @surface={{SURFACE}}
            @autoRotate={{true}}
            @height={{240}}
          />
        </template>,
      );
      await waitUntil(() => find('canvas[data-painted]'), { timeout: 4000 });
    },
  },
  {
    name: 'canvas loop (waveform)',
    observed: () => find('.eu-wf canvas')!.parentElement!,
    canvas: () => find('.eu-wf canvas') as HTMLCanvasElement,
    change: (state: State) => (state.phase = -31),
    still: async (state: State) => {
      await render(
        <template>
          <div style="width: 600px; height: 240px"><EvaWaveform
              @paused={{true}}
              @phase={{state.phase}}
            /></div>
        </template>,
      );
    },
    moving: async () => {
      await render(
        <template>
          <div style="width: 600px; height: 240px"><EvaWaveform /></div>
        </template>,
      );
    },
  },
];

module('Integration | visibility batch', function (hooks) {
  setupRenderingTest(hooks);

  let intersections: ReturnType<typeof holdIntersections>;
  let restoreMotion: () => void;
  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
    intersections = holdIntersections();
    restoreMotion = preferReducedMotion(false);
  });
  hooks.afterEach(() => {
    intersections.restore();
    restoreMotion();
    delete document.documentElement.dataset['theme'];
  });

  for (const { name, observed, canvas, change, still, moving } of INSTRUMENTS) {
    test(`${name}: [hidden, visible] in one batch leaves it painting changes`, async function (assert) {
      const state = new State();
      await still(state);
      await frames(20);
      intersections.deliver(observed(), false, true);
      await frames(3);
      const before = canvas().toDataURL();
      change(state);
      await rerender();
      await frames(20);
      assert.notStrictEqual(
        canvas().toDataURL(),
        before,
        'the change was painted',
      );
    });

    test(`${name}: [visible, hidden] in one batch stops it`, async function (assert) {
      await moving();
      assert.true((await requested()) > 0, 'running while on screen');
      intersections.deliver(observed(), true, false);
      await frames(2);
      assert.strictEqual(await requested(), 0, 'no frame is requested');
      intersections.deliver(observed(), true);
      assert.true((await requested()) > 0, 'running again on return');
    });

    test(`${name}: [visible, hidden] in one batch leaves a still one unpainted`, async function (assert) {
      const state = new State();
      await still(state);
      await frames(20);
      intersections.deliver(observed(), true, false);
      const before = canvas().toDataURL();
      change(state);
      await rerender();
      assert.strictEqual(await requested(), 0, 'the change requests no frame');
      assert.strictEqual(canvas().toDataURL(), before, 'and is not painted');
    });
  }

  test('system map: [visible, hidden] in one batch stops its clock', async function (assert) {
    const data = systemMapTriad('contact');
    await render(
      <template>
        <EvaSystemMap
          @nodes={{data.nodes}}
          @links={{data.links}}
          @center={{data.center}}
        />
      </template>,
    );
    const map = find('.eu-sysmap')!;
    intersections.deliver(map, true);
    assert.true((await requested()) > 0, 'running while on screen');
    intersections.deliver(map, true, false);
    await frames(2);
    assert.strictEqual(await requested(), 0, 'no frame is requested');
  });
});
