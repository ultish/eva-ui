import { click, visit, waitUntil } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

const section = '[data-component="flow"]';

module('Acceptance | flow', function (hooks) {
  setupApplicationTest(hooks);

  test('the demo shows the graph, a cell click flips it, and purge clears it', async function (assert) {
    await visit('/instruments');
    await waitUntil(() => document.querySelector(`${section} .react-flow__viewport[data-ready="true"]`), { timeout: 3000 });
    assert.dom(`${section} .react-flow__node`).exists({ count: 6 });
    assert.dom(`${section} [data-flow="meta"]`).hasText('0 BREACHED');
    await click(`${section} [data-cell-id="k1"]`);
    assert.dom(`${section} [data-flow="meta"]`).hasText('1 BREACHED');
    assert.dom(`${section} [data-cell-id="k1"]`).hasAttribute('aria-checked', 'true');
    await click(`${section} [data-flow="purge"]`);
    assert.dom(`${section} [data-flow="meta"]`).hasText('0 BREACHED');
  });
});
