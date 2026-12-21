import { render, waitUntil } from '@ember/test-helpers';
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
    assert.dom('.eu-flow-banner-word span').exists({ count: 4 });
    assert.dom('.eu-flow').hasStyle({ height: '560px' });
    assert.dom('.eu-flow-listing[data-state="breach"]').exists({ count: 1 });
  });
});
