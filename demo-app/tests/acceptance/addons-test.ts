import {
  click,
  find,
  findAll,
  triggerKeyEvent,
  visit,
  waitUntil,
} from '@ember/test-helpers';
import { module, test } from 'qunit';
import { openPopover, openTooltip } from 'floating-ember/test-support';
import { setupApplicationTest } from 'demo-app/tests/helpers';

// What a user sees in each theme. Surfaces are THEME-GUIDE section 8 rule 4
// (Modern and Mono: the live Eva popover, tooltip and select list colour);
// list items are Eva's select content (evangelion.css and the data-fui overrides).
const NONE = 'rgba(0, 0, 0, 0)';
const OVERLAY_SHADOW = 'rgba(0, 0, 0, 0.75) 0px 16px 48px 0px';

const THEMES = {
  'eva-original': {
    surface: {
      'background-color': 'rgb(11, 6, 7)',
      'border-top-width': '2px',
      'border-top-color': 'rgb(240, 135, 36)',
      'box-shadow': 'rgba(240, 135, 36, 0.42) 0px 0px 12px 0px',
    },
    trigger: {
      'background-color': 'rgb(11, 6, 7)',
      'border-top-color': 'rgb(240, 135, 36)',
      'border-bottom-color': 'rgb(240, 135, 36)',
    },
    highlighted: {
      'background-color': 'rgb(240, 135, 36)',
      color: 'rgb(6, 4, 5)',
    },
    selected: {
      'background-color': 'rgb(18, 9, 10)',
      color: 'rgb(240, 135, 36)',
    },
    chip: {
      'background-color': 'rgb(11, 6, 7)',
      'border-top-color': 'rgb(240, 135, 36)',
      color: 'rgb(240, 135, 36)',
    },
  },
  'eva-modern': {
    surface: {
      'background-color': 'rgb(24, 24, 27)',
      'border-top-width': '1px',
      'border-top-color': 'rgba(255, 255, 255, 0.1)',
      'box-shadow': OVERLAY_SHADOW,
    },
    trigger: {
      'background-color': NONE,
      'border-top-color': NONE,
      'border-bottom-color': 'rgba(255, 255, 255, 0.15)',
    },
    highlighted: {
      'background-color': 'color(srgb 0.835294 0.705882 0.396078 / 0.1)',
      color: 'rgb(213, 180, 101)',
    },
    selected: { 'background-color': NONE, color: 'rgb(213, 180, 101)' },
    chip: {
      'background-color': NONE,
      'border-top-color': 'rgba(255, 255, 255, 0.15)',
      color: 'rgb(250, 250, 250)',
    },
  },
  'eva-mono': {
    surface: {
      'background-color': 'rgb(23, 23, 23)',
      'border-top-width': '1px',
      'border-top-color': 'rgba(255, 255, 255, 0.1)',
      'box-shadow': OVERLAY_SHADOW,
    },
    trigger: {
      'background-color': NONE,
      'border-top-color': NONE,
      'border-bottom-color': 'rgba(255, 255, 255, 0.16)',
    },
    highlighted: {
      'background-color': 'color(srgb 0.913725 0.913725 0.913725 / 0.1)',
      color: 'rgb(233, 233, 233)',
    },
    selected: { 'background-color': NONE, color: 'rgb(233, 233, 233)' },
    chip: {
      'background-color': NONE,
      'border-top-color': 'rgba(255, 255, 255, 0.16)',
      color: 'rgb(255, 255, 255)',
    },
  },
};

function styles(element: Element, expected: Record<string, string>) {
  const computed = getComputedStyle(element);
  return Object.fromEntries(
    Object.keys(expected).map((p) => [p, computed.getPropertyValue(p)]),
  );
}

// The selected option, and only it, carries Eva's ▶ in a 14px column before the
// text; every option's text starts 32px in (10px padding, column, 8px gap).
// Measured on the live Eva select page in all three themes.
function assertIndicator(assert: Assert, selectedText: string) {
  const items = findAll(
    `${SINGLE} .choices__list--dropdown .choices__item--choice`,
  );
  assert.deepEqual(
    items.map((item) => {
      const glyph = getComputedStyle(item, '::before');
      return [
        item.textContent.trim(),
        getComputedStyle(item).paddingLeft,
        glyph.content,
      ];
    }),
    items.map((item) => {
      const text = item.textContent.trim();
      return [text, '32px', text === selectedText ? '"▶"' : 'none'];
    }),
  );

  const selected = items.find((i) => i.textContent.trim() === selectedText)!;
  const glyph = getComputedStyle(selected, '::before');
  assert.deepEqual(
    [glyph.position, glyph.left, glyph.width, glyph.fontSize, glyph.color],
    ['absolute', '10px', '14px', '9px', getComputedStyle(selected).color],
  );
}

