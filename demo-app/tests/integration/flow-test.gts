import {
  click,
  find,
  findAll,
  render,
  settled,
  waitUntil,
} from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import {
  EVA_FLOW_SAMPLE,
  EVA_FLOW_SAMPLE_FIT,
  EvaFlow,
  type EvaFlowInstance,
} from 'eva-ember-flow';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const ready = () =>
  waitUntil(() =>
    document.querySelector('.react-flow__viewport[data-ready="true"]'),
  );

const cell = (id: string) => `.eu-flow-cell[data-cell-id="${id}"]`;
const port = (id: string) => `.eu-flow-port[data-cell-id="${id}"]`;
const edge = (id: string) => `.react-flow__edge[data-id="${id}"] .eu-flow-edge`;
const listing = '.react-flow__node[data-id="qprog"] .eu-flow-listing';
const matrix = () =>
  new DOMMatrix(getComputedStyle(find('.react-flow__viewport')!).transform);

class Breached {
  @tracked ids: string[] = [];
}

module('Integration | Component | flow', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('the sample graph draws its six nodes, 90 cells and seven links', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} />
      </template>,
    );
    await ready();
    assert.dom('.react-flow__node').exists({ count: 6 });
    assert.dom('.eu-flow-stack').exists({ count: 4 });
    assert.dom('.eu-flow-listing').exists({ count: 2 });
    assert.dom('.eu-flow-cell').exists({ count: 90 });
    assert.dom('.react-flow__edge').exists({ count: 7 });
    assert.dom('.eu-flow-name').exists({ count: 3 });
    assert.dom('.eu-flow-tag').exists({ count: 17 });
    assert.dom('.eu-flow-listing-title').hasText('Q-prog');
    assert.dom('.eu-flow-banner-word span').exists({ count: 4 });
    assert.dom('.eu-flow').hasStyle({ height: '560px' });
    assert.dom('.eu-flow-listing[data-state="breach"]').exists({ count: 1 });
  });

  for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
    test(`all seven SVG links meet their named endpoints in ${theme}`, async function (assert) {
      document.documentElement.dataset['theme'] = theme;
      await render(
        <template>
          <EvaFlow
            @graph={{EVA_FLOW_SAMPLE}}
            @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}}
          />
        </template>,
      );
      await ready();
      assert.strictEqual(EVA_FLOW_SAMPLE.links.length, 7);
      // screen px per graph px: the camera zoom, shrunk again by #ember-testing
      const frame = find('.eu-flow') as HTMLElement;
      const graphPx =
        (matrix().a * frame.getBoundingClientRect().width) / frame.offsetWidth;

      for (const link of EVA_FLOW_SAMPLE.links) {
        const paths = findAll(
          `.react-flow__edge[data-id="${CSS.escape(link.id)}"] .eu-flow-edge`,
        );
        const count = link.double ? 2 : 1;
        assert.strictEqual(
          paths.length,
          count,
          `${link.id} has ${count} visible stroke(s)`,
        );
        if (paths.length !== count) continue;

        const endpoints = [
          { ref: link.from, side: link.fromSide ?? 'right', start: true },
          { ref: link.to, side: link.toSide ?? 'left', start: false },
        ];
        for (const { ref, side, start } of endpoints) {
          const [nodeId, cellId] = ref.split('.', 2) as [string, string];
          const cell = find(
            `.react-flow__node[data-id="${CSS.escape(nodeId)}"] [data-cell-id="${CSS.escape(cellId)}"]`,
          );
          assert.ok(cell, `${link.id} names the rendered endpoint ${ref}`);
          if (!cell) continue;

          const cellBox = cell.getBoundingClientRect();
          const row = cell.closest('.eu-flow-row');
          const anchor =
            side === 'left'
              ? row
              : row?.querySelector('.eu-flow-label, .eu-flow-label-anchor');
          const anchorBox = (anchor ?? cell).getBoundingClientRect();
          // Eva hangs the right handle 3 graph px past the label (right: -3px).
          const expectedX =
            side === 'left' ? anchorBox.left : anchorBox.right + 3 * graphPx;
          const expectedY = cellBox.top + cellBox.height / 2;

          // The two strokes of a double link straddle its centerline.
          const points = paths.map((element) => {
            const path = element as SVGPathElement;
            return path
              .getPointAtLength(start ? 0 : path.getTotalLength())
              .matrixTransform(path.getScreenCTM()!);
          });
          const x = points.reduce((sum, point) => sum + point.x, 0) / count;
          const y = points.reduce((sum, point) => sum + point.y, 0) / count;
          const distance = Math.hypot(x - expectedX, y - expectedY);
          assert.true(
            distance < 1,
            `${link.id} meets ${ref} on the ${side} (${distance.toFixed(2)} CSS px off)`,
          );
        }
      }
    });
  }

  test('cell clicks report breaches without bubbling to node selection', async function (assert) {
    const state = new Breached();
    const change = (ids: string[]) => (state.ids = ids);
    const ancestorClicks: EventTarget[] = [];
    const recordClick = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest('.react-flow__node')
      ) {
        ancestorClicks.push(event.target);
      }
    };

    await render(
      <template>
        <EvaFlow
          @graph={{EVA_FLOW_SAMPLE}}
          @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}}
          @breached={{state.ids}}
          @onBreachedChange={{change}}
          {{on "click" recordClick}}
        />
      </template>,
    );
    await ready();
    await click('.react-flow__node[data-id="dma"] .eu-flow-name');
    assert.strictEqual(ancestorClicks.length, 1, 'ordinary node clicks bubble');
    await click(cell('d8'));
    assert.deepEqual(state.ids, ['d8']);
    assert.dom(cell('d8')).hasAttribute('aria-checked', 'true');
    assert.dom(edge('dma-kr')).hasAttribute('data-state', 'ok');
    await click(cell('k1'));
    assert.deepEqual(state.ids, ['d8', 'k1']);
    assert.dom(edge('dma-kr')).hasAttribute('data-state', 'breach');
    assert.dom(edge('main-dma-a')).hasAttribute('data-state', 'ok');
    await click(cell('d8'));
    assert.deepEqual(state.ids, ['k1']);
    assert.dom(cell('d8')).hasAttribute('aria-checked', 'false');
    assert.dom(edge('dma-kr')).hasAttribute('data-state', 'ok');
    assert.strictEqual(
      ancestorClicks.length,
      1,
      'flips leave ancestor click handlers alone',
    );
    assert.deepEqual(
      findAll('.react-flow__node.selected').map((node) =>
        node.getAttribute('data-id'),
      ),
      ['dma'],
      'only the ordinary click selected',
    );
  });

  for (const rule of ['both', 'either'] as const) {
    test(`${rule} tracks edge breaches while listing lines keep their identity`, async function (assert) {
      const state = new Breached();
      const change = (ids: string[]) => (state.ids = ids);
      const lines = () => findAll('.eu-flow-line');
      await render(
        <template>
          <EvaFlow
            @graph={{EVA_FLOW_SAMPLE}}
            @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}}
            @breached={{state.ids}}
            @onBreachedChange={{change}}
            @edgeBreach={{rule}}
          />
        </template>,
      );
      await ready();
      const originalLines = lines();
      assert.strictEqual(originalLines.length, 190);
      assert.dom(listing).hasAttribute('data-state', 'ok');

      await click(cell('k0'));
      assert.deepEqual(state.ids, ['k0']);
      assert
        .dom(edge('kr-q-a'))
        .hasAttribute('data-state', rule === 'either' ? 'breach' : 'ok');
      assert.dom(listing).hasAttribute('data-state', 'ok');

      state.ids = ['k0', 'q0'];
      await settled();
      assert.dom(listing).hasAttribute('data-state', 'breach');
      assert.dom(port('q0')).hasAttribute('data-state', 'breach');
      assert.dom(edge('kr-q-a') + '[data-state="breach"]').exists({ count: 2 });
      assert.dom(edge('kr-q-b')).hasAttribute('data-state', 'ok');
      const updatedLines = lines();
      assert.strictEqual(updatedLines.length, originalLines.length);
      assert.true(
        updatedLines.every((line, index) => line === originalLines[index]),
        'both listings retain all their line elements',
      );

      state.ids = ['q0'];
      await settled();
      assert
        .dom(edge('kr-q-a'))
        .hasAttribute('data-state', rule === 'either' ? 'breach' : 'ok');
      state.ids = [];
      await settled();
      assert.dom(listing).hasAttribute('data-state', 'ok');
      assert
        .dom('.react-flow__node[data-id="trace"] .eu-flow-listing')
        .hasAttribute('data-state', 'breach');
    });
  }

  test('background pan and zoom change the camera before FIT restores it', async function (assert) {
    let flow: EvaFlowInstance | undefined;
    const onInit = (instance: EvaFlowInstance) => {
      flow = instance;
    };
    await render(
      <template>
        <EvaFlow
          @graph={{EVA_FLOW_SAMPLE}}
          @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}}
          @onInit={{onInit}}
        />
      </template>,
    );
    await ready();
    const fitted = matrix();
    const frame = find('.eu-flow')!;
    const { left, top } = frame.getBoundingClientRect();
    const start = { clientX: left + 8, clientY: top + 8 };
    const end = { clientX: start.clientX + 45, clientY: start.clientY + 25 };
    const dispatch = (
      target: EventTarget,
      type: string,
      point: typeof start,
      buttons: number,
    ) =>
      target.dispatchEvent(
        new MouseEvent(type, {
          ...point,
          buttons,
          bubbles: true,
          view: window,
        }),
      );

    dispatch(frame, 'mousedown', start, 1);
    dispatch(window, 'mousemove', end, 1);
    dispatch(window, 'mouseup', end, 0);
    await settled();
    const panned = matrix();
    assert.true(
      Math.abs(panned.e - fitted.e - 45) < 0.01,
      'pan moves 45 pixels right',
    );
    assert.true(
      Math.abs(panned.f - fitted.f - 25) < 0.01,
      'pan moves 25 pixels down',
    );
    assert.strictEqual(panned.a, fitted.a, 'pan preserves scale');

    const zoomIn = '.react-flow__controls-zoomin';
    await click(zoomIn);
    const zoomed = matrix();
    assert.true(
      Math.abs(zoomed.a / fitted.a - 1.2) < 0.001,
      'zoom in scales by 1.2',
    );
    await click('.react-flow__controls-zoomout');
    assert.true(
      Math.abs(matrix().a - fitted.a) < 0.001,
      'zoom out restores the scale',
    );
    await click(zoomIn);
    await click('.react-flow__controls-fitview');
    const restored = matrix();
    assert.true(Math.abs(restored.a - fitted.a) < 0.001, 'FIT restores scale');
    assert.true(
      Math.abs(restored.e - fitted.e) < 0.01,
      'FIT restores horizontal translation',
    );
    assert.true(
      Math.abs(restored.f - fitted.f) < 0.01,
      'FIT restores vertical translation',
    );

    assert.ok(flow, 'the caller receives the camera once fitted');
    if (!flow) throw new Error('EvaFlow did not initialize its camera');
    flow.fitView({ nodes: [{ id: 'dma' }] });
    await settled();
    const dmaFit = matrix();
    const viewport = flow.getViewport();
    assert.true(dmaFit.a > restored.a, 'fitting just DMA enlarges it');
    assert.true(
      Math.abs(viewport.zoom - dmaFit.a) < 0.001,
      'the camera API reports the rendered scale',
    );
    const dma = find(
      '.react-flow__node[data-id="dma"]',
    )!.getBoundingClientRect();
    const bounds = frame.getBoundingClientRect();
    assert.true(
      Math.abs(dma.left + dma.width / 2 - bounds.left - bounds.width / 2) < 1,
      'FIT centers DMA horizontally',
    );
    assert.true(
      Math.abs(dma.top + dma.height / 2 - bounds.top - bounds.height / 2) < 1,
      'FIT centers DMA vertically',
    );
  });

  test('on a narrow screen the first view and FIT frame the leftmost fitted stack', async function (assert) {
    const original = window.matchMedia.bind(window);
    const query = new EventTarget() as EventTarget & { matches: boolean };
    query.matches = true;
    window.matchMedia = (text: string) =>
      text === '(max-width: 600px)'
        ? (query as unknown as MediaQueryList)
        : original(text);
    try {
      await render(
        <template>
          <div style="width: 340px">
            <EvaFlow
              @graph={{EVA_FLOW_SAMPLE}}
              @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}}
            />
          </div>
        </template>,
      );
      await ready();
      // sync (x 172) is the leftmost stack of the fitted nodes; dma is at x 236.
      // How much of the frame it fills along its tighter side, and how far its
      // centre sits from the frame's.
      const sync = () => {
        const frame = find('.eu-flow')!.getBoundingClientRect();
        const node = find(
          '.react-flow__node[data-id="sync"]',
        )!.getBoundingClientRect();
        return {
          fill: Math.max(node.width / frame.width, node.height / frame.height),
          dx: Math.abs(
            node.left + node.width / 2 - frame.left - frame.width / 2,
          ),
          dy: Math.abs(
            node.top + node.height / 2 - frame.top - frame.height / 2,
          ),
        };
      };
      const framed = (when: string) => {
        const { fill, dx, dy } = sync();
        assert.true(
          dx < 1,
          `${when}: SYNC is centred (${dx.toFixed(2)}, ${dy.toFixed(2)})`,
        );
        assert.true(
          dy < 1,
          `${when}: SYNC is centred (${dx.toFixed(2)}, ${dy.toFixed(2)})`,
        );
        assert.true(
          fill > 0.75,
          `${when}: SYNC fills the frame (${fill.toFixed(2)})`,
        );
        assert.true(
          fill < 0.95,
          `${when}: SYNC fills the frame (${fill.toFixed(2)})`,
        );
      };
      framed('first view');
      const first = matrix().toString();
      await click('.react-flow__controls-zoomin');
      assert.notStrictEqual(matrix().toString(), first);
      await click('.react-flow__controls-fitview');
      assert.strictEqual(
        matrix().toString(),
        first,
        'FIT returns to the phone view',
      );

      const phoneZoom = matrix().a;
      query.matches = false;
      query.dispatchEvent(new Event('change'));
      await settled();
      assert.true(
        matrix().a < phoneZoom * 0.75,
        'a wide screen fits all four nodes',
      );
      query.matches = true;
      query.dispatchEvent(new Event('change'));
      await settled();
      framed('narrowed again');
    } finally {
      window.matchMedia = original;
    }
  });

  test('the camera controls are icons that stay inside their buttons', async function (assert) {
    await render(<template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} /></template>);
    await ready();
    for (const label of ['Zoom In', 'Zoom Out', 'Fit View']) {
      const button = find(
        `.eu-flow-controls button[aria-label="${label}"]`,
      ) as HTMLElement;
      assert.strictEqual(
        button.textContent?.trim(),
        '',
        `${label} has no text to spill`,
      );
      const icon = button.querySelector('svg')!.getBoundingClientRect();
      assert.true(
        icon.width > 0,
        `${label} icon is ${icon.width}x${icon.height}`,
      );
      assert.true(
        icon.width <= 11,
        `${label} icon is ${icon.width}x${icon.height}`,
      );
      assert.true(
        icon.height > 0,
        `${label} icon is ${icon.width}x${icon.height}`,
      );
      assert.true(
        icon.height <= 11,
        `${label} icon is ${icon.width}x${icon.height}`,
      );
    }
  });
});
