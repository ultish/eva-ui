import { click, visit } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

const section = '[data-component="connectors"]';

module('Acceptance | connectors', function (hooks) {
  setupApplicationTest(hooks);

  test('the demo shows the wall, both variants, and the level presets', async function (assert) {
    await visit('/instruments');
    assert.dom(`${section} .eu-cb[data-variant="slab"]`).exists();
    assert.dom(`${section} .eu-cb[data-variant="coupling"]`).exists();
    assert
      .dom(`${section} .eu-cb[data-variant="slab"]`)
      .hasAttribute('data-seated', '62/95');

    await click(`${section} [data-level="standby"]`);
    assert
      .dom(`${section} .eu-cb[data-variant="slab"]`)
      .hasAttribute('data-seated', '95/95');
    await click(`${section} [data-level="berserk"]`);
    assert
      .dom(`${section} .eu-cb[data-variant="slab"]`)
      .hasAttribute('data-seated', '32/95');
  });
});
