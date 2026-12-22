import { click, visit, waitUntil } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

const section = '[data-component="flow"]';

module('Acceptance | flow', function (hooks) {
  setupApplicationTest(hooks);

  test('the demo shows the graph, a cell click flips it, and purge clears it', async function (assert) {
    await visit('/instruments');
    await waitUntil(
      () =>
        document.querySelector(
          `${section} .react-flow__viewport[data-ready="true"]`,
        ),
      { timeout: 3000 },
    );
    assert
      .dom(`${section} .eu-flow-demo .react-flow__node`)
      .exists({ count: 6 });
    assert.dom(`${section} [data-flow="meta"]`).hasText('LOGIC NOMINAL');
    assert.dom(`${section} [data-flow="purge"]`).isDisabled();
    await click(`${section} [data-cell-id="k1"]`);
    assert.dom(`${section} [data-flow="meta"]`).hasText('INTRUSION 1 CELLS');
    assert
      .dom(`${section} [data-cell-id="k1"]`)
      .hasAttribute('aria-checked', 'true');
    assert.dom(`${section} [data-flow="purge"]`).isNotDisabled();
    await click(`${section} [data-flow="purge"]`);
    assert.dom(`${section} [data-flow="meta"]`).hasText('LOGIC NOMINAL');
    assert.dom(`${section} [data-flow="purge"]`).isDisabled();
  });

  test('FIT returns the camera after a zoom', async function (assert) {
    await visit('/instruments');
    await waitUntil(
      () =>
        document.querySelector(
          `${section} .react-flow__viewport[data-ready="true"]`,
        ),
      { timeout: 3000 },
    );
    const viewport = () =>
      document.querySelector<HTMLElement>(`${section} .react-flow__viewport`)!
        .style.transform;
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
    assert
      .dom(`${section} [data-flow="fit"]`)
      .hasText('FIT')
      .hasClass('btn-secondary');
  });

  test('INTRUDE breaks into KRsys first, as on the live page', async function (assert) {
    await visit('/instruments');
    await waitUntil(
      () =>
        document.querySelector(
          `${section} .react-flow__viewport[data-ready="true"]`,
        ),
      { timeout: 3000 },
    );
    const fallen = () =>
      Array.from(
        document.querySelectorAll(
          `${section} .eu-flow-demo .eu-flow-stack .eu-flow-row[data-state="breach"] [data-cell-id]`,
        ),
        (c) => c.closest('.react-flow__node')!.getAttribute('data-id'),
      );
    await click(`${section} [data-flow="intrusion"]`);
    await waitUntil(() => fallen().length > 0, { timeout: 3000 });
    assert.deepEqual([...new Set(fallen())], ['kr']);
    await click(`${section} [data-flow="purge"]`);
  });

  test('intrusion updates Q-prog without replacing its listing lines', async function (assert) {
    await visit('/instruments');
    const listing = `${section} .eu-flow-demo [data-id="qprog"] .eu-flow-listing`;
    const lines = () =>
      Array.from(document.querySelectorAll(`${listing} .eu-flow-line`));
    assert.dom(listing).hasAttribute('data-state', 'ok');
    const before = lines();
    await click(`${section} [data-flow="intrusion"]`);
    await waitUntil(
      () => document.querySelector(`${listing}[data-state="breach"]`),
      { timeout: 15000 },
    );
    const settled = lines();
    assert.strictEqual(settled.length, 82);
    assert.true(
      settled.every((line, i) => line === before[i]),
      'each original line survives the breach',
    );
    const animations = settled.flatMap((line) => line.getAnimations());
    await click(`${section} [data-cell-id="m2"]`);
    assert.true(lines().every((line, index) => line === settled[index]));
    assert.true(
      settled
        .flatMap((line) => line.getAnimations())
        .every((animation) => animations.includes(animation)),
      'unrelated cell changes do not replay listing motion',
    );
    await click(`${section} [data-flow="purge"]`);
    assert.dom(listing).hasAttribute('data-state', 'ok');
    assert.true(lines().every((line, index) => line === settled[index]));
  });

  test('the second example is a still picture with one line taken, and leaves the first alone', async function (assert) {
    await visit('/instruments');
    await waitUntil(
      () =>
        document.querySelectorAll(
          `${section} .react-flow__viewport[data-ready="true"]`,
        ).length === 2,
      { timeout: 3000 },
    );
    const second = `${section} [data-flow="still"]`;
    assert.dom(`${section}`).includesText('Two stacks, one line taken');
    assert.dom(`${second} .eu-flow`).hasStyle({ height: '300px' });
    assert.dom(`${second} .eu-flow-name`).exists({ count: 2 });
    assert.dom(`${second} .eu-flow-name`).hasText('IOQsys');
    assert.dom(`${second} .eu-flow-row`).exists({ count: 17 });
    assert
      .dom(`${second} .eu-flow-row[data-state="breach"]`)
      .exists({ count: 3 });
    assert
      .dom(`${second} [data-id="a-b"] .eu-flow-edge`)
      .hasAttribute('data-state', 'breach')
      .hasAttribute('data-weight', '2');
    assert.dom(`${second} [data-id="a-b2"] .eu-flow-edge`).exists({ count: 2 });
    assert
      .dom(`${second} [data-id="a-b2"] .eu-flow-edge`)
      .hasAttribute('data-state', 'ok');
    assert.dom(`${second} .eu-flow-controls`).doesNotExist();
    assert.dom(`${second} [role="switch"]`).doesNotExist();
    await click(`${section} [data-flow="intrusion"]`);
    await waitUntil(
      () =>
        document.querySelector(
          `${section} .eu-flow-demo .eu-flow-row[data-state="breach"]`,
        ),
      { timeout: 3000 },
    );
    assert
      .dom(`${second} .eu-flow-row[data-state="breach"]`)
      .exists({ count: 3 });
    await click(`${section} [data-flow="purge"]`);
    assert
      .dom(`${second} .eu-flow-row[data-state="breach"]`)
      .exists({ count: 3 });
  });
});
