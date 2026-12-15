import { click, visit, waitUntil } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

const section = '[data-component="emergency"]';

module('Acceptance | emergency', function (hooks) {
  setupApplicationTest(hooks);

  test('the demo raises the takeover and dismisses it', async function (assert) {
    await visit('/instruments');
    assert.dom(`${section} strong`).hasText('CLEAR');

    await click(`${section} [data-raise="default"]`);
    assert.dom(`${section} strong`).hasText('RAISED');
    assert.dom(`${section} dialog.eu-emg`).exists();

    await click(`${section} .eu-emg-ack`);
    await waitUntil(() => !document.querySelector('.eu-emg'));
    assert.dom(`${section} strong`).hasText('CLEAR');
  });
});
