import {
  click,
  find,
  findAll,
  render,
  settled,
  triggerKeyEvent,
} from '@ember/test-helpers';
import { EvaCountdown, EvaCountdownDigits } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const reading = () => find('svg')!.getAttribute('aria-label');

/** The lit segments of each character, as a-g of a seven segment display. */
const lit = () =>
  [...findAll('svg > g > g')].map((glyph) =>
    [...glyph.querySelectorAll('polygon')]
      .map((segment, i) =>
        segment.classList.contains('eu-7seg-on') ? 'abcdefg'[i] : '',
      )
      .join(''),
  );

const lamp = (label: string) =>
  findAll('[role="radio"]').find(
    (el) => el.textContent?.trim() === label,
  ) as HTMLElement;

const power = (label: string) =>
  findAll('button.eu-cd-power-box').find((el) =>
    el.textContent?.includes(label),
  ) as HTMLElement;

module('Integration | Component | countdown', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  // Time is driven by hand: one tick is one 50 ms step of the countdown.
  let ticks: Map<number, () => void>;
  let real: Pick<typeof window, 'setInterval' | 'clearInterval'>;

  hooks.beforeEach(function () {
    ticks = new Map();
    let id = 0;
    real = {
      setInterval: window.setInterval.bind(window),
      clearInterval: window.clearInterval.bind(window),
    };
    window.setInterval = ((fn: () => void, ms: number) => {
      if (ms !== 50) throw new Error(`unexpected interval ${ms}`);
      ticks.set(++id, fn);
      return id;
    }) as typeof window.setInterval;
    window.clearInterval = ((id: number) => {
      ticks.delete(id);
    }) as typeof window.clearInterval;
  });

  hooks.afterEach(function () {
    Object.assign(window, real);
  });

  async function run(count: number) {
    for (let i = 0; i < count; i++) ticks.forEach((tick) => tick());
    await settled();
  }

  test('the digits light the segments of the time they are given', async function (assert) {
    await render(
      <template>
        <EvaCountdownDigits @mins="1" @secs="80" @centis="47" />
      </template>,
    );
    assert.strictEqual(reading(), '1:80.47');
    assert.deepEqual(
      lit(),
      ['bc', '', 'abcdefg', 'abcdef', '', 'bcfg', 'abc'],
      'two of the seven glyphs are colons, drawn as dots',
    );
    assert.dom('circle').exists({ count: 4 });
  });

  test('each tempo drains at its own rate', async function (assert) {
    await render(<template><EvaCountdown @seconds={{100}} /></template>);
    assert.strictEqual(reading(), '1:40.00');
    assert.dom(lamp('RACING')).hasAria('checked', 'true');

    // 20 ticks are one second of wall clock
    for (const [tempo, expected] of [
      ['RACING', '1:38.60'],
      ['NORMAL', '1:37.60'],
      ['SLOW', '1:37.15'],
      ['DANGER', '1:34.35'],
      ['STOP', '1:34.35'],
    ] as const) {
      await click(lamp(tempo));
      assert.dom(lamp(tempo)).hasAria('checked', 'true');
      assert.dom('[aria-checked="true"]').exists({ count: 1 });
      await run(20);
      assert.strictEqual(reading(), expected, tempo);
    }
  });

  test('the lamps are one radio group: one tab stop, arrows select and wrap', async function (assert) {
    await render(<template><EvaCountdown @seconds={{100}} /></template>);
    const stops = () =>
      findAll('[role="radio"]')
        .filter((el) => (el as HTMLElement).tabIndex === 0)
        .map((el) => el.textContent?.trim());
    assert.deepEqual(stops(), ['RACING']);

    lamp('RACING').focus();
    for (const [key, expected] of [
      ['ArrowRight', 'DANGER'],
      ['ArrowRight', 'STOP'],
      ['ArrowLeft', 'DANGER'],
      ['ArrowDown', 'STOP'],
      ['ArrowUp', 'DANGER'],
      ['ArrowUp', 'RACING'],
    ] as const) {
      await triggerKeyEvent(document.activeElement!, 'keydown', key);
      assert.dom(lamp(expected)).isFocused(`${key} to ${expected}`);
      assert.dom(lamp(expected)).hasAria('checked', 'true');
      assert.dom('[aria-checked="true"]').exists({ count: 1 });
      assert.deepEqual(stops(), [expected]);
    }

    await run(20);
    assert.strictEqual(reading(), '1:38.60', 'the clock follows the keys');
  });

  test('lamps and power switches fade their colours as they change', async function (assert) {
    await render(<template><EvaCountdown /></template>);
    for (const el of [lamp('STOP'), power('EXTERNAL')]) {
      const style = getComputedStyle(el);
      assert.strictEqual(
        style.transitionProperty,
        'background-color, border-color, color, scale',
      );
      assert.strictEqual(
        style.transitionDuration,
        '0.12s, 0.12s, 0.12s, 0.12s',
      );
    }
  });

  test('external power recharges up to 5:40, internal power drains again', async function (assert) {
    await render(
      <template><EvaCountdown @seconds={{330}} @tempo="normal" /></template>,
    );
    assert.dom('.eu-countdown-chassis').hasAttribute('data-power', 'internal');
    assert.dom(power('INTERNAL')).hasAttribute('data-lit', 'true');

    await click(power('EXTERNAL'));
    assert.dom('.eu-countdown-chassis').hasAttribute('data-power', 'external');
    assert.dom(power('EXTERNAL')).hasAttribute('data-lit', 'true');
    assert.dom(power('INTERNAL')).hasAttribute('data-lit', 'false');
    await run(20);
    assert.strictEqual(reading(), '5:37.00');
    await run(20);
    assert.strictEqual(reading(), '5:40.00', 'capped');

    await click(power('INTERNAL'));
    await run(20);
    assert.strictEqual(reading(), '5:39.00');
  });

  test('running out starts again from 4:59.99', async function (assert) {
    await render(
      <template><EvaCountdown @seconds={{0.1}} @tempo="normal" /></template>,
    );
    await run(1);
    assert.strictEqual(reading(), '0:00.05');
    await run(1);
    assert.strictEqual(reading(), '4:59.99');
  });

  test('the clock stops when the countdown leaves the page', async function (assert) {
    await render(<template><EvaCountdown /></template>);
    assert.strictEqual(ticks.size, 1);
    await render(<template></template>);
    assert.strictEqual(ticks.size, 0);
  });
});
