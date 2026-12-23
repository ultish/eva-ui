import { destroy } from '@ember/destroyable';
import { htmlSafe } from '@ember/template';
import {
  click,
  render,
  settled,
  triggerEvent,
  waitUntil,
} from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import {
  CONNECTORS_ORDER,
  CONNECTORS_SWEEP_MS,
  CONNECTORS_TOTAL,
  ConnectorsAutoplay,
  EvaConnectors,
  connectorsAutoplayFrame,
  connectorsPreset,
} from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const root = () => document.querySelector<HTMLElement>('.eu-cb')!;
const wrap = () => document.querySelector<HTMLElement>('.eu-cb-wrap')!;
const bar = (code: string) =>
  document.querySelector<HTMLButtonElement>(
    `.eu-cb-bar[aria-label^="${code} "]`,
  )!;
const pressed = () =>
  document.querySelectorAll('.eu-cb-bar[aria-pressed="true"]').length;

class Replay {
  @tracked key = 0;
}

class Seated {
  @tracked ids: string[] = [];
}

module('Integration | Component | connectors', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('the wall has 95 connectors and starts at the critical level', async function (assert) {
    await render(<template><EvaConnectors /></template>);
    assert.strictEqual(CONNECTORS_TOTAL, 95);
    assert.dom('.eu-cb-bar').exists({ count: 95 });
    assert.strictEqual(pressed(), 62);
    assert
      .dom(wrap())
      .hasAttribute('role', 'group')
      .hasAttribute('aria-label', 'Connector wall')
      .hasAttribute('tabindex', '0');
    assert
      .dom(root())
      .hasAttribute('data-seated', '62/95')
      .hasAttribute('data-phase', 'done')
      .hasAttribute('data-variant', 'slab');
    assert.strictEqual(CONNECTORS_SWEEP_MS, 2652);
    assert.dom(bar('R-0301')).hasAttribute('aria-label', 'R-0301 seated');
    assert.dom(bar('G22')).hasAttribute('aria-label', 'G22 severed');
  });

  test('the alert presets seat 95, 84, 62 and 32 connectors, right bank first to go', function (assert) {
    assert.deepEqual(
      (['standby', 'contact', 'critical', 'berserk'] as const).map(
        (l) => connectorsPreset(l).length,
      ),
      [95, 84, 62, 32],
    );
    assert.false(connectorsPreset('critical').includes('j0'));
    assert.true(connectorsPreset('contact').includes('j0'));
    assert.false(connectorsPreset('contact').includes('j8'));
    assert.strictEqual(CONNECTORS_ORDER.length, 95);
    assert.deepEqual(CONNECTORS_ORDER.slice(0, 2), ['a0', 'a1']);
    assert.strictEqual(CONNECTORS_ORDER.at(-1), 'k11');
  });

  test('each bar leans the way the drawing says: left columns fall, right columns rise, the middle row is flat', async function (assert) {
    await render(<template><EvaConnectors /></template>);
    const lean = (code: string) =>
      new DOMMatrix(getComputedStyle(bar(code)).transform).b;
    assert.true(
      Math.abs(lean('R-0301') - Math.tan((17.77 * Math.PI) / 180)) < 0.01,
      'R-0301 falls by 17.77deg',
    );
    assert.true(
      Math.abs(lean('E13') + Math.tan((17.77 * Math.PI) / 180)) < 0.01,
      'E13 rises by 17.77deg',
    );
    assert.strictEqual(lean('MTA-031'), 0);
    const first = bar('R-0301').getBoundingClientRect();
    const next = bar('R-0302').getBoundingClientRect();
    assert.true(
      next.top > first.top,
      'connectors in a column run top to bottom',
    );
  });

  test('a click seats or severs one connector and reports the new set', async function (assert) {
    const calls: string[][] = [];
    const record = (ids: string[]) => calls.push(ids);
    await render(
      <template><EvaConnectors @onValueChange={{record}} /></template>,
    );
    await click(bar('R-0301'));
    assert
      .dom(bar('R-0301'))
      .hasAria('pressed', 'false')
      .hasAttribute('data-engaged', 'false')
      .hasAttribute('data-flip');
    assert.dom(root()).hasAttribute('data-seated', '61/95');
    assert.strictEqual(calls.length, 1);
    assert.false(calls[0]!.includes('a0'));
    assert.strictEqual(calls[0]!.length, 61);
    await click(bar('G22'));
    assert.dom(bar('G22')).hasAria('pressed', 'true');
    assert.strictEqual(calls[1]!.length, 62);
    assert.true(calls[1]!.includes('j0'));
    assert.dom(bar('R-0302')).doesNotHaveAttribute('data-flip');
  });

  test('a controlled value wins, and an outside change flickers only what changed', async function (assert) {
    const state = new Seated();
    state.ids = ['a0', 'a1'];
    await render(<template><EvaConnectors @value={{state.ids}} /></template>);
    assert.strictEqual(pressed(), 2);
    await click(bar('R-0301'));
    assert.strictEqual(
      pressed(),
      2,
      'a controlled wall changes only when its owner says so',
    );
    state.ids = ['a0', 'a2'];
    await settled();
    assert
      .dom(bar('R-0303'))
      .hasAria('pressed', 'true')
      .hasAttribute('data-flip');
    assert
      .dom(bar('R-0302'))
      .hasAria('pressed', 'false')
      .hasAttribute('data-flip');
    assert.dom(bar('R-0301')).doesNotHaveAttribute('data-flip');
  });

  test('a read-only wall disables every connector', async function (assert) {
    await render(<template><EvaConnectors @interactive={{false}} /></template>);
    assert.dom('.eu-cb-bar:disabled').exists({ count: 95 });
    assert.dom('.eu-cb-bar:not(:disabled)').doesNotExist();
  });

  test('the sweep runs on mount, then hands over to clicks', async function (assert) {
    await render(<template><EvaConnectors @sweepOnMount={{true}} /></template>);
    assert.dom(root()).hasAttribute('data-phase', 'sweep');
    await waitUntil(() => root().dataset['phase'] === 'done', {
      timeout: CONNECTORS_SWEEP_MS + 1500,
    });
    assert.dom(root()).hasAttribute('data-phase', 'done');
  });

  test('changing sweepKey replays the sweep', async function (assert) {
    const state = new Replay();
    await render(
      <template><EvaConnectors @sweepKey={{state.key}} /></template>,
    );
    assert.dom(root()).hasAttribute('data-phase', 'done');
    state.key = 1;
    await settled();
    assert.dom(root()).hasAttribute('data-phase', 'sweep');
    assert.dom('.eu-cb-bar').exists({ count: 95 });
  });

  test('coupling splits each connector into a plug, a socket and a latch', async function (assert) {
    await render(<template><EvaConnectors @variant="coupling" /></template>);
    assert.dom(root()).hasAttribute('data-variant', 'coupling');
    assert.dom('.eu-cb-half[data-side="plug"]').exists({ count: 95 });
    assert.dom('.eu-cb-half[data-side="socket"]').exists({ count: 95 });
    assert.dom('.eu-cb-latch').exists({ count: 95 });
    assert
      .dom('.eu-cb-half[data-side="plug"] .eu-cb-tab')
      .exists({ count: 95 });
    assert.dom('.eu-cb-bar > .eu-cb-tab').doesNotExist();
  });

  test('the slab has one tab per connector and no halves', async function (assert) {
    await render(<template><EvaConnectors /></template>);
    assert.dom('.eu-cb-bar > .eu-cb-tab').exists({ count: 95 });
    assert.dom('.eu-cb-half').doesNotExist();
  });

  test('labels, traces, plate and absolute lines can each be dropped', async function (assert) {
    await render(<template><EvaConnectors /></template>);
    const all = document.querySelectorAll('.eu-cb-tx').length;
    const traces = document.querySelectorAll('.eu-cb-trace').length;
    const red = document.querySelectorAll(
      '.eu-cb-trace[data-tone="red"]',
    ).length;
    assert.strictEqual(red, 4);
    assert.dom('.eu-cb-plate').exists();
    assert.dom('.eu-cb-plate span').hasText('BORDER-LINE');
    assert.dom('.eu-cb-tx[data-kind="vert"]').exists({ count: 2 });
    assert.dom('.eu-cb-node').exists();

    await render(<template><EvaConnectors @labels="codes" /></template>);
    const codes = document.querySelectorAll('.eu-cb-tx').length;
    assert.true(codes < all);
    assert.true(codes > 0);
    assert.dom('.eu-cb-tx[data-kind="note"]').doesNotExist();
    assert.dom('.eu-cb-tx[data-kind="cap"]').doesNotExist();
    assert.dom('.eu-cb-tx[data-kind="num"]').exists();

    await render(<template><EvaConnectors @labels="none" /></template>);
    assert.dom('.eu-cb-tx').doesNotExist();

    await render(
      <template><EvaConnectors @absoluteLines={{false}} /></template>,
    );
    assert.dom('.eu-cb-trace[data-tone="red"]').doesNotExist();
    assert.strictEqual(
      document.querySelectorAll('.eu-cb-trace').length,
      traces - red,
    );
    assert.dom('.eu-cb-tx[data-kind="vert"]').doesNotExist();
    assert.dom('.eu-cb-tx[data-kind="cap"]').doesNotExist();

    await render(<template><EvaConnectors @traces={{false}} /></template>);
    assert.strictEqual(document.querySelectorAll('.eu-cb-trace').length, red);
    assert.dom('.eu-cb-node').doesNotExist();

    await render(<template><EvaConnectors @borderLine={{false}} /></template>);
    assert.dom('.eu-cb-plate').doesNotExist();
  });

  test('dragging the wall with a mouse scrolls it and is never a click', async function (assert) {
    await render(
      <template>
        <div style="width: 300px"><EvaConnectors /></div>
      </template>,
    );
    const w = wrap();
    assert.true(
      w.scrollWidth > w.clientWidth,
      'the track is wider than a narrow wrapper',
    );
    const target = bar('R-0301');
    await triggerEvent(w, 'pointerdown', {
      pointerType: 'mouse',
      button: 0,
      clientX: 200,
    });
    await triggerEvent(w, 'pointermove', {
      pointerType: 'mouse',
      clientX: 140,
    });
    assert.dom(w).hasAttribute('data-dragging');
    assert.strictEqual(w.scrollLeft, 60);
    await triggerEvent(w, 'pointerup', { pointerType: 'mouse' });
    assert.dom(w).doesNotHaveAttribute('data-dragging');
    await click(target);
    assert.dom(target).hasAria('pressed', 'true');
    await click(target);
    assert.dom(target).hasAria('pressed', 'false');
  });

  test('bars, wiring and plate stay attached to each other at every width', async function (assert) {
    for (const width of [380, 720, 1100, 1700]) {
      const sized = htmlSafe(`width: ${width}px`);
      await render(
        <template>
          <div style={{sized}}><EvaConnectors /></div>
        </template>,
      );
      const wall = document.querySelector<HTMLElement>('.eu-cb-wall')!;
      const unit = wall.offsetWidth / 1060;
      const near = (a: number, b: number) => Math.abs(a - b) <= 1;
      // E13 sits at x = 124, top 29 wall units; the wiring svg covers the wall
      assert.true(
        near(bar('E13').offsetLeft, 124 * unit),
        `left at ${width}px`,
      );
      assert.true(near(bar('E13').offsetTop, 29 * unit), `top at ${width}px`);
      // #ember-testing is scaled, so compare rects with rects
      const svg = document
        .querySelector('.eu-cb-wiring')!
        .getBoundingClientRect();
      const box = wall.getBoundingClientRect();
      assert.true(near(svg.width, box.width), `wiring width at ${width}px`);
      assert.true(near(svg.height, box.height), `wiring height at ${width}px`);
      const plate = document.querySelector<HTMLElement>('.eu-cb-plate')!;
      assert.true(
        near(plate.offsetWidth, 106 * unit),
        `plate width at ${width}px`,
      );
    }
  });

  test('a touch pointer never starts a drag', async function (assert) {
    await render(
      <template>
        <div style="width: 300px"><EvaConnectors /></div>
      </template>,
    );
    const w = wrap();
    await triggerEvent(w, 'pointerdown', {
      pointerType: 'touch',
      button: 0,
      clientX: 200,
    });
    await triggerEvent(w, 'pointermove', {
      pointerType: 'touch',
      clientX: 100,
    });
    assert.dom(w).doesNotHaveAttribute('data-dragging');
    assert.strictEqual(w.scrollLeft, 0);
  });

  test('autoplay severs left to right, rests, then seats left to right', function (assert) {
    const target = ['k11', 'a1', 'a0'];
    const opts = { stepMs: 60, holdMs: 120, severedHoldMs: 60 };
    const at = (tick: number) => connectorsAutoplayFrame(target, tick, opts);
    assert.deepEqual(at(0), ['a0', 'a1', 'k11'], 'sorted into wall order');
    assert.deepEqual(at(1), ['a0', 'a1', 'k11'], 'resting seated');
    assert.deepEqual(at(2), ['a1', 'k11']);
    assert.deepEqual(at(3), ['k11']);
    assert.deepEqual(at(5), [], 'resting severed');
    assert.deepEqual(at(6), ['a0']);
    assert.deepEqual(at(8), ['a0', 'a1', 'k11']);
    assert.deepEqual(at(9), ['a0', 'a1', 'k11'], 'loops');
    assert.deepEqual(
      connectorsAutoplayFrame(target, 3, { ...opts, running: false }),
      ['a0', 'a1', 'k11'],
    );
  });

  const fast = { stepMs: 5, holdMs: 10, severedHoldMs: 10 };
  const target = ['k11', 'a1', 'a0'];
  const full = ['a0', 'a1', 'k11'];
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** Whether any connector is severed at some point within the next second. */
  const severs = async (autoplay: ConnectorsAutoplay) => {
    for (let i = 0; i < 200; i++) {
      if (autoplay.seated.length < target.length) return true;
      await sleep(5);
    }
    return false;
  };

  test('autoplay built with running: false holds the target until running is set', async function (assert) {
    const owner = {};
    const autoplay = new ConnectorsAutoplay(owner, target, {
      ...fast,
      running: false,
    });
    assert.false(autoplay.running);
    for (let i = 0; i < 20; i++) {
      await sleep(10);
      assert.deepEqual(autoplay.seated, full);
    }

    autoplay.running = true;
    assert.true(await severs(autoplay), 'the loop runs');
    destroy(owner);
  });

  test('autoplay runs when the running option is omitted', async function (assert) {
    const owner = {};
    const autoplay = new ConnectorsAutoplay(owner, target, fast);
    assert.true(autoplay.running);
    assert.true(await severs(autoplay));
    destroy(owner);
  });
});
