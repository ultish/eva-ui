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
    assert.dom(`${section} [data-flow="meta"]`).hasText('LOGIC NOMINAL');
    assert.dom(`${section} [data-flow="purge"]`).isDisabled();
    await click(`${section} [data-cell-id="k1"]`);
    assert.dom(`${section} [data-flow="meta"]`).hasText('INTRUSION 1 CELLS');
    assert.dom(`${section} [data-cell-id="k1"]`).hasAttribute('aria-checked', 'true');
    assert.dom(`${section} [data-flow="purge"]`).isNotDisabled();
    await click(`${section} [data-flow="purge"]`);
    assert.dom(`${section} [data-flow="meta"]`).hasText('LOGIC NOMINAL');
    assert.dom(`${section} [data-flow="purge"]`).isDisabled();
  });

  test('FIT returns the camera after a zoom', async function (assert) {
    await visit('/instruments');
    await waitUntil(() => document.querySelector(`${section} .react-flow__viewport[data-ready="true"]`), { timeout: 3000 });
    const viewport = () => document.querySelector<HTMLElement>(`${section} .react-flow__viewport`)!.style.transform;
    const fitted = viewport();
    await click(`${section} .react-flow__controls-zoomin`);
    await waitUntil(() => viewport() !== fitted, { timeout: 3000 });
    await click(`${section} [data-flow="fit"]`);
    await waitUntil(() => viewport() === fitted, { timeout: 3000 });
    assert.strictEqual(viewport(), fitted);
  });

  test('the chrome matches the live page', async function (assert) {
    await visit('/instruments');
    assert.dom(`${section} [data-flow="intrusion"]`).hasText('INTRUDE');
    assert.dom(`${section} [data-flow="purge"]`).hasText('PURGE');
    assert.dom(`${section} [data-flow="fit"]`).hasText('FIT');
  });

  test('INTRUDE breaks into KRsys first, as on the live page', async function (assert) {
    await visit('/instruments');
    await waitUntil(() => document.querySelector(`${section} .react-flow__viewport[data-ready="true"]`), { timeout: 3000 });
    const fallen = () =>
      Array.from(document.querySelectorAll(`${section} .eu-flow-stack .eu-flow-row[data-state="breach"] [data-cell-id]`), (c) =>
        c.closest('.react-flow__node')!.getAttribute('data-id'),
      );
    await click(`${section} [data-flow="intrusion"]`);
    await waitUntil(() => fallen().length > 0, { timeout: 3000 });
    assert.deepEqual([...new Set(fallen())], ['kr']);
    await click(`${section} [data-flow="purge"]`);
  });
});
