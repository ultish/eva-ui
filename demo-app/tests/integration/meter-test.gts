import { find, findAll, render } from '@ember/test-helpers';
import { EvaMeter } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const jobs = (n: number) => `${n} jobs`;
const root = () => find('[role="meter"]') as HTMLElement;
const fill = () => find('.eu-mtr-fill') as HTMLElement;

module('Integration | Component | meter', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('it reports the reading as a meter, named by its label', async function (assert) {
    await render(
      <template>
        <EvaMeter @value={{64}} @label="CPU LOAD" @showValue={{true}} />
      </template>,
    );
    assert
      .dom('[role="meter"]')
      .hasAria('valuemin', '0')
      .hasAria('valuemax', '100')
      .hasAria('valuenow', '64')
      .hasAria('valuetext', '64%');
    const labelledBy = root().getAttribute('aria-labelledby')!;
    assert.dom(`#${labelledBy}`).hasText('CPU LOAD');
    assert.dom('.eu-mtr-val').hasText('64%');
    assert.strictEqual(fill().style.width, '64%');
  });

  test('without a label it is named Meter, or by aria-label, and has no head', async function (assert) {
    await render(
      <template>
        <EvaMeter @value={{1}} />
        <EvaMeter @value={{1}} aria-label="Disk" />
      </template>,
    );
    assert.deepEqual(
      findAll('[role="meter"]').map((el) => el.getAttribute('aria-label')),
      ['Meter', 'Disk'],
    );
    assert.dom('.eu-prog-head').doesNotExist();
  });

  test('the fill is clamped to the scale and formatValue writes the readout', async function (assert) {
    await render(
      <template>
        <EvaMeter
          @value={{900}}
          @max={{500}}
          @showValue={{true}}
          @formatValue={{jobs}}
        />
      </template>,
    );
    assert.strictEqual(fill().style.width, '100%');
    assert.dom('.eu-mtr-val').hasText('900 jobs');
    assert.dom('[role="meter"]').hasAria('valuetext', '900 jobs');
  });

  test('tone follows low, high and optimum, and @tone overrides it', async function (assert) {
    await render(
      <template>
        {{! low is good }}
        <EvaMeter @value={{10}} @low={{60}} @high={{85}} @optimum={{0}} />
        <EvaMeter @value={{64}} @low={{60}} @high={{85}} @optimum={{0}} />
        <EvaMeter @value={{90}} @low={{60}} @high={{85}} @optimum={{0}} />
        {{! high is good }}
        <EvaMeter @value={{10}} @low={{30}} @high={{60}} @optimum={{100}} />
        {{! middle is good }}
        <EvaMeter @value={{90}} @low={{30}} @high={{60}} />
        <EvaMeter @value={{90}} @tone="grey" />
      </template>,
    );
    assert.deepEqual(
      findAll('[role="meter"]').map((el) => [
        el.getAttribute('data-level'),
        el.getAttribute('data-tone'),
      ]),
      [
        ['optimum', 'mint'],
        ['suboptimal', 'amber'],
        ['critical', 'red'],
        ['critical', 'red'],
        ['suboptimal', 'amber'],
        ['optimum', 'grey'],
      ],
    );
  });

  test('marks and ticks sit at their values', async function (assert) {
    await render(
      <template>
        <EvaMeter @value={{5}} @low={{60}} @high={{85}} @ticks={{4}} />
      </template>,
    );
    assert.deepEqual(
      (findAll('.eu-mtr-mark') as HTMLElement[]).map(
        (el) => el.style.insetInlineStart,
      ),
      ['60%', '85%'],
    );
    assert.deepEqual(
      findAll('.eu-mtr-tick').map((el) => el.hasAttribute('data-major')),
      [true, false, true, false, true],
    );
  });

  test('segments draw cells, lit up to the reading', async function (assert) {
    await render(
      <template><EvaMeter @value={{64}} @segments={{10}} /></template>,
    );
    assert.dom('.eu-mtr-cell').exists({ count: 10 });
    assert.dom('.eu-mtr-cell[data-lit]').exists({ count: 6 });
    assert.dom('.eu-prog-track').doesNotExist();
  });

  for (const [theme, heights, color] of [
    ['eva-original', ['6px', '12px', '18px'], /^rgb\(240, 135, 36\)$/],
    [
      'eva-modern',
      ['4px', '5px', '10px'],
      /^color\(srgb 0\.8568\d* 0\.4588\d* 0\.25\d*\)$/,
    ],
    ['eva-mono', ['4px', '5px', '10px'], /^rgb\(200, 200, 200\)$/],
  ] as const) {
    test(`${theme}: the three sizes and the amber tone`, async function (assert) {
      await render(
        <template>
          <EvaMeter @value={{50}} @size="sm" @tone="amber" />
          <EvaMeter @value={{50}} @tone="amber" />
          <EvaMeter @value={{50}} @size="lg" @tone="amber" />
        </template>,
      );
      document.documentElement.dataset['theme'] = theme;
      assert.deepEqual(
        findAll('.eu-prog-track').map((el) => getComputedStyle(el).height),
        [...heights],
      );
      assert.true(color.test(getComputedStyle(fill()).backgroundColor));
    });
  }

  test('the fill eases to a new width in 160ms', async function (assert) {
    await render(<template><EvaMeter @value={{50}} /></template>);
    const style = getComputedStyle(fill());
    assert.strictEqual(style.transitionProperty, 'width');
    assert.strictEqual(style.transitionDuration, '0.16s');
  });
});
