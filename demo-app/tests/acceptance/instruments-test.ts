import { find, visit } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

// The test browser cannot take a phone's width or a touch pointer, so switch
// the matching media blocks of the real stylesheet on and read the cascade.
function emulate(condition: string): () => void {
  const matches: CSSMediaRule[] = [];
  const walk = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && rule.conditionText === condition) {
        matches.push(rule);
      }
      if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules);
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  for (const rule of matches) rule.media.mediaText = 'all';
  return () => {
    for (const rule of matches) rule.media.mediaText = condition;
  };
}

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
      assert
        .dom(`[data-component="${name}"] .eu-ac-title`)
        .includesText(title);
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
