import { settled } from '@ember/test-helpers';
import { htmlSafe } from '@ember/template';
import { render, waitUntil } from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import { rerender } from '@ember/test-helpers';
import { EvaHexField, EvaWaveform } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
import {
  ground,
  moves,
  pixel,
  preferReducedMotion,
} from 'demo-app/tests/helpers/canvas';

const canvas = () =>
  document.querySelector<HTMLCanvasElement>('.eu-wf canvas')!;
const text = (selector: string) =>
  document.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
// the top rail is filled from y = 22; its colour at mid width
const rail = () => pixel(canvas(), 300, 22);

class State {
  @tracked phase = 12;
}

module('Integration | waveform', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('bare, it is only the plot', async function (assert) {
    await render(<template><EvaWaveform /></template>);
    assert.dom('.eu-wf').doesNotHaveAttribute('data-chrome');
    assert.dom('.eu-wf-head').doesNotExist();
    assert.dom('.eu-wf-legend').doesNotExist();
    assert
      .dom('canvas')
      .hasAttribute('role', 'img')
      .hasAttribute('aria-label', 'Live dual-phase waveform');
  });

  test('title, readout and legend make a card that alerts past tolerance', async function (assert) {
    const state = new State();
    await render(
      <template>
        <EvaWaveform
          @phase={{state.phase}}
          @title="KESTREL-04"
          @subtitle="Phase alignment"
          @readout={{true}}
          @legend={{true}}
        />
      </template>,
    );
    assert.dom('.eu-wf').hasAttribute('data-chrome');
    assert.dom('.eu-wf').doesNotHaveAttribute('data-alert');
    assert.strictEqual(text('.eu-wf-readout'), 'PHASE +12');
    assert.strictEqual(text('.eu-wf-legend'), 'SIGNAL OFFSET CARRIER');
    assert
      .dom('canvas')
      .hasAttribute('aria-label', 'KESTREL-04: live waveform');

    state.phase = -31;
    await rerender();
    assert.dom('.eu-wf').hasAttribute('data-alert');
    assert.strictEqual(text('.eu-wf-readout'), 'PHASE -31');
  });

  test('a still canvas is repainted from tokens when the theme changes', async function (assert) {
    await render(
      <template>
        <div style="width: 600px; height: 240px">
          <EvaWaveform @paused={{true}} />
        </div>
      </template>,
    );
    await waitUntil(() => rail() === '244,232,220,255');
    assert.strictEqual(rail(), '244,232,220,255', 'original rail');
    assert.strictEqual(ground(canvas()), '6,4,5,255', 'original ground');
    for (const [theme, colour] of [
      ['eva-modern', '140,40,16,255'],
      ['eva-mono', '106,106,106,255'],
    ] as const) {
      document.documentElement.dataset['theme'] = theme;
      await waitUntil(() => rail() === colour);
      assert.strictEqual(rail(), colour, `${theme} rail`);
      assert.strictEqual(ground(canvas()), '0,0,0,0', `${theme} ground`);
    }
  });

  test('@colors wins over the theme', async function (assert) {
    const colors = { rail: 'rgb(1, 2, 3)' };
    await render(
      <template>
        <div style="width: 600px; height: 240px">
          <EvaWaveform @paused={{true}} @colors={{colors}} />
        </div>
      </template>,
    );
    await waitUntil(() => rail() === '1,2,3,255');
    assert.strictEqual(rail(), '1,2,3,255');
  });
  test('a style attribute adds to the @colors variables and wins where both set one', async function (assert) {
    class Caller {
      @tracked style = htmlSafe('margin-top: 7px; --wf-grid: rgb(9, 9, 9)');
      @tracked colors = { rail: 'rgb(1, 2, 3)', grid: 'rgb(4, 5, 6)' };
    }
    const caller = new Caller();
    await render(
      <template>
        <div style="width: 600px; height: 240px">
          <EvaWaveform
            @paused={{true}}
            @colors={{caller.colors}}
            style={{caller.style}}
          />
        </div>
      </template>,
    );
    const root = document.querySelector<HTMLElement>('.eu-wf')!;
    const value = (name: string) => root.style.getPropertyValue(name);
    await waitUntil(() => rail() === '1,2,3,255');
    assert.strictEqual(value('--wf-rail'), 'rgb(1, 2, 3)');
    assert.strictEqual(value('--wf-grid'), 'rgb(9, 9, 9)', 'caller wins');
    assert.strictEqual(value('margin-top'), '7px');

    // the caller's style changes
    caller.style = htmlSafe('margin-top: 9px');
    await settled();
    assert.strictEqual(value('margin-top'), '9px');
    assert.strictEqual(value('--wf-rail'), 'rgb(1, 2, 3)');
    assert.strictEqual(value('--wf-grid'), 'rgb(4, 5, 6)');

    // the colours change
    caller.colors = { rail: 'rgb(7, 8, 9)', grid: 'rgb(4, 5, 6)' };
    await settled();
    await waitUntil(() => rail() === '7,8,9,255');
    assert.strictEqual(value('--wf-rail'), 'rgb(7, 8, 9)');
    assert.strictEqual(value('margin-top'), '9px');
  });

  for (const reduce of [false, true]) {
    test(`the canvas ${reduce ? 'holds still' : 'animates'} when reduced motion is ${reduce ? 'on' : 'off'}`, async function (assert) {
      const restore = preferReducedMotion(reduce);
      try {
        await render(
          <template>
            <div style="width: 600px; height: 240px"><EvaWaveform /></div>
          </template>,
        );
        assert.strictEqual(await moves(canvas()), !reduce);
      } finally {
        restore();
      }
    });
  }
});

module('Integration | instrument styles', function (hooks) {
  setupRenderingTest(hooks);

  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  for (const [theme, band, padding] of [
    ['eva-original', '32px', '14px 16px 12px'],
    ['eva-modern', '32px', '20px 24px 16px'],
    ['eva-mono', '32px', '20px 24px 16px'],
  ] as const) {
    test(`${theme}: the hex field bands and the waveform card are styled`, async function (assert) {
      document.documentElement.dataset['theme'] = theme;
      await render(
        <template>
          <EvaHexField @nameplate="A" />
          <EvaWaveform @title="B" />
        </template>,
      );
      const css = (selector: string) =>
        getComputedStyle(document.querySelector(selector)!);
      assert.strictEqual(css('.eu-atf-band').height, band);
      assert.strictEqual(css('.eu-wf[data-chrome]').padding, padding);
      assert.strictEqual(css('.eu-wf-plot').height, '200px');
    });
  }

  // live fills the bare frame with the card colour in Modern and Mono
  for (const [theme, fill] of [
    ['eva-original', 'rgba(0, 0, 0, 0)'],
    ['eva-modern', 'rgb(24, 24, 27)'],
    ['eva-mono', 'rgb(23, 23, 23)'],
  ] as const) {
    test(`${theme}: the harmonics frame has the live fill`, async function (assert) {
      document.documentElement.dataset['theme'] = theme;
      await render(
        <template>
          <div class="eu-harmonics-frame"><EvaWaveform /></div>
        </template>,
      );
      const frame = document.querySelector('.eu-harmonics-frame')!;
      assert.strictEqual(getComputedStyle(frame).backgroundColor, fill);
    });
  }
});
