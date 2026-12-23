import { click, find, findAll, visit } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

// Expected values are the computed styles of the live Eva pages
// (https://www.ff.bio/ui/evangelion/components/<name>); scripts/controls.mjs
// prints them side by side with the demo.
type Styles = Record<string, string>;

const style = (selector: string, props: string[]): Styles => {
  const computed = getComputedStyle(find(selector)!);
  return Object.fromEntries(
    props.map((prop) => [prop, computed.getPropertyValue(prop)]),
  );
};

const pseudo = (selector: string, which: string, prop: string) =>
  getComputedStyle(find(selector)!, which).getPropertyValue(prop);

// testem can neither hold the mouse down nor turn reduced motion on, so this
// reads the scale the stylesheets give the element while it is :active.
// scripts/popups.mjs checks the same with a real mouse.
const pressedScale = (selector: string, reducedMotion: boolean) => {
  const element = find(selector)!;
  let scale = 'none';
  const walk = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (
        rule instanceof CSSMediaRule &&
        rule.media.mediaText.includes('prefers-reduced-motion') &&
        !reducedMotion
      ) {
        continue;
      }
      if (
        rule instanceof CSSStyleRule &&
        rule.style.scale &&
        rule.selectorText.includes(':active') &&
        element.matches(rule.selectorText.replaceAll(':active', ''))
      ) {
        scale = rule.style.scale;
      }
      if ('cssRules' in rule) walk(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  return scale;
};

const primary = '[data-component="button"] .btn-primary';
const toggle = '[data-component="toggle-group"] .btn';
const joinItem = '[data-component="join"] .join-item';
// a bare `.toggle` also matches the header's Post FX switch
const demoSwitch = '.toggle:not([data-post-switch])';
const switchOff = `${demoSwitch}:not(:checked)`;

const THEMES = [
  {
    name: 'eva-original',
    segment: {
      'font-size': '12px',
      'font-weight': '700',
      'letter-spacing': '0.72px',
      height: '24px',
    },
    // Original's toggle keeps the label as written; Modern and Mono upper-case it
    toggleCase: 'none',
    ring: 'solid 2px rgb(244, 232, 220) 2px',
    label: '12px',
    button: { padding: '8px 14px', height: '33px' },
    disabled: {
      'background-color': 'rgb(11, 6, 7)',
      color: 'rgb(240, 135, 36)',
    },
    toggle: {
      'border-top-color': 'rgba(240, 135, 36, 0.5)',
      'background-color': 'rgb(11, 6, 7)',
      color: 'rgb(240, 135, 36)',
      'letter-spacing': '0.72px',
    },
    pressed: {
      'border-top-color': 'rgb(94, 227, 155)',
      'background-color': 'rgb(94, 227, 155)',
      color: 'rgb(5, 10, 7)',
    },
    switchOff: {
      'border-top-color': 'rgb(240, 135, 36)',
      'background-color': 'rgb(6, 4, 5)',
      color: 'rgb(240, 135, 36)',
    },
    progress: ['rgb(240, 135, 36)', 'rgb(94, 227, 155)', 'rgb(227, 28, 24)'],
  },
  {
    name: 'eva-modern',
    segment: {
      'font-size': '12px',
      'font-weight': '600',
      'letter-spacing': '0.6px',
      height: '26px',
    },
    toggleCase: 'uppercase',
    ring: 'solid 1px rgb(213, 180, 101) 2px',
    label: '11px',
    button: { padding: '0px 24px', height: '40px' },
    disabled: {
      'background-color': 'rgb(39, 39, 42)',
      color: 'rgb(250, 250, 250)',
    },
    toggle: {
      'border-top-color': 'rgba(255, 255, 255, 0.15)',
      'background-color': 'rgba(0, 0, 0, 0)',
      color: 'rgb(138, 115, 63)',
      'letter-spacing': '0.6px',
    },
    pressed: {
      'border-top-color': 'color(srgb 0.835294 0.705882 0.396078 / 0.38)',
      'background-color': 'color(srgb 0.835294 0.705882 0.396078 / 0.08)',
      color: 'rgb(213, 180, 101)',
    },
    switchOff: {
      'border-top-color': 'rgba(255, 255, 255, 0.15)',
      'background-color': 'rgba(0, 0, 0, 0)',
      color: 'rgb(113, 113, 123)',
    },
    progress: [
      'color(srgb 0.856863 0.458824 0.252941)',
      'rgb(213, 180, 101)',
      'rgb(224, 54, 28)',
    ],
  },
  {
    name: 'eva-mono',
    segment: {
      'font-size': '12px',
      'font-weight': '600',
      'letter-spacing': '0.6px',
      height: '26px',
    },
    toggleCase: 'uppercase',
    ring: 'solid 1px rgb(233, 233, 233) 2px',
    label: '11px',
    button: { padding: '0px 24px', height: '40px' },
    disabled: {
      'background-color': 'rgb(33, 33, 33)',
      color: 'rgb(255, 255, 255)',
    },
    toggle: {
      'border-top-color': 'rgba(255, 255, 255, 0.16)',
      'background-color': 'rgba(0, 0, 0, 0)',
      color: 'rgb(138, 138, 138)',
      'letter-spacing': '0.6px',
    },
    pressed: {
      'border-top-color': 'color(srgb 0.913725 0.913725 0.913725 / 0.38)',
      'background-color': 'color(srgb 0.913725 0.913725 0.913725 / 0.08)',
      color: 'rgb(233, 233, 233)',
    },
    switchOff: {
      'border-top-color': 'rgba(255, 255, 255, 0.16)',
      'background-color': 'rgba(0, 0, 0, 0)',
      color: 'rgb(95, 95, 95)',
    },
    progress: [
      'rgb(200, 200, 200)',
      'rgb(156, 156, 156)',
      'rgb(255, 255, 255)',
    ],
  },
];

module('Acceptance | controls', function (hooks) {
  setupApplicationTest(hooks);

  hooks.afterEach(() => localStorage.removeItem('eva-theme'));

  for (const theme of THEMES) {
    test(`${theme.name}: buttons and toggle group`, async function (assert) {
      await visit(`/actions?theme=${theme.name}`);

      assert.deepEqual(style(primary, ['padding', 'height']), theme.button);
      assert.deepEqual(
        style('[data-component="button"] .btn:disabled', [
          'background-color',
          'color',
          'opacity',
        ]),
        { ...theme.disabled, opacity: '0.36' },
      );
      assert.deepEqual(
        style(`${toggle}[aria-pressed="false"]`, [
          ...Object.keys(theme.toggle),
          'padding',
          'height',
          'font-size',
          'text-transform',
        ]),
        {
          ...theme.toggle,
          padding: '7px 11px',
          height: '28px',
          'font-size': '12px',
          'text-transform': theme.toggleCase,
        },
      );
      assert.deepEqual(
        style(`${toggle}[aria-pressed="true"]`, Object.keys(theme.pressed)),
        theme.pressed,
      );
    });

    test(`${theme.name}: segmented control items`, async function (assert) {
      await visit(`/actions?theme=${theme.name}`);

      assert.deepEqual(
        style('.eva-seg-item', Object.keys(theme.segment)),
        theme.segment,
      );
    });

    test(`${theme.name}: segmented and toggle items answer a press`, async function (assert) {
      await visit(`/actions?theme=${theme.name}`);

      for (const item of ['.eva-seg-item', toggle]) {
        assert.deepEqual(
          style(item, ['transition-property', 'transition-duration']),
          {
            'transition-property':
              'background-color, border-color, color, scale',
            'transition-duration': '0.12s, 0.12s, 0.12s, 0.12s',
          },
          item,
        );
        assert.strictEqual(pressedScale(item, false), '0.97', item);
        assert.strictEqual(pressedScale(item, true), 'none', item);
      }
    });

    test(`${theme.name}: buttons keep their press under reduced motion`, async function (assert) {
      await visit(`/actions?theme=${theme.name}`);

      // live .eu-btn only drops its transition, so it still shrinks, at once
      for (const item of [primary, joinItem]) {
        assert.strictEqual(pressedScale(item, false), '0.97', item);
        assert.strictEqual(pressedScale(item, true), '0.97', item);
      }
    });

    test(`${theme.name}: fields`, async function (assert) {
      await visit(`/forms?theme=${theme.name}`);

      const input = style('[data-component="input"] .input', [
        'padding',
        'height',
      ]);
      // 13px/1.4 text, 8px padding and a 1px frame around it
      assert.strictEqual(input['padding'], '8px 10px');
      // the input sits in Eva's group, which carries the frame
      const group = style('[data-component="input"] .eva-input-group', [
        'height',
      ]);
      assert.strictEqual(Math.round(parseFloat(group['height']!)), 36);
      assert.deepEqual(style('.textarea', ['padding']), {
        padding: '8px 10px',
      });
      assert.deepEqual(
        style('.select', ['padding-top', 'padding-left', 'height']),
        { 'padding-top': '8px', 'padding-left': '12px', height: '32px' },
      );
      assert.deepEqual(style('.fieldset-legend', ['font-size', 'padding']), {
        'font-size': theme.label,
        padding: '0px',
      });
    });

    test(`${theme.name}: checkbox, radio and switch`, async function (assert) {
      await visit(`/forms?theme=${theme.name}`);

      assert.strictEqual(pseudo('.checkbox', '::before', 'width'), '4px');
      assert.strictEqual(pseudo('.radio', '::before', 'width'), '8px');
      assert.deepEqual(style(switchOff, ['width', 'height', 'padding']), {
        width: '44px',
        height: '22px',
        padding: '2px',
      });
      for (const prop of ['width', 'height']) {
        assert.strictEqual(pseudo(switchOff, '::before', prop), '16px');
      }
      assert.deepEqual(
        style(switchOff, Object.keys(theme.switchOff)),
        theme.switchOff,
      );
    });

    test(`${theme.name}: progress tones`, async function (assert) {
      await visit(`/feedback?theme=${theme.name}`);

      const colors = [
        '.progress:not(.progress-success, .progress-error)',
        '.progress-success',
        '.progress-error',
      ].map((selector) => style(selector, ['color'])['color']);
      assert.deepEqual(colors, theme.progress);
    });

    test(`${theme.name}: keyboard focus draws Eva's ring`, async function (assert) {
      const pages = {
        actions: [primary, `${toggle}[aria-pressed="false"]`],
        forms: [
          '.checkbox',
          '.radio',
          demoSwitch,
          '.range',
          '[data-component="input"] .input',
          '.textarea',
          '.select',
        ],
      };
      for (const [page, selectors] of Object.entries(pages)) {
        await visit(`/${page}?theme=${theme.name}`);
        for (const selector of selectors) {
          const control = find(selector) as HTMLElement;
          control.focus({ focusVisible: true });
          const ring = style(selector, [
            'outline-style',
            'outline-width',
            'outline-color',
            'outline-offset',
          ]);
          assert.strictEqual(
            Object.values(ring).join(' '),
            theme.ring,
            selector,
          );
        }
      }
    });
  }

  test('the operator log textarea shows its text', async function (assert) {
    await visit('/forms');

    assert
      .dom('[data-component="input"] textarea')
      .hasValue('Pattern Blue detected at 380m. Counter-field standing by.');
  });

  test('toast messages are written in capitals, as on the live page', async function (assert) {
    await visit('/feedback');
    const messages = () =>
      findAll('.eva-toast-msg').map((el) => el.textContent);

    assert.deepEqual(messages(), ['BLOOD TYPE CONFIRMED: PATTERN BLUE']);

    await click('[data-toast="nominal"]');
    await click('[data-toast="warning"]');
    await click('[data-toast="emergency"]');

    assert.deepEqual(messages(), [
      'SYNC EXCEEDS 400% · BERSERK',
      'TARGET CLOSING · RANGE 280M',
      'COOLANT FLOOD COMPLETE (96%)',
    ]);
  });
});
