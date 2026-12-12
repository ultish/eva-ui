import { fillIn, find, render } from '@ember/test-helpers';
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
