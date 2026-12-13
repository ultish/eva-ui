import { render, waitUntil } from '@ember/test-helpers';
import { EvaHexField } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
import {
  ground,
  moves,
  preferReducedMotion,
} from 'demo-app/tests/helpers/canvas';

const canvas = () =>
  document.querySelector<HTMLCanvasElement>('.eu-atf canvas')!;
const text = (selector: string) =>
  document.querySelector(selector)?.textContent?.trim();

module('Integration | hex field', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('by default: a titled field between two bands', async function (assert) {
    await render(<template><EvaHexField /></template>);
    assert.dom('.eu-atf').hasAttribute('data-mode', 'operation');
    assert.dom('.eu-atf').doesNotHaveAttribute('data-bands');
    assert.dom('.eu-atf').doesNotHaveAttribute('data-frame');
    assert.dom('.eu-atf-band').exists({ count: 2 });
    assert.strictEqual(text('.eu-atf-headline'), 'FIELD ACTIVE');
    assert.dom('.eu-atf-rule').doesNotExist();
    assert
      .dom('canvas')
      .hasAttribute('role', 'img')
      .hasAttribute('aria-label', 'Hex field, operation, 74%');
  });

  test('every piece of chrome can be named or dropped', async function (assert) {
    const tags = [{ code: 'ZONE A-17', label: 'EDGE CACHE' }];
    const alarm = { line: 'AFFECTED AREA', word: 'ALERT' };
    await render(
      <template>
        <EvaHexField
          @mode="breach"
          @intensity={{86}}
          @eyebrow="KESTREL-04"
          @title="SHIELD BREACHED"
          @subtitle="ISOLATE THE ZONE"
          @nameplate="防壁"
          @bands="bottom"
          @frame={{false}}
          @tags={{tags}}
          @alarm={{alarm}}
        />
      </template>,
    );
    assert.dom('.eu-atf').hasAttribute('data-bands', 'bottom');
    assert.dom('.eu-atf').hasAttribute('data-frame', 'none');
    assert.dom('.eu-atf-band-top').doesNotExist();
    assert.strictEqual(text('.eu-atf-unit'), 'KESTREL-04');
    assert.strictEqual(text('.eu-atf-subline'), 'ISOLATE THE ZONE');
    assert.dom('.eu-atf-rule').exists();
    assert.strictEqual(text('.eu-atf-tag-code'), 'ZONE A-17');
    assert.strictEqual(text('.eu-atf-alarm-word'), 'ALERT');
    assert.dom('canvas').hasAttribute('aria-label', 'Hex field, breach, 86%');
  });

  test('@label={{false}} and @title={{null}} remove the labels', async function (assert) {
    const tags = [{ code: 'A', label: 'B' }];
    await render(
      <template>
        <EvaHexField @label={{false}} @tags={{tags}} />
        <EvaHexField @title={{null}} />
      </template>,
    );
    assert.dom('.eu-atf-plate-outer').doesNotExist();
    assert.dom('.eu-atf-tag').doesNotExist();
  });

  test('the canvas takes its skin from tokens and follows a theme change', async function (assert) {
    await render(
      <template>
        <div style="width: 320px">
          <EvaHexField @mode="spread" @spreadProgress={{0}} @label={{false}} />
        </div>
      </template>,
    );
    await waitUntil(() => ground(canvas()) === '5,5,6,255');
    assert.strictEqual(ground(canvas()), '5,5,6,255', 'original');
    for (const [theme, colour] of [
      ['eva-modern', '24,24,27,255'],
      ['eva-mono', '23,23,23,255'],
    ] as const) {
      document.documentElement.dataset['theme'] = theme;
      await waitUntil(() => ground(canvas()) === colour);
      assert.strictEqual(ground(canvas()), colour, theme);
    }
  });

  test('an app can restyle the canvas with a token', async function (assert) {
    await render(
      <template>
        <div style="width: 320px; --atf-spread-bg: rgb(1, 2, 3)">
          <EvaHexField @mode="spread" @spreadProgress={{0}} @label={{false}} />
        </div>
      </template>,
    );
    await waitUntil(() => ground(canvas()) === '1,2,3,255');
    assert.strictEqual(ground(canvas()), '1,2,3,255');
  });
  for (const reduce of [false, true]) {
    test(`the canvas ${reduce ? 'holds still' : 'animates'} when reduced motion is ${reduce ? 'on' : 'off'}`, async function (assert) {
      const restore = preferReducedMotion(reduce);
      try {
        await render(
          <template>
            <div style="width: 320px"><EvaHexField /></div>
          </template>,
        );
        assert.strictEqual(await moves(canvas()), !reduce);
      } finally {
        restore();
      }
    });
  }
});
