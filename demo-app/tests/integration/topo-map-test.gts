import { click, find, findAll, render, settled, triggerEvent, waitUntil } from '@ember/test-helpers';
import { EvaTopoMap, type EvaTopoMarker } from 'eva-ember-topo';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const MARKERS: EvaTopoMarker[] = [
  { id: 'a', label: 'ALPHA', detail: 'first site', x: -0.3, z: 0.2, tone: 'red', altitude: 100 },
  { id: 'b', label: 'BRAVO', x: 0.4, z: -0.2, tone: 'mint' },
];
const hdr = { title: 'TOPOLOGY', subtitle: 'SECTOR 07' };
const SURFACE = { type: 'custom' as const, seed: 3, range: [0, 2000] as [number, number] };

const nativeRaf = window.requestAnimationFrame.bind(window);
const frame = () => new Promise((r) => nativeRaf(() => r(null)));
const canvasOf = () => find('.eu-tm-canvas') as HTMLCanvasElement;

module('Integration | Component | topo map', function (hooks) {
  setupRenderingTest(hooks);
  hooks.afterEach(() => {
    document.documentElement.dataset.theme = 'eva-original';
  });

  test('view buttons are a pressed-state group and report the choice', async function (assert) {
    const picked: string[] = [];
    const onViewChange = (v: string) => picked.push(v);
    await render(
      <template>
        <EvaTopoMap @surface={{SURFACE}} @markers={{MARKERS}} @onViewChange={{onViewChange}} />
      </template>,
    );
    const pressed = () =>
      findAll('.eu-tm-view-btn[aria-pressed="true"]').map((b) => b.textContent!.trim());
    assert.deepEqual(pressed(), ['3D']);
    const top = findAll('.eu-tm-view-btn').find((b) => b.textContent!.trim() === 'TOP')!;
    await click(top);
    assert.deepEqual(picked, ['top']);
    assert.deepEqual(pressed(), ['TOP'], 'uncontrolled view follows the click');
    assert.dom('.eu-tm').hasAttribute('role', 'region');
  });

  test('a marker opens its callout on hover and pins on click', async function (assert) {
    await render(
      <template>
        <EvaTopoMap @surface={{SURFACE}} @markers={{MARKERS}} @height={{360}} />
      </template>,
    );
    assert.dom('.eu-tm-hotspot').exists({ count: 2 });
    assert.dom('.eu-tm-callout-name').doesNotExist('nothing is displayed before a hover');
    const alpha = find('.eu-tm-hotspot')!;
    assert.true(alpha.getAttribute('aria-label')!.startsWith('ALPHA, coordinates -0.30, 0.20'));
    await triggerEvent(alpha, 'pointerenter');
    assert.dom('.eu-tm-callout-name').hasText('ALPHA');
    assert.dom('.eu-tm-callout-detail').hasText('first site');
    assert.dom('.eu-tm-callout-meta').includesText('GRID -0.30, +0.20 · VAL');
    assert.dom('.eu-tm-callout-tag').doesNotExist();
    await click(alpha);
    assert.dom(alpha).hasAttribute('aria-pressed', 'true');
    assert.dom('.eu-tm-callout-tag').hasText('PINNED');
    await triggerEvent(alpha, 'pointerleave');
    assert.dom('.eu-tm-callout-name').hasText('ALPHA', 'the pin keeps the callout');
    await click(alpha);
    assert.dom(alpha).hasAttribute('aria-pressed', 'false');
    assert.dom('.eu-tm-callout-name').doesNotExist();
  });

  test('the canvas skin comes from the theme tokens and follows a theme change', async function (assert) {
    document.documentElement.dataset.theme = 'eva-original';
    await render(<template><EvaTopoMap @surface={{SURFACE}} @height={{240}} /></template>);
    await waitUntil(() => canvasOf().dataset['skin'], { timeout: 4000 });
    assert.strictEqual(canvasOf().dataset['skin'], '#020503', 'Original bed');
    document.documentElement.dataset.theme = 'eva-modern';
    await waitUntil(() => canvasOf().dataset['skin'] === '#121215', { timeout: 4000 });
    assert.strictEqual(canvasOf().dataset['skin'], '#121215', 'Modern bed');
    document.documentElement.dataset.theme = 'eva-mono';
    await waitUntil(() => canvasOf().dataset['skin'] === '#121212', { timeout: 4000 });
    assert.strictEqual(canvasOf().dataset['skin'], '#121212', 'Mono bed');
  });

  test('leaving the page stops the animation loop and loses the WebGL context', async function (assert) {
    const raf = window.requestAnimationFrame;
    let scheduled = 0;
    let counting = false;
    window.requestAnimationFrame = (cb) => {
      if (counting) scheduled++;
      return raf.call(window, cb);
    };
    try {
      await render(
        <template>
          <EvaTopoMap @surface={{SURFACE}} @autoRotate={{true}} @height={{240}} />
        </template>,
      );
      const canvas = canvasOf();
      await waitUntil(() => canvas.dataset['skin'], { timeout: 4000 });
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        assert.ok(true, 'reduced motion: no loop to stop');
      }
      const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
      assert.ok(gl, 'the map drew with WebGL');
      assert.false(gl!.isContextLost(), 'context is live while mounted');
      await render(<template>{{! left the page }}</template>);
      await settled();
      await frame();
      counting = true;
      await frame();
      await frame();
      await frame();
      counting = false;
      assert.strictEqual(scheduled, 0, 'no frame is requested after the map is gone');
      assert.true(gl!.isContextLost(), 'the WebGL context was released');
    } finally {
      window.requestAnimationFrame = raf;
    }
  });

  for (const [theme, title] of [
    ['eva-original', { size: '15px', line: '16.5px' }],
    ['eva-modern', { size: '14px', line: '20px' }],
    ['eva-mono', { size: '14px', line: '20px' }],
  ] as const) {
    test(`${theme}: header type matches the live page`, async function (assert) {
      document.documentElement.dataset.theme = theme;
      await render(
        <template>
          <EvaTopoMap @surface={{SURFACE}} @header={{hdr}} @height={{200}} />
        </template>,
      );
      const root = getComputedStyle(find('.eu-tm')!);
      assert.strictEqual(root.fontSize, '14px');
      assert.strictEqual(root.lineHeight, '20px');
      const t = getComputedStyle(find('.eu-tm-title')!);
      assert.strictEqual(t.fontSize, title.size);
      assert.strictEqual(t.lineHeight, title.line);
      const family = (el: Element) => getComputedStyle(el).fontFamily;
      if (theme !== 'eva-original') {
        assert.strictEqual(family(find('.eu-tm-sub')!), family(find('.eu-tm')!), 'sub inherits the sans family');
        assert.strictEqual(family(find('.eu-tm-view-btn')!), family(find('.eu-tm')!), 'buttons inherit the sans family');
      }
    });
  }
});
