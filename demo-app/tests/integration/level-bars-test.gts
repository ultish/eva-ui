import { find, findAll, render } from '@ember/test-helpers';
import { EvaLevelBars } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const COLUMNS = [
  { key: 'a', label: 'DISK 1', value: 86 },
  { key: 'b', label: 'DISK 2', value: 34 },
  { key: 'c', label: 'DISK 3', value: 0 },
  { key: 'd', label: 'DISK 4', value: 1, max: 1000, tone: 'amber' as const },
];
const lit = () =>
  findAll('[role="meter"]').map(
    (el) => el.querySelectorAll('[data-lit="true"]').length,
  );

module('Integration | Component | level-bars', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('it is a named group with one meter per column', async function (assert) {
    await render(
      <template>
        <EvaLevelBars
          @label="FREE SPACE"
          @columns={{COLUMNS}}
          @threshold={{55}}
          @thresholdLabel="MIN 55%"
        />
      </template>,
    );
    assert.dom('[role="group"]').hasAria('label', 'FREE SPACE');
    assert.deepEqual(
      findAll('[role="meter"]').map((el) => [
        el.getAttribute('aria-label'),
        el.getAttribute('aria-valuenow'),
        el.getAttribute('aria-valuemax'),
        el.getAttribute('aria-valuetext'),
      ]),
      [
        ['DISK 1', '86', '100', '86%'],
        ['DISK 2', '34', '100', '34%, below threshold'],
        ['DISK 3', '0', '100', '0%, below threshold'],
        ['DISK 4', '1', '1000', '0%, below threshold'],
      ],
    );
    assert.deepEqual(lit(), [7, 3, 0, 1], 'any reading above 0 lights a cell');
    assert.dom('.eu-life-head .eu-txt-alert').hasText('MIN 55%');
    assert.strictEqual(
      (find('.eu-safety-line') as HTMLElement).style.bottom,
      '55%',
    );
    assert.deepEqual(
      findAll('.eu-life-lbl').map((el) => el.getAttribute('data-bad')),
      ['false', 'true', 'true', 'false'],
      'an explicit tone is not turned red',
    );
  });

  test('the threshold line, the labels and the heading can be left out', async function (assert) {
    await render(
      <template>
        <EvaLevelBars
          @columns={{COLUMNS}}
          @threshold={{55}}
          @thresholdLine={{false}}
          @labels={{false}}
          @segments={{4}}
          aria-label="Disks"
        />
      </template>,
    );
    assert.dom('[role="group"]').hasAria('label', 'Disks');
    assert.dom('.eu-safety-line').doesNotExist();
    assert.dom('.eu-mtr-lb-labels').doesNotExist();
    assert.dom('.eu-life-head').doesNotExist();
    assert.dom('.eu-life-seg').exists({ count: 16 });
    assert.dom('.eu-life-seg[data-bad="true"]').exists({ count: 8 });
  });

  for (const [theme, ok, bad, amber] of [
    [
      'eva-original',
      'rgb(94, 227, 155)',
      'rgb(227, 28, 24)',
      'rgb(240, 135, 36)',
    ],
    ['eva-mono', null, null, null],
  ] as const) {
    test(`${theme}: lit cells are coloured by their state`, async function (assert) {
      await render(
        <template>
          <EvaLevelBars @columns={{COLUMNS}} @threshold={{55}} />
        </template>,
      );
      document.documentElement.dataset['theme'] = theme;
      const cell = (i: number) =>
        getComputedStyle(
          findAll('[role="meter"]')[i]!.querySelector('[data-lit="true"]')!,
        );
      if (ok) {
        assert.strictEqual(cell(0).backgroundColor, ok);
        assert.strictEqual(cell(1).backgroundColor, bad);
        assert.strictEqual(cell(3).backgroundColor, amber);
      } else {
        assert.strictEqual(cell(1).borderTopColor, 'rgb(255, 255, 255)');
        assert.strictEqual(cell(3).borderTopColor, 'rgb(200, 200, 200)');
      }
    });
  }
});
