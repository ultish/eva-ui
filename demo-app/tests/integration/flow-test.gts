import { find, findAll, render, waitUntil } from '@ember/test-helpers';
import { EVA_FLOW_SAMPLE, EVA_FLOW_SAMPLE_FIT, EvaFlow } from 'eva-ember-flow';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
import './flow-layout.css';

const ready = () =>
  waitUntil(() =>
    document.querySelector('.react-flow__viewport[data-ready="true"]'),
  );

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
    assert.dom('.eu-flow-tag').exists({ count: 18 });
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
          const expectedX = side === 'left' ? anchorBox.left : anchorBox.right;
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
});
