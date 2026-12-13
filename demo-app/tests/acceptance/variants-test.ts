import { click, find, visit } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';
import { THEMES } from 'eva-ember';

// Expected values are Eva's, read from the computed styles of the live card and
// badge pages (?theme=…&post=0) and reference/evangelion-react/styles.

const style = (selector: string, pseudo?: string) =>
  getComputedStyle(find(selector)!, pseudo);

type Vote = [vote: string, fill: string, ink: string];

const EVA = {
  'eva-original': {
    collapsible: 'rgb(11, 6, 7)',
    episode: ['rgb(5, 5, 5)', 'rgb(244, 241, 234)', 2],
    monolith: ['rgb(6, 6, 8)', 'rgba(230, 228, 222, 0.55)', 2],
    epSub: ['11px', '700', 'rgba(244, 241, 234, 0.7)'],
    monoTop: 'rgba(230, 228, 222, 0.6)',
    monoLabel: ['17px', 'rgb(227, 28, 24)'],
    chamberName: ['32px', '700'],
    votes: [
      ['approved', 'rgb(94, 233, 147)', 'rgb(6, 10, 8)'],
      ['rejected', 'rgb(184, 22, 12)', 'rgb(44, 4, 2)'],
      ['deliberating', 'rgb(123, 184, 245)', 'rgb(8, 20, 38)'],
    ] as Vote[],
    hazard:
      /repeating-linear-gradient\(-45deg, rgb\(227, 28, 24\).* 12px, rgb\(6, 4, 5\) 12px/,
    badges: {
      nominal: 'rgb(94, 227, 155)',
      emergency: 'rgb(227, 28, 24)',
      monolith: 'rgb(230, 228, 222)',
    },
  },
  'eva-modern': {
    collapsible: 'rgb(39, 39, 42)',
    episode: ['rgb(9, 9, 11)', 'rgba(255, 255, 255, 0.15)', 1],
    monolith: ['rgb(9, 9, 11)', 'rgba(255, 255, 255, 0.15)', 1],
    epSub: ['11px', '500', 'rgba(244, 241, 234, 0.7)'],
    monoTop: 'rgba(230, 228, 222, 0.6)',
    monoLabel: ['11px', 'rgb(224, 54, 28)'],
    chamberName: ['18px', '600'],
    votes: [
      [
        'approved',
        'color(srgb 0.307294 0.263294 0.163137)',
        'rgb(213, 180, 101)',
      ],
      [
        'rejected',
        'color(srgb 0.456863 0.123529 0.0764706)',
        'rgb(224, 54, 28)',
      ],
      [
        'deliberating',
        'color(srgb 0.194118 0.223529 0.405882)',
        'rgb(143, 155, 220)',
      ],
    ] as Vote[],
    hazard:
      /repeating-linear-gradient\(-45deg, rgb\(224, 54, 28\).* 1px, (transparent|rgba\(0, 0, 0, 0\)) 1px/,
    badges: {
      nominal: 'rgb(159, 159, 169)',
      emergency: 'rgb(224, 54, 28)',
      monolith: 'rgb(250, 250, 250)',
    },
  },
  'eva-mono': {
    collapsible: 'rgb(33, 33, 33)',
    episode: ['rgb(10, 10, 10)', 'rgba(255, 255, 255, 0.16)', 1],
    monolith: ['rgb(10, 10, 10)', 'rgba(255, 255, 255, 0.16)', 1],
    epSub: ['11px', '500', 'rgba(242, 242, 242, 0.7)'],
    monoTop: 'rgba(228, 228, 228, 0.6)',
    monoLabel: ['11px', 'rgb(255, 255, 255)'],
    chamberName: ['18px', '600'],
    votes: [
      [
        'approved',
        'color(srgb 0.336549 0.336549 0.336549)',
        'rgb(233, 233, 233)',
      ],
      [
        'rejected',
        'color(srgb 0.519608 0.519608 0.519608)',
        'rgb(255, 255, 255)',
      ],
      [
        'deliberating',
        'color(srgb 0.258824 0.258824 0.258824)',
        'rgb(180, 180, 180)',
      ],
    ] as Vote[],
    hazard:
      /repeating-linear-gradient\(-45deg, rgb\(255, 255, 255\).* 1px, (transparent|rgba\(0, 0, 0, 0\)) 1px/,
    badges: {
      nominal: 'rgb(161, 161, 161)',
      emergency: 'rgb(255, 255, 255)',
      monolith: 'rgb(255, 255, 255)',
    },
  },
};

module(
  'Acceptance | card variants, hazard bar, caption, badges',
  function (hooks) {
    setupApplicationTest(hooks);

    hooks.beforeEach(() => localStorage.removeItem('eva-theme'));
    hooks.afterEach(() => localStorage.removeItem('eva-theme'));

    for (const theme of THEMES) {
      const eva = EVA[theme];
      const surface = (selector: string) => {
        const drawn = style(selector);
        return [
          drawn.backgroundColor,
          drawn.borderTopColor,
          Math.floor(parseFloat(drawn.borderTopWidth)),
        ];
      };

      test(`${theme}: episode and monolith cards`, async function (assert) {
        await visit(`/data?theme=${theme}`);
        assert.deepEqual(surface('.eva-card-episode'), eva.episode);
        assert.deepEqual(surface('.eva-card-monolith'), eva.monolith);
        assert.strictEqual(style('.eva-ep-jp').fontSize, '40px');
        assert.strictEqual(
          style('.eva-ep-jp').transform,
          'matrix(0.76, 0, 0, 1, 0, 0)',
        );
        const sub = style('.eva-ep-sub');
        assert.deepEqual([sub.fontSize, sub.fontWeight, sub.color], eva.epSub);
        assert.strictEqual(style('.eva-mono-top').color, eva.monoTop);
        const numeral = style('.eva-mono-num');
        assert.strictEqual(numeral.fontSize, '84px');
        assert.strictEqual(numeral.color, 'rgba(0, 0, 0, 0)', 'outlined');
        assert.strictEqual(numeral.webkitTextStrokeWidth, '2px');
        const label = style('.eva-mono-label');
        assert.deepEqual([label.fontSize, label.borderTopColor], eva.monoLabel);
      });

      test(`${theme}: the chamber card is clipped and cycles its vote`, async function (assert) {
        await visit(`/data?theme=${theme}`);
        const card = '.eva-card-chamber';
        const name = style('.eva-chamber-name');
        assert.deepEqual([name.fontSize, name.fontWeight], eva.chamberName);
        assert.true(style(card).clipPath.startsWith('polygon('));
        for (const [vote, fill, ink] of eva.votes) {
          assert.dom(card).hasAttribute('data-vote', vote);
          assert.strictEqual(style(card).backgroundColor, fill, vote);
          assert.strictEqual(style(card).color, ink, vote);
          await click(card);
        }
        assert.dom(card).hasAttribute('data-vote', 'approved');
      });

      test(`${theme}: the collapsible panel is on Eva's surface`, async function (assert) {
        await visit(`/navigation?theme=${theme}`);
        assert.strictEqual(
          style('.eva-collapsible').backgroundColor,
          eva.collapsible,
        );
      });

      test(`${theme}: the standalone hazard bar and Japanese caption`, async function (assert) {
        await visit(`/feedback?theme=${theme}`);
        const bar = '[data-component="hazard"] .eva-hazard';
        assert.strictEqual(style(bar).height, '14px');
        assert.true(
          eva.hazard.test(style(bar).backgroundImage),
          style(bar).backgroundImage,
        );
        const caption = '[data-component="hazard"] .eva-jp';
        assert.strictEqual(style(caption).fontWeight, '800');
        assert.strictEqual(
          style(caption).transform,
          'matrix(0.8, 0, 0, 1, 0, 0)',
        );
        // a block-level caption shrinks to its text, so the squash stays put
        assert.ok(
          (find(caption) as HTMLElement).offsetWidth <
            (find(bar) as HTMLElement).offsetWidth / 2,
        );
      });

      test(`${theme}: badges under Eva's names`, async function (assert) {
        await visit(`/actions?theme=${theme}`);
        for (const [alias, colour] of Object.entries(eva.badges)) {
          assert.strictEqual(style(`.badge-${alias}`).color, colour, alias);
        }
      });
    }
  },
);
