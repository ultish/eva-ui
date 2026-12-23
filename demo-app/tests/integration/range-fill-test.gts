import { fillIn, find, render, settled } from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import { rangeFill } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const fill = () => find('input')!.style.getPropertyValue('--eva-pct');

module('Integration | Modifier | range-fill', function (hooks) {
  setupRenderingTest(hooks);

  test('--eva-pct is the position of the value between min and max, and follows input', async function (assert) {
    await render(
      <template>
        <input
          type="range"
          aria-label="Range"
          min="10"
          max="30"
          value="15"
          {{rangeFill}}
        />
      </template>,
    );
    assert.strictEqual(fill(), '25%');

    await fillIn('input', '30');
    assert.strictEqual(fill(), '100%');

    await fillIn('input', '10');
    assert.strictEqual(fill(), '0%');
  });

  test('a value passed in moves the fill when code changes it', async function (assert) {
    class State {
      @tracked value = 15;
    }
    const state = new State();
    await render(
      <template>
        <input
          type="range"
          aria-label="Range"
          min="10"
          max="30"
          value={{state.value}}
          {{rangeFill state.value}}
        />
      </template>,
    );
    assert.strictEqual(fill(), '25%');

    state.value = 25;
    await settled();
    assert.strictEqual(fill(), '75%');

    await fillIn('input', '30');
    assert.strictEqual(fill(), '100%', 'still follows input events');

    state.value = 20;
    await settled();
    assert.strictEqual(fill(), '50%', 'code wins again after input');
  });

  test('min and max default to 0 and 100', async function (assert) {
    await render(
      <template>
        <input type="range" aria-label="Range" value="40" {{rangeFill}} />
      </template>,
    );
    assert.strictEqual(fill(), '40%');
  });

  test('an empty range is drawn unfilled', async function (assert) {
    await render(
      <template>
        <input
          type="range"
          aria-label="Range"
          min="5"
          max="5"
          value="5"
          {{rangeFill}}
        />
      </template>,
    );
    assert.strictEqual(fill(), '0%');
  });
});
