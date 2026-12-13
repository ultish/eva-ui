import { find, findAll, render } from '@ember/test-helpers';
import { EvaEmergencyHex } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

module('Integration | Component | emergency-hex', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('by default it is a red 200px tile named EMERGENCY, with grain', async function (assert) {
    await render(<template><EvaEmergencyHex /></template>);
    assert
      .dom('svg')
      .hasAttribute('role', 'img')
      .hasAria('label', 'EMERGENCY')
      .hasAttribute('width', '200')
      .hasAttribute('height', '173.2')
      .hasAttribute('data-tone', 'red')
      .doesNotHaveAttribute('data-lit')
      .doesNotHaveAttribute('data-ignite');
    assert.dom('text').hasText('EMERGENCY');
    assert.dom('.eu-hex-grain').hasAttribute('style', '--hex-grain: 0.26');
  });

  test('word, size, tone, lit and ignite are applied', async function (assert) {
    await render(
      <template>
        <EvaEmergencyHex
          @word="LOCKDOWN"
          @size={{100}}
          @tone="amber"
          @lit={{true}}
          @ignite={{true}}
        />
      </template>,
    );
    assert
      .dom('svg')
      .hasAria('label', 'LOCKDOWN')
      .hasAttribute('width', '100')
      .hasAttribute('height', '86.6')
      .hasAttribute('data-tone', 'amber')
      .hasAttribute('data-lit')
      .hasAttribute('data-ignite');
    const plate = getComputedStyle(find('.eu-hex-plate')!);
    assert.strictEqual(plate.animationName, 'eu-hex-strike');
  });

  test('a decorative tile is hidden from assistive technology', async function (assert) {
    await render(<template><EvaEmergencyHex @decorative={{true}} /></template>);
    assert
      .dom('svg')
      .hasAria('hidden', 'true')
      .doesNotHaveAttribute('role')
      .doesNotHaveAttribute('aria-label');
  });

  test('grain can be set from 0 to 1 or turned off', async function (assert) {
    await render(
      <template>
        <EvaEmergencyHex @grain={{5}} />
        <EvaEmergencyHex @grain={{0.5}} />
        <EvaEmergencyHex @grain={{false}} />
      </template>,
    );
    assert.deepEqual(
      findAll('.eu-hex-grain').map((el) => el.getAttribute('style')),
      ['--hex-grain: 1', '--hex-grain: 0.5'],
    );
    const ids = findAll('pattern').map((el) => el.id);
    assert.strictEqual(new Set(ids).size, 2, 'each tile has its own texture');
  });

  test('Original is a solid plate; Modern and Mono a hairline outline', async function (assert) {
    await render(<template><EvaEmergencyHex /></template>);
    const plate = () => getComputedStyle(find('.eu-hex-plate')!);
    document.documentElement.dataset['theme'] = 'eva-original';
    assert.strictEqual(plate().fill, 'rgb(255, 34, 20)');
    assert.strictEqual(plate().stroke, 'none');
    document.documentElement.dataset['theme'] = 'eva-modern';
    assert.strictEqual(plate().stroke, 'rgb(224, 54, 28)');
    document.documentElement.dataset['theme'] = 'eva-mono';
    assert.strictEqual(plate().stroke, 'rgb(255, 255, 255)');
  });
});