const SINGLE = '[data-test-choices="single"]';
const MULTI = '[data-test-choices="multiple"]';

module('Acceptance | addons', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(() => localStorage.removeItem('eva-theme'));
  hooks.afterEach(() => localStorage.removeItem('eva-theme'));

  for (const [name, expected] of Object.entries(THEMES)) {
    test(`choices in ${name}: picking works and it looks like Eva's select`, async function (assert) {
      await visit(`/forms?theme=${name}`);

      const trigger = find(`${SINGLE} .choices__inner`)!;
      assert.deepEqual(styles(trigger, expected.trigger), expected.trigger);

      await click(`${SINGLE} .choices`);
      const list = find(`${SINGLE} .choices__list--dropdown`)!;
      assert.dom(list).isVisible();
      assert.deepEqual(styles(list, expected.surface), expected.surface);

      assertIndicator(assert, 'Geofront');

      // Move the highlight off the selected option, so both states show.
      await triggerKeyEvent(`${SINGLE} .choices`, 'keydown', 'ArrowDown');
      const highlighted = find(
        `${SINGLE} .choices__list--dropdown .is-highlighted`,
      )!;
      assert.dom(highlighted).hasText('Tokyo-3');
      assert.deepEqual(
        styles(highlighted, expected.highlighted),
        expected.highlighted,
      );
      const selected = find(`${SINGLE} .choices__list--dropdown .is-selected`)!;
      assert.dom(selected).hasText('Geofront');
      assert.deepEqual(styles(selected, expected.selected), expected.selected);

      await triggerKeyEvent(`${SINGLE} .choices`, 'keydown', 'Enter');
      assert.dom('[data-test-picked]').hasText('tokyo-3');

      await click(`${SINGLE} .choices`);
      assertIndicator(assert, 'Tokyo-3');
      await triggerKeyEvent(`${SINGLE} .choices`, 'keydown', 'Escape');

      const chips = findAll(`${MULTI} .choices__list--multiple .choices__item`);
      assert.deepEqual(
        chips.map((c) => c.firstChild?.textContent?.trim()),
        ['EVA-00', 'EVA-01'],
      );
      assert.deepEqual(styles(chips[0]!, expected.chip), expected.chip);
    });

    test(`floating-ember in ${name}: tooltips and popovers are Eva floating surfaces`, async function (assert) {
      await visit(`/feedback?theme=${name}`);

      for (const trigger of ['modifier', 'component']) {
        const button = find(`[data-test-tooltip="${trigger}"]`)!;
        await openTooltip(button);
        await waitUntil(() => document.querySelector('[role="tooltip"]'));
        const tip = document.querySelector('[role="tooltip"]')!;
        assert.strictEqual(tip.id, button.getAttribute('aria-describedby'));
        assert.deepEqual(styles(tip, expected.surface), expected.surface);
        // not every tooltip trigger draws an arrow
        for (const arrow of tip.querySelectorAll('[data-floating-arrow]')) {
          assert.strictEqual(
            getComputedStyle(arrow).fill,
            expected.surface['background-color'],
          );
        }
        await triggerKeyEvent(button, 'keydown', 'Escape');
        await waitUntil(() => !document.querySelector('[role="tooltip"]'));
      }

      await openPopover(find('[data-test-popover]')!);
      const popover = document.querySelector(
        '[role="dialog"][data-state="open"]',
      )!;
      const title = popover.querySelector('.eva-pop-title')!;
      assert.dom(title).hasText('Entry plug');
      // The live Eva popover sets its title in capitals in every theme.
      assert.strictEqual(getComputedStyle(title).textTransform, 'uppercase');
      assert.deepEqual(styles(popover, expected.surface), expected.surface);
    });
  }
});
