import { find, visit } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

module('Acceptance | instruments', function (hooks) {
  setupApplicationTest(hooks);

  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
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
