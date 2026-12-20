import { click, find, visit, waitUntil } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';
import emulate from 'demo-app/tests/helpers/emulate';
import { preferReducedMotion } from 'demo-app/tests/helpers/canvas';

module('Acceptance | instruments', function (hooks) {
  setupApplicationTest(hooks);

  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('the page shows all three charts', async function (assert) {
    await visit('/instruments');
    for (const [name, title] of [
      ['area-chart', 'Power draw'],
      ['bar-chart', 'Energy output'],
      ['line-chart', 'Link monitor'],
    ] as const) {
      assert.dom(`[data-component="${name}"] .eu-ac-title`).includesText(title);
    }
  });

  test('sync-block and offset-strips show scenario changes on the instruments page', async function (assert) {
    const restore = preferReducedMotion(true);
    try {
      await visit('/instruments');
      const block = '[data-component="sync-block"]';
      const offsets = '[data-component="offset-strips"]';
      const strips = `${offsets} [aria-label="Scenario"] + div .eu-sync-strips`;
      assert.dom(`${block} h2`).hasText('Sync Block');
      assert.dom(`${offsets} h2`).hasText('Offset Strips');
      assert.dom(`${block} .eu-sync .eu-sync-plate`).includesText('IN PHASE');
      await click(`${block} [aria-label="Scenario"] [role="radio"]:last-child`);
      await waitUntil(() =>
        find(`${block} .eu-sync[data-scenario="lost"][data-state="out"]`),
      );
      assert
        .dom(`${block} .eu-sync .eu-sync-plate`)
        .includesText('OUT OF PHASE');
      await click(
        `${offsets} [aria-label="Scenario"] [role="radio"]:first-child`,
      );
      await waitUntil(() => find(`${strips}[data-state="lock"]`));
      assert
        .dom(`${strips} .eu-sync-row[data-state="lock"]`)
        .exists({ count: 3 });
    } finally {
      restore();
    }
  });

  test('the centred LOCKDOWN card fades on a 2s cycle, as on the live page', async function (assert) {
    await visit('/instruments');
    const card = find('.eu-af[aria-label^="LOCKDOWN"]') as HTMLElement;
    assert.strictEqual(card.style.getPropertyValue('--af-blink'), '1.000s');
    assert.strictEqual(
      getComputedStyle(card.querySelector('.eu-af-fader')!).animationDuration,
      '2s',
    );
  });

  for (const [theme, padding] of [
    ['eva-original', '12px'],
    ['eva-modern', '20px 18px'],
    ['eva-mono', '20px 18px'],
  ] as const) {
    test(`${theme}: on a phone the countdown gutter is ${padding}`, async function (assert) {
      await visit('/instruments');
      document.documentElement.dataset['theme'] = theme;
      // the build rewrites max-width queries to this range form
      const restore = emulate('(width <= 600px)');
      try {
        assert.strictEqual(
          getComputedStyle(find('.eu-cd-grid')!).padding,
          padding,
        );
      } finally {
        restore();
      }
    });

    test(`${theme}: on a touch screen the tempo lamps are at least 32px high`, async function (assert) {
      await visit('/instruments');
      document.documentElement.dataset['theme'] = theme;
      const restore = emulate('(pointer: coarse)');
      try {
        assert.strictEqual(
          (find('.eu-cd-lamp') as HTMLElement).offsetHeight,
          32,
        );
      } finally {
        restore();
      }
    });
  }

  test('a tap on a lamp or power switch is not held back for a double-tap zoom', async function (assert) {
    await visit('/instruments');
    for (const selector of ['.eu-cd-lamp', '.eu-cd-power-box']) {
      assert.strictEqual(
        getComputedStyle(find(selector)!).touchAction,
        'manipulation',
      );
    }
  });

  for (const theme of ['eva-modern', 'eva-mono']) {
    test(`${theme}: the alert word is set in bundled Geist at weight 800`, async function (assert) {
      await visit('/instruments');
      document.documentElement.dataset['theme'] = theme;
      const { fontFamily, fontWeight } = getComputedStyle(find('.eu-af-word')!);
      assert.strictEqual(fontWeight, '800');
      const faces = await document.fonts.load(
        `${fontWeight} 20px ${fontFamily.split(',')[0]}`,
        'ALERT',
      );
      assert.deepEqual(
        faces.map((face) => [face.family.replaceAll('"', ''), face.weight]),
        [['Geist Sans', '800']],
      );
    });

    // Live only changes family, size and weight here, so the line-height stays
    // at each element's own: 1, except the mid plate captions at 1.2.
    test(`${theme}: countdown labels keep the live line heights`, async function (assert) {
      await visit('/instruments');
      document.documentElement.dataset['theme'] = theme;
      const lineHeight = (selector: string) =>
        getComputedStyle(find(selector)!).lineHeight;
      assert.strictEqual(lineHeight('.eu-cd-en'), '11px');
      assert.strictEqual(lineHeight('.eu-cd-lamp'), '8px');
      assert.strictEqual(lineHeight('.eu-cd-power-box small'), '11px');
      assert.strictEqual(lineHeight('.eu-cd-mid-plate small'), '9.6px');
    });
  }
});
