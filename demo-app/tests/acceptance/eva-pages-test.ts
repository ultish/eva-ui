import { click, find, findAll, visit, waitUntil } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';
import { THEMES } from 'eva-ember';

// Expected values are Eva's, read from reference/evangelion-react/styles and
// the live pages.

const style = (selector: string, pseudo?: string) =>
  getComputedStyle(find(selector)!, pseudo);

// The colour seen behind an element: the nearest background that paints.
const surfaceBehind = (element: Element | null): string => {
  if (!element) return 'none';
  const colour = getComputedStyle(element).backgroundColor;
  return colour === 'rgba(0, 0, 0, 0)'
    ? surfaceBehind(element.parentElement)
    : colour;
};

const EVA = {
  'eva-original': {
    headHeight: 57,
    buttonHeight: 33,
    titleSize: '17px',
    th: { size: '12px', weight: '700' },
    rails: {
      success: 'rgb(94, 227, 155)',
      warning: 'rgb(240, 135, 36)',
      error: 'rgb(227, 28, 24)',
    },
    hazard:
      /repeating-linear-gradient\(-45deg, rgb\(227, 28, 24\).* 8px, rgb\(6, 4, 5\) 8px/,
    dialogHazard: /rgb\(227, 28, 24\).* 12px, rgb\(6, 4, 5\) 12px/,
    alertPadding: '24px',
    surface: 'rgb(11, 6, 7)',
    frame: 'rgba(240, 135, 36, 0.5)',
    emergencyFrame: 'rgb(227, 28, 24)',
    accordionFrame: 2,
    tableFrame: 'solid rgba(240, 135, 36, 0.5)',
    selectedTab: 'rgb(240, 135, 36)',
  },
  'eva-modern': {
    buttonHeight: 40,
    titleSize: '14px',
    th: { size: '11px', weight: '500' },
    rails: {
      success: 'rgb(159, 159, 169)',
      warning: 'rgb(213, 180, 101)',
      error: 'rgb(224, 54, 28)',
    },
    hazard:
      /repeating-linear-gradient\(-45deg, rgb\(224, 54, 28\).* 1px, (transparent|rgba\(0, 0, 0, 0\)) 1px/,
    dialogHazard:
      /rgb\(224, 54, 28\).* 1px, (transparent|rgba\(0, 0, 0, 0\)) 1px/,
    alertPadding: '16px',
    surface: 'rgb(39, 39, 42)',
    frame: 'rgba(0, 0, 0, 0)',
    emergencyFrame: 'color(srgb 0.878431 0.211765 0.109804 / 0.32)',
    accordionFrame: 1,
    tableFrame: 'solid rgba(0, 0, 0, 0)',
    selectedTab: 'color(srgb 0.980392 0.980392 0.980392 / 0.045)',
  },
  'eva-mono': {
    buttonHeight: 40,
    titleSize: '14px',
    th: { size: '11px', weight: '500' },
    rails: {
      success: 'rgb(156, 156, 156)',
      warning: 'rgb(233, 233, 233)',
      error: 'rgb(255, 255, 255)',
    },
    hazard:
      /repeating-linear-gradient\(-45deg, rgb\(255, 255, 255\).* 1px, (transparent|rgba\(0, 0, 0, 0\)) 1px/,
    dialogHazard:
      /rgb\(255, 255, 255\).* 1px, (transparent|rgba\(0, 0, 0, 0\)) 1px/,
    alertPadding: '16px',
    surface: 'rgb(33, 33, 33)',
    frame: 'rgba(0, 0, 0, 0)',
    emergencyFrame: 'color(srgb 1 1 1 / 0.32)',
    accordionFrame: 1,
    tableFrame: 'solid rgba(0, 0, 0, 0)',
    selectedTab: 'color(srgb 1 1 1 / 0.045)',
  },
};

module('Acceptance | Eva page parity', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(() => localStorage.removeItem('eva-theme'));
  hooks.afterEach(() => localStorage.removeItem('eva-theme'));

  for (const theme of THEMES) {
    const eva = EVA[theme];

    const assertActionHeights = (assert: Assert, dialog: string) => {
      const buttons = findAll(`${dialog} .modal-action .btn`) as HTMLElement[];
      assert.deepEqual(
        buttons.map((button) => button.offsetHeight),
        [eva.buttonHeight, eva.buttonHeight],
        `${dialog} action buttons`,
      );
    };

    test(`${theme}: alerts carry the severity on rail, heading and hazard`, async function (assert) {
      await visit(`/feedback?theme=${theme}`);
      for (const [variant, colour] of Object.entries(eva.rails)) {
        const alert = `.alert-${variant}`;
        assert.strictEqual(style(`${alert} .eva-alert-title`).color, colour);
        assert.strictEqual(style(`${alert} .eva-jp`).color, colour);
      }
      assert.strictEqual(style('.alert-success').paddingLeft, eva.alertPadding);
      const emergency = style('.alert-error');
      assert.true(
        eva.hazard.test(emergency.backgroundImage),
        emergency.backgroundImage,
      );
      assert.strictEqual(emergency.backgroundSize, '22px 100%');
      assert.strictEqual(emergency.paddingLeft, '36px');
      assert.strictEqual(emergency.borderTopColor, eva.emergencyFrame);
      assert.strictEqual(style('.alert-success').backgroundImage, 'none');
    });

    test(`${theme}: the alert dialog has the hazard bar and alarm frame, the dialog does not`, async function (assert) {
      await visit(`/feedback?theme=${theme}`);
      await click('[data-open="alert-dialog"]');
      const box = '#alert-dialog .modal-box';
      const bar = style(`${box} .eva-hazard`);
      assert.strictEqual(bar.height, '14px');
      assert.true(
        eva.dialogHazard.test(bar.backgroundImage),
        bar.backgroundImage,
      );
      assert.strictEqual(style(box).borderTopColor, eva.emergencyFrame);
      assert.strictEqual(style(`${box} .eva-dialog-jp`).fontSize, '28px');
      assert.strictEqual(style(`${box} .eva-dialog-jp`).color, eva.rails.error);
      assertActionHeights(assert, '#alert-dialog');
      await click('#alert-dialog .modal-action button');
      await click('[data-open="dialog"]');
      assertActionHeights(assert, '#dialog');
      // Eva's title leading and field spacing
      const part = (selector: string) =>
        find(`#dialog ${selector}`) as HTMLElement;
      const gap = (above: string, below: string) =>
        part(below).offsetTop -
        part(above).offsetTop -
        part(above).offsetHeight;
      const title = getComputedStyle(part('h3'));
      assert.strictEqual(
        Math.round(
          (parseFloat(title.lineHeight) / parseFloat(title.fontSize)) * 10,
        ),
        11,
      );
      assert.strictEqual(gap('p', 'label'), 18);
      assert.strictEqual(gap('label', 'input'), 10);
      assert.strictEqual(gap('input', '.modal-action'), 18);
      assert.dom('#dialog .eva-hazard').doesNotExist();
      assert.notStrictEqual(
        style('#dialog .modal-box').borderTopColor,
        eva.emergencyFrame,
      );
    });

    test(`${theme}: the accordion is one framed list with numbers and chevrons`, async function (assert) {
      await visit(`/navigation?theme=${theme}`);
      const list = style('.eva-accordion');
      assert.strictEqual(
        Math.floor(parseFloat(list.borderTopWidth)),
        eva.accordionFrame,
      );
      assert.strictEqual(list.backgroundColor, eva.surface);
      const item = '.eva-accordion .collapse';
      // open and closed items alike show the list's surface
      for (const row of findAll(item)) {
        assert.strictEqual(
          surfaceBehind(row.querySelector('.collapse-content')),
          eva.surface,
          row.querySelector('input')!.getAttribute('aria-label')!,
        );
      }
      assert.strictEqual(style(item).borderLeftWidth, '0px');
      assert.strictEqual(
        style(`${item} .collapse-title`, '::after').content,
        '"▸"',
      );
      assert.strictEqual(style(`${item} .eva-acc-num`).fontSize, '12px');
      assert.strictEqual(
        style(`${item} .collapse-content`).paddingLeft,
        '52px',
      );
    });

    test(`${theme}: the collapsible has a framed header and data rows`, async function (assert) {
      await visit(`/navigation?theme=${theme}`);
      const panel = '.eva-collapsible';
      assert.strictEqual(
        Math.floor(parseFloat(style(panel).borderTopWidth)),
        eva.accordionFrame,
      );
      assert.strictEqual(style(`${panel} .eva-coll-jp`).fontSize, '12px');
      assert.strictEqual(
        style(`${panel} .eva-kv-row`).justifyContent,
        'space-between',
      );
      assert.dom(`${panel} .eva-when-open`).isVisible();
      assert.dom(`${panel} .eva-when-closed`).isNotVisible();
      const title = `${panel} > .collapse-title`;
      const toggle = () => find(`${title} .btn`) as HTMLElement;
      assert.strictEqual(style(title).fontSize, eva.titleSize, 'open');
      assert.strictEqual(toggle().offsetHeight, eva.buttonHeight);
      // only themes with a measured head height are held to it
      for (const height of 'headHeight' in eva ? [eva.headHeight] : []) {
        assert.strictEqual((find(title) as HTMLElement).offsetHeight, height);
      }
      await click(`${panel} input`);
      assert.dom(`${panel} .eva-when-closed`).isVisible();
      assert.strictEqual(style(title).fontSize, eva.titleSize, 'closed');
    });

    test(`${theme}: tabs sit on a framed panel`, async function (assert) {
      await visit(`/navigation?theme=${theme}`);
      assert.strictEqual(style('.eva-tabs').borderTopColor, eva.frame);
      assert.strictEqual(style('.tab').padding, '8px 12px');
      assert.strictEqual(style('.tab-active').backgroundColor, eva.selectedTab);
      assert.strictEqual(style('.eva-tabpanel').padding, '16px');
    });

    if (theme !== 'eva-original') {
      test(`${theme}: a tab draws only its inline-end hairline`, async function (assert) {
        await visit(`/navigation?theme=${theme}`);
        for (const tab of findAll('.eva-tabs .tab') as HTMLElement[]) {
          const drawn = getComputedStyle(tab);
          const name = tab.textContent.trim();
          assert.strictEqual(drawn.borderTopStyle, 'none', name);
          assert.strictEqual(drawn.borderBottomStyle, 'none', name);
          assert.strictEqual(drawn.borderLeftStyle, 'none', name);
          assert.strictEqual(tab.offsetHeight, 28, name);
        }
        const selected = style('.eva-tabs .tab-active');
        assert.strictEqual(selected.borderRightStyle, 'solid');
        assert.notStrictEqual(selected.borderRightColor, 'rgba(0, 0, 0, 0)');
      });
    }

    test(`${theme}: the table is framed in Original only and uses Eva's cells`, async function (assert) {
      await visit(`/data?theme=${theme}`);
      const table = style('.table');
      assert.strictEqual(
        `${table.borderTopStyle} ${table.borderTopColor}`,
        eva.tableFrame,
      );
      assert.strictEqual(style('.table th').padding, '9px 12px');
      assert.strictEqual(style('.table th').fontSize, eva.th.size);
      assert.strictEqual(style('.table th').fontWeight, eva.th.weight);
      assert.strictEqual(style('.table td').padding, '9px 12px');
      assert.strictEqual(
        style('.table tbody tr:last-child td').borderBottomWidth,
        '0px',
      );
    });

    test(`${theme}: tooltip and popover match Eva's floating surfaces`, async function (assert) {
      await visit(`/feedback?theme=${theme}`);
      assert.strictEqual(style('.tooltip', '::before').padding, '7px 10px');
      assert.strictEqual(style('.tooltip', '::after').display, 'none');
      assert.strictEqual(style('.tooltip', '::before').textAlign, 'left');
      assert.strictEqual(style('#dialog .modal-box p').marginBottom, '18px');

      await visit(`/navigation?theme=${theme}`);
      const popover = '.eva-popover';
      await click('[data-open="popover"]');
      // floating-ember portals the panel to <body>, outside the test container
      const portalled = (selector: string) =>
        getComputedStyle(document.querySelector(selector)!);
      await waitUntil(() => portalled(popover).opacity === '1');
      assert.strictEqual(portalled(popover).padding, '12px 14px');
      assert.strictEqual(portalled(popover).maxWidth, '280px');
      assert.strictEqual(
        portalled(`${popover} .eva-pop-jp`).color,
        eva.rails.error,
      );
      assert.strictEqual(portalled(`${popover} h3`).color, eva.rails.warning);
      assert.strictEqual(portalled(`${popover} h3`).textTransform, 'uppercase');
    });
  }
});
