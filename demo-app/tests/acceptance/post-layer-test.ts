import {
  click,
  settled,
  triggerKeyEvent,
  visit,
  waitFor,
  waitUntil,
} from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

const layer = () => document.querySelector('.eu-post');

// Stands in for the browser's WebGPU entry point, so the outcome does not
// depend on the machine's GPU. What the layer draws is scripts/post.mjs's.
function stubGpu(hooks: NestedHooks, gpu: unknown) {
  hooks.beforeEach(function () {
    localStorage.removeItem('eva-post');
    Object.defineProperty(navigator, 'gpu', {
      value: gpu,
      configurable: true,
    });
  });
  hooks.afterEach(function () {
    delete (navigator as unknown as Record<string, unknown>)['gpu'];
    localStorage.removeItem('eva-post');
  });
}

module('Acceptance | post layer', function (hooks) {
  setupApplicationTest(hooks);

  module('with WebGPU', function (hooks) {
    // an adapter that never arrives: the layer mounts and starts nothing
    stubGpu(hooks, { requestAdapter: () => new Promise(() => {}) });

    test('it covers Modern and Mono, not Original', async function (assert) {
      await visit('/instruments?theme=eva-modern');
      assert.dom('.eu-post', document.body).exists();
      assert.strictEqual(document.documentElement.dataset['halation'], 'on');

      await visit('/instruments?theme=eva-mono');
      assert.strictEqual(document.documentElement.dataset['halation'], 'off');

      await visit('/instruments?theme=eva-original');
      assert.strictEqual(layer(), null);
      assert.strictEqual(
        document.documentElement.dataset['halation'],
        undefined,
      );
    });

    test('the switch and the P key turn it off and on', async function (assert) {
      await visit('/instruments?theme=eva-modern');

      await click('[data-post-switch]');
      assert.strictEqual(layer(), null);
      await click('[data-post-switch]');
      assert.ok(layer());

      await triggerKeyEvent(document.body, 'keydown', 'P');
      await settled();
      assert.strictEqual(layer(), null);
    });

    test('?post=0 starts it off', async function (assert) {
      await visit('/instruments?theme=eva-modern&post=0');

      assert.strictEqual(layer(), null);
      assert.dom('[data-post-switch]').isNotChecked();
    });
  });

  module('without a WebGPU adapter', function (hooks) {
    stubGpu(hooks, { requestAdapter: () => Promise.resolve(null) });

    test('the gallery renders and the switch says why', async function (assert) {
      await visit('/instruments?theme=eva-modern');
      await waitFor('[data-post-note]');
      await waitUntil(() => !layer());

      assert.dom('[data-post-note]').hasText('(no WebGPU)');
      assert.dom('[data-post-switch]').isDisabled();
      assert.dom('[data-component="countdown"]').exists();
    });
  });
});
