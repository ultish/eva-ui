import { find, findAll, render } from '@ember/test-helpers';
import { EvaStatusPlate } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const words = () =>
  findAll('.eu-sync-plate').map((el) =>
    el.textContent.replace(/\s+/g, ' ').trim(),
  );

module('Integration | Component | status-plate', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('each tone has a default word, which @label replaces or removes', async function (assert) {
    await render(
      <template>
        <EvaStatusPlate />
        <EvaStatusPlate @tone="ok" />
        <EvaStatusPlate @tone="warn" />
        <EvaStatusPlate @tone="alert" />
        <EvaStatusPlate @label="IN STEP" @labelJp="同期" />
        <EvaStatusPlate @label={{null}} @labelJp="同期" />
      </template>,
    );
    assert.deepEqual(words(), [
      'STANDBY',
      'NOMINAL',
      'WARNING',
      'ALERT',
      'IN STEP 同期',
      '同期',
    ]);
  });

  test('it announces changes politely unless @live is false', async function (assert) {
    await render(
      <template>
        <EvaStatusPlate />
        <EvaStatusPlate @live={{false}} />
      </template>,
    );
    const [live, still] = findAll('.eu-sync-plate');
    assert.dom(live).hasAttribute('role', 'status').hasAria('live', 'polite');
    assert
      .dom(still)
      .doesNotHaveAttribute('role')
      .doesNotHaveAttribute('aria-live');
  });

  test('alert fills the plate in Original; Modern outlines ok in grey', async function (assert) {
    await render(<template><EvaStatusPlate @tone="alert" /></template>);
    const plate = () => getComputedStyle(find('.eu-sync-plate')!);
    assert.strictEqual(plate().backgroundColor, 'rgb(227, 28, 24)');
    assert.strictEqual(plate().color, 'rgb(58, 6, 3)');
    assert.strictEqual(plate().borderTopWidth, '2px');
    document.documentElement.dataset['theme'] = 'eva-modern';
    assert.strictEqual(plate().backgroundColor, 'rgb(224, 54, 28)');
    assert.strictEqual(plate().borderTopWidth, '1px');
    assert.strictEqual(plate().fontSize, '10px');
    find('.eu-sync-plate')!.setAttribute('data-tone', 'ok');
    assert.strictEqual(plate().color, 'rgb(159, 159, 169)');
    assert.strictEqual(plate().borderTopColor, 'rgba(255, 255, 255, 0.15)');
  });
});
