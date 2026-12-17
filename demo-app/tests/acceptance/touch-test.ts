import { visit } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';
import { THEMES } from 'eva-ember';
import { PAGES } from 'demo-app/pages';

// Eva's shell (evangelion.css, MICRO-INTERACTIONS): anything pressable has no
// 300ms tap delay and no grey tap flash on phones.
const PRESSABLE = [
  'button',
  'label',
  '[role="button"]',
  '[role="tab"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="checkbox"]',
].join(', ');

const touch = (element: Element) => {
  const style = getComputedStyle(element);
  return `${style.touchAction} ${style.getPropertyValue('-webkit-tap-highlight-color')}`;
};

const EVA_TOUCH = 'manipulation rgba(0, 0, 0, 0)';

module('Acceptance | touch behaviour', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(() => localStorage.removeItem('eva-theme'));
  hooks.afterEach(() => localStorage.removeItem('eva-theme'));

  for (const theme of THEMES) {
    test(`${theme}: every pressable control answers a touch as Eva does`, async function (assert) {
      const wrong = new Set<string>();
      const seen = { bars: 0, buttons: 0 };
      for (const { route } of PAGES) {
        await visit(`/${route}?theme=${theme}`);
        const all = document.querySelectorAll(
          `#ember-testing [data-theme^="eva-"] :is(${PRESSABLE}), [data-theme^="eva-"] #ember-testing :is(${PRESSABLE})`,
        );
        assert.ok(all.length > 0, `${route} has pressable controls`);
        for (const element of all) {
          if (element.matches('.eu-cb-bar')) seen.bars++;
          if (element.matches('.btn')) seen.buttons++;
          if (touch(element) !== EVA_TOUCH) {
            wrong.add(
              `${route}: ${element.tagName.toLowerCase()}.${[...element.classList].join('.')} is ${touch(element)}`,
            );
          }
        }
      }
      assert.ok(seen.bars > 0, 'connector bars were checked');
      assert.ok(seen.buttons > 0, '.btn buttons were checked');
      assert.deepEqual([...wrong], []);
    });
  }
});
