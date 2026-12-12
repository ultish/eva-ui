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
  'eva-original': 2,
  'eva-modern': 1,
  'eva-mono': 1,
};

module('Acceptance | popups', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(() => localStorage.removeItem('eva-theme'));
  hooks.afterEach(() => localStorage.removeItem('eva-theme'));

  for (const theme of THEMES) {
    test(`${theme}: the dialog opens in Eva's frame and closes again`, async function (assert) {
      await visit(`/feedback?theme=${theme}`);

      assert.false(isOpen('#dialog'), 'starts closed');
      await click('[data-open="dialog"]');
      await waitUntil(() => isOpen('#dialog'));
      // Chrome snaps 2.5px to 2px on a 1x screen and keeps it on a 2x one.
      const width = parseFloat(style('#dialog .modal-box').borderTopWidth);
      assert.strictEqual(Math.floor(width), FRAME[theme]);

      await click('#dialog .modal-action button');
      await waitUntil(() => !find('#dialog')!.hasAttribute('open'));
      assert.dom('#dialog').doesNotHaveAttribute('open');
    });

    test(`${theme}: the dropdown is hidden until its trigger has focus`, async function (assert) {
      await visit(`/navigation?theme=${theme}`);
      const panel = '.dropdown-content';
      assert.strictEqual(style(panel).display, 'none');

      await focus('.dropdown > [role="button"]');
      await waitUntil(() => style(panel).opacity === '1');
      assert.notStrictEqual(style(panel).display, 'none');
    });
  }
});
