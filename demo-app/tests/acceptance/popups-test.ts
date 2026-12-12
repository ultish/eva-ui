import { click, find, focus, visit, waitUntil } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';
import { THEMES } from 'demo-app/theme';

const style = (selector: string) => getComputedStyle(find(selector)!);
const isOpen = (selector: string) =>
  find(selector)!.hasAttribute('open') &&
  style(selector).visibility === 'visible';

// Eva's dialog frame: thick accent in Original, a 1px hairline in Modern/Mono.
const FRAME = {
  'eva-original': '2.5px',
  'eva-modern': '1px',
  'eva-mono': '1px',
};

module('Acceptance | popups', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(() => localStorage.removeItem('eva-theme'));
  hooks.afterEach(() => localStorage.removeItem('eva-theme'));

  for (const theme of THEMES) {
    test(`${theme}: the dialogs open in Eva's frame and close again`, async function (assert) {
      await visit(`/feedback?theme=${theme}`);

      for (const id of ['dialog', 'alert-dialog']) {
        assert.false(isOpen(`#${id}`), `${id} starts closed`);
        await click(`[data-open="${id}"]`);
        await waitUntil(() => isOpen(`#${id}`));
        assert.strictEqual(
          style(`#${id} .modal-box`).borderTopWidth,
          FRAME[theme],
          `${id} frame width`,
        );
        await click(`#${id} .modal-action button`);
        await waitUntil(() => !find(`#${id}`)!.hasAttribute('open'));
        assert.dom(`#${id}`).doesNotHaveAttribute('open');
      }
    });

    test(`${theme}: the dropdown is hidden until its trigger has focus`, async function (assert) {
      await visit(`/navigation?theme=${theme}`);
      const panel = '.dropdown-content';
      assert.strictEqual(style(panel).display, 'none');

      await focus('.dropdown > [role="button"]');
      await waitUntil(() => style(panel).opacity === '1');
      assert.strictEqual(style(panel).display !== 'none', true);
    });
  }
});
