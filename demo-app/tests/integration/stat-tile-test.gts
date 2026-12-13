import { find, render } from '@ember/test-helpers';
import { EvaStatTile } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
import emulate from 'demo-app/tests/helpers/emulate';

const style = (selector: string) => getComputedStyle(find(selector)!);
const text = (selector: string) =>
  find(selector)!.textContent.replace(/\s+/g, ' ').trim();

module('Integration | Component | stat-tile', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('it shows the key, value, unit and caption', async function (assert) {
    await render(
      <template>
        <EvaStatTile
          @label="QUEUE DEPTH"
          @labelJp="待機"
          @value="1,284"
          @unit="jobs"
          @caption="INGEST"
        />
      </template>,
    );
    assert.dom('.eu-sync-ro').hasAttribute('data-tone', 'default');
    assert.strictEqual(text('.eu-sync-ro-k'), 'QUEUE DEPTH 待機');
    assert.dom('.eu-sync-ro-k i').hasText('待機');
    assert.dom('.eu-sync-ro-v b').hasText('1,284');
    assert.dom('.eu-sync-ro-v small').hasText('jobs');
    assert.dom('.eu-sync-ro-sub').hasText('INGEST');
  });

  test('every piece is optional, but an empty caption keeps its line', async function (assert) {
    await render(<template><EvaStatTile @value={{0}} @caption="" /></template>);
    assert.dom('.eu-sync-ro-v b').hasText('0');
    assert.dom('.eu-sync-ro-k').doesNotExist();
    assert.dom('.eu-sync-ro-v small').doesNotExist();
    assert.strictEqual(
      (find('.eu-sync-ro-sub') as HTMLElement).offsetHeight,
      11,
    );
  });

  test('the tone colours the value', async function (assert) {
    await render(
      <template><EvaStatTile @value="2.4" @tone="alert" /></template>,
    );
    assert.strictEqual(style('.eu-sync-ro-v').color, 'rgb(227, 28, 24)');
    assert.strictEqual(style('.eu-sync-ro-v b').fontSize, '40px');
  });

  test('in Mono a warning is dimmer than an alarm', async function (assert) {
    await render(
      <template><EvaStatTile @value="482" @tone="warn" /></template>,
    );
    document.documentElement.dataset['theme'] = 'eva-mono';
    assert.strictEqual(style('.eu-sync-ro-v').color, 'rgb(180, 180, 180)');
  });

  test('at 720px and below the value shrinks and the key wraps', async function (assert) {
    await render(
      <template><EvaStatTile @label="UPTIME" @value="99" /></template>,
    );
    const restore = emulate('(width <= 720px)');
    try {
      assert.strictEqual(style('.eu-sync-ro-v b').fontSize, '32px');
      assert.strictEqual(style('.eu-sync-ro-k').whiteSpace, 'normal');
      assert.strictEqual(style('.eu-sync-ro-k').lineHeight, '15px');
      document.documentElement.dataset['theme'] = 'eva-modern';
      assert.strictEqual(style('.eu-sync-ro-v b').fontSize, '30px');
      assert.strictEqual(style('.eu-sync-ro-k').lineHeight, '10px');
    } finally {
      restore();
    }
  });
});
