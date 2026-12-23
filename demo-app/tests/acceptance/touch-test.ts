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
  // native controls with those roles
  'input[type="checkbox"]',
  'input[type="radio"]',
  'input[type="button"]',
  'input[type="submit"]',
  'input[type="reset"]',
  'input[type="file"]',
  'summary',
  // drawn as Eva's select and accordion triggers and its nav buttons
  '.choices',
  '.collapse-title',
  '.menu a',
  '.navbar a',
  '.breadcrumbs a',
  'a.link',
  'a.tab',
  'a.btn',
].join(', ');

// Eva's select items are not in its list, so they keep the browser's values.
const NOT_IN_EVA = 'option, [role="option"]';

/** Anything else that invites a press: where the pointer cursor starts. */
const startsPointer = (element: Element) =>
  getComputedStyle(element).cursor === 'pointer' &&
  getComputedStyle(element.parentElement!).cursor !== 'pointer';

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
      const seen = { bars: 0, buttons: 0, ranges: 0, fields: 0 };
      const routes = [
        ...PAGES.map((page) => page.route),
        'components/button',
        'components/meter',
        'components/toast',
      ];
      for (const route of routes) {
        await visit(`/${route}?theme=${theme}`);
        const all = [...document.querySelectorAll('#ember-testing *')].filter(
          (element) =>
            element.closest('[data-theme^="eva-"]') &&
            (element.matches(PRESSABLE) ||
              (startsPointer(element) && !element.matches(NOT_IN_EVA))),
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
        // a drag surface keeps none, and text fields are left to the browser
        for (const range of document.querySelectorAll(
          '#ember-testing input[type="range"].range',
        )) {
          seen.ranges++;
          assert.strictEqual(getComputedStyle(range).touchAction, 'none');
        }
        for (const field of document.querySelectorAll(
          '#ember-testing input.input, #ember-testing textarea.textarea',
        )) {
          seen.fields++;
          assert.strictEqual(getComputedStyle(field).touchAction, 'auto');
        }
      }
      assert.ok(seen.bars > 0, 'connector bars were checked');
      assert.ok(seen.buttons > 0, '.btn buttons were checked');
      assert.ok(seen.ranges > 0, 'sliders were checked');
      assert.ok(seen.fields > 0, 'text fields were checked');
      assert.deepEqual([...wrong], []);
    });
  }
});
