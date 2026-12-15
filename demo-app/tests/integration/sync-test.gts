import { find, render, rerender, waitUntil } from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import {
  EvaOffsetStrips,
  EvaPhasePlot,
  EvaScope,
  EvaSyncBlock,
  type SyncChannel,
} from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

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
    assert.strictEqual(text('.eu-sync-meta'), '2 CH · REF 1.00 Hz · LIMIT ±30°');

    state.offsets = { a: -60, b: 0 };
    await rerender();
    await waitUntil(
      () => find('.eu-sync')?.getAttribute('data-state') === 'out',
    );
    assert.strictEqual(text('.eu-sync-plate'), 'OUT OF PHASE 位相逸脱');
    assert.deepEqual(texts('.eu-sync-ro-v'), ['75.0 %', '−60.0 °', texts('.eu-sync-ro-v')[2], '1/2']);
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
      .hasAttribute('aria-label', 'REFERENCE SCOPE: 2 channels against a reference')
      .hasAttribute('data-state', 'out');
    assert
      .dom('.eu-sync-strips')
      .hasAttribute(
        'aria-label',
        'OFFSET HISTORY: 2 channels over the last 12 seconds, limit ±30 degrees',
      );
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
  });
});
