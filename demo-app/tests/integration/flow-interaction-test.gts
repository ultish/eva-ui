import {
  click,
  render,
  settled,
  triggerEvent,
  triggerKeyEvent,
  waitUntil,
} from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import {
  EVA_FLOW_SAMPLE,
  EVA_FLOW_SAMPLE_FIT,
  EvaFlow,
  type EvaFlowGraph,
} from 'eva-ember-flow';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
const frame = () => document.querySelector<HTMLElement>('.eu-flow')!;
const viewport = () =>
  document.querySelector<HTMLElement>('.react-flow__viewport')!;
const cell = (id: string) =>
  document.querySelector<HTMLElement>(`[data-cell-id="${id}"]`)!;
const row = (id: string) => cell(id).closest<HTMLElement>('.eu-flow-row')!;
const node = (id: string) =>
  document.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)!;
const edge = (id: string) =>
  document.querySelector<SVGPathElement>(`[data-id="${id}"] .eu-flow-edge`)!;
const matrix = () => new DOMMatrix(getComputedStyle(viewport()).transform);
const ready = () =>
  waitUntil(
    () =>
      document
        .querySelector('.react-flow__viewport')
        ?.getAttribute('data-ready') === 'true',
    {
      timeout: 3000,
    },
  );

class Breached {
  @tracked ids: string[] = [];
}

module('Integration | Component | flow interaction', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('a node drags by its own body, and a click without movement does not move it', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} />
      </template>,
    );
    await ready();
    const before = node('kr').getBoundingClientRect();
    const body = node('kr').querySelector<HTMLElement>('.eu-flow-column')!;
    const at = body.getBoundingClientRect();
    const pt = {
      clientX: at.left + 5,
      clientY: at.top + 20,
      pointerId: 1,
      button: 0,
      isPrimary: true,
    };
    await triggerEvent(body, 'pointerdown', pt);
    await triggerEvent(document, 'pointermove', {
      ...pt,
      clientX: pt.clientX + 40,
      clientY: pt.clientY + 25,
    });
    await triggerEvent(document, 'pointerup', {
      ...pt,
      clientX: pt.clientX + 40,
      clientY: pt.clientY + 25,
    });
    const after = node('kr').getBoundingClientRect();
    assert.true(
      Math.abs(after.left - before.left - 40) < 1,
      `moved 40px right (${after.left - before.left}, zoom ${matrix().a})`,
    );
    assert.true(Math.abs(after.top - before.top - 25) < 1, 'moved 25px down');
    await new Promise((r) => setTimeout(r, 10));
    await click(body);
    assert.true(
      Math.abs(node('kr').getBoundingClientRect().left - after.left) < 0.5,
      'a plain click stays put',
    );
    assert.dom(node('kr')).hasClass('selected');
    assert.dom(node('dma')).doesNotHaveClass('selected');
  });

  test('a link follows its node when the node is dragged', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} />
      </template>,
    );
    await ready();
    const d0 = edge('dma-kr').getAttribute('d');
    const body = node('kr').querySelector<HTMLElement>('.eu-flow-column')!;
    const at = body.getBoundingClientRect();
    const pt = {
      clientX: at.left + 5,
      clientY: at.top + 20,
      pointerId: 1,
      button: 0,
      isPrimary: true,
    };
    await triggerEvent(body, 'pointerdown', pt);
    await triggerEvent(document, 'pointermove', {
      ...pt,
      clientY: pt.clientY + 60,
    });
    await triggerEvent(document, 'pointerup', {
      ...pt,
      clientY: pt.clientY + 60,
    });
    assert.notStrictEqual(edge('dma-kr').getAttribute('d'), d0);
  });

  test('arrow keys nudge a selected node and Escape clears the selection', async function (assert) {
    await render(<template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} /></template>);
    await ready();
    node('kr').focus();
    await triggerKeyEvent(node('kr'), 'keydown', 'Enter');
    assert.dom(node('kr')).hasClass('selected');
    const x = node('kr').getBoundingClientRect().left;
    await triggerKeyEvent(node('kr'), 'keydown', 'ArrowRight');
    assert.true(
      node('kr').getBoundingClientRect().left > x,
      'ArrowRight moves it right',
    );
    await triggerKeyEvent(node('kr'), 'keydown', 'Escape');
    assert.dom(node('kr')).doesNotHaveClass('selected');
  });

  const multi = { metaKey: true, ctrlKey: true };
  const selected = () =>
    Array.from(
      document.querySelectorAll<HTMLElement>('.react-flow__node.selected'),
      (n) => n.dataset['id']!,
    ).sort();
  const body = (id: string) =>
    node(id).querySelector<HTMLElement>('.eu-flow-column')!;
  const pointer = async (
    from: Element,
    dx: number,
    dy: number,
    extra: object = {},
    at?: { x: number; y: number },
  ) => {
    const box = from.getBoundingClientRect();
    const x = at?.x ?? box.left + 4;
    const y = at?.y ?? box.top + box.height / 2;
    const pt = { pointerId: 1, button: 0, isPrimary: true, ...extra };
    await triggerEvent(from, 'pointerdown', { ...pt, clientX: x, clientY: y });
    await triggerEvent(document, 'pointermove', {
      ...pt,
      clientX: x + dx,
      clientY: y + dy,
    });
    await triggerEvent(document, 'pointerup', {
      ...pt,
      clientX: x + dx,
      clientY: y + dy,
    });
    await new Promise((r) => setTimeout(r, 10));
  };
  const draw = async (graph = EVA_FLOW_SAMPLE) => {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <EvaFlow @graph={{graph}} @fitViewOptions={{fit}} /><input
          data-test-field
        />
      </template>,
    );
    await ready();
  };

  test('the multi-select key adds and removes nodes; a plain click replaces the selection', async function (assert) {
    await draw();
    await click(body('kr'));
    await click(body('dma'), multi);
    assert.deepEqual(selected(), ['dma', 'kr']);
    await click(body('kr'));
    assert.deepEqual(
      selected(),
      ['dma', 'kr'],
      'a plain click on one of them keeps both',
    );
    await click(body('kr'), multi);
    assert.deepEqual(selected(), ['dma']);
    await click(body('sync'));
    assert.deepEqual(selected(), ['sync']);
  });

  test('a click on a flipping cell leaves the selection alone, and a drag from it selects the node', async function (assert) {
    const state = new Breached();
    const change = (ids: string[]) => (state.ids = ids);
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <EvaFlow
          @graph={{EVA_FLOW_SAMPLE}}
          @fitViewOptions={{fit}}
          @breached={{state.ids}}
          @onBreachedChange={{change}}
        />
      </template>,
    );
    await ready();
    await click(cell('k1'));
    assert.deepEqual(state.ids, ['k1']);
    assert.deepEqual(
      selected(),
      [],
      'the cell takes the click, so React Flow never sees it on the node',
    );
    await click(body('dma'));
    await click(cell('k1'));
    assert.deepEqual(state.ids, []);
    assert.deepEqual(selected(), ['dma']);
    await pointer(cell('k1'), 30, 0);
    assert.deepEqual(selected(), ['kr']);
    assert.deepEqual(state.ids, [], 'a drag flips nothing');
  });

  test('a click on a cell that does not flip selects its node', async function (assert) {
    await draw();
    await click(cell('k1'));
    assert.deepEqual(selected(), ['kr']);
  });

  test('a selected node is raised above the others, and an edge or pane click drops the selection', async function (assert) {
    await draw();
    await click(body('kr'));
    assert.strictEqual(getComputedStyle(node('kr')).zIndex, '1000');
    assert.notStrictEqual(getComputedStyle(node('dma')).zIndex, '1000');
    await click('.react-flow__edge[data-id="kr-q-a"]');
    assert.deepEqual(selected(), []);
    assert.dom('.react-flow__edge.selected').doesNotExist();
    await click(body('kr'));
    await click('.react-flow__pane');
    assert.deepEqual(selected(), []);
  });

  test('dragging selects the node, and dragging a selected node takes the whole selection', async function (assert) {
    await draw();
    await pointer(body('kr'), 30, 20);
    assert.deepEqual(selected(), ['kr']);
    await click(body('dma'), multi);
    const before = [
      node('kr').getBoundingClientRect().left,
      node('dma').getBoundingClientRect().left,
    ];
    await pointer(body('dma'), 30, 0);
    assert.true(
      Math.abs(node('kr').getBoundingClientRect().left - before[0]! - 30) < 1,
      'kr came along',
    );
    assert.true(
      Math.abs(node('dma').getBoundingClientRect().left - before[1]! - 30) < 1,
    );
    const x = node('kr').getBoundingClientRect().left;
    await triggerKeyEvent(node('dma'), 'keydown', 'ArrowRight');
    assert.true(
      node('kr').getBoundingClientRect().left > x,
      'a keyboard nudge moves both',
    );
  });

  test('Shift-drag draws a box that selects the nodes inside it, then drags them as one', async function (assert) {
    await draw();
    const k = node('kr').getBoundingClientRect();
    const pane = document.querySelector('.react-flow__pane')!;
    const pt = { pointerId: 1, button: 0, shiftKey: true, isPrimary: true };
    await triggerEvent(pane, 'pointerdown', {
      ...pt,
      clientX: k.left - 3,
      clientY: k.top - 3,
    });
    await triggerEvent(document, 'pointermove', {
      ...pt,
      clientX: k.right + 3,
      clientY: k.bottom + 3,
    });
    assert.dom('.react-flow__selection').exists();
    for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
      document.documentElement.dataset['theme'] = theme;
      const look = getComputedStyle(
        document.querySelector('.react-flow__selection')!,
      );
      assert.strictEqual(
        look.borderTopStyle,
        'dashed',
        `${theme} draws a dashed box`,
      );
      assert.strictEqual(
        look.backgroundColor === 'rgba(0, 0, 0, 0)',
        theme !== 'eva-original',
        `${theme} box fill`,
      );
    }
    document.documentElement.dataset['theme'] = 'eva-original';
    await triggerEvent(document, 'pointerup', {
      ...pt,
      clientX: k.right + 3,
      clientY: k.bottom + 3,
    });
    assert.dom('.react-flow__selection').doesNotExist();
    assert.deepEqual(selected(), ['kr']);
    assert.dom('.react-flow__nodesselection-rect').isFocused();
    await new Promise((r) => setTimeout(r, 10));
    const x = node('kr').getBoundingClientRect().left;
    await pointer(
      document.querySelector('.react-flow__nodesselection-rect')!,
      25,
      0,
    );
    assert.true(
      Math.abs(node('kr').getBoundingClientRect().left - x - 25) < 1,
      'the outline drags its nodes',
    );
  });

  test('Backspace removes the selected nodes and their links, but not while typing', async function (assert) {
    await draw();
    await click(body('kr'));
    await triggerKeyEvent('[data-test-field]', 'keydown', 'Backspace');
    assert.dom('.react-flow__node').exists({ count: 6 });
    await triggerKeyEvent(document.body, 'keydown', 'Backspace');
    assert.dom('.react-flow__node').exists({ count: 5 });
    assert.dom('.react-flow__node[data-id="kr"]').doesNotExist();
    assert
      .dom('.react-flow__edge')
      .exists({ count: 3 }, 'the four links of kr went too');
  });

  test('a finger on a node drags it, not the page, but only when interactive', async function (assert) {
    await draw();
    assert.strictEqual(getComputedStyle(node('kr')).touchAction, 'none');
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @interactive={{false}} />
      </template>,
    );
    await ready();
    assert.notStrictEqual(getComputedStyle(node('kr')).touchAction, 'none');
  });

  test('interactive={{false}} is a still picture: no controls, no drag, no switches', async function (assert) {
    const noop = () => {};
    await render(
      <template>
        <EvaFlow
          @graph={{EVA_FLOW_SAMPLE}}
          @interactive={{false}}
          @onBreachedChange={{noop}}
        />
      </template>,
    );
    await ready();
    assert.dom('.eu-flow-controls').doesNotExist();
    assert.dom('.eu-flow-cell[role="switch"]').doesNotExist();
    const before = node('kr').getBoundingClientRect();
    const body = node('kr').querySelector<HTMLElement>('.eu-flow-column')!;
    const at = body.getBoundingClientRect();
    const pt = {
      clientX: at.left + 5,
      clientY: at.top + 20,
      pointerId: 1,
      button: 0,
      isPrimary: true,
    };
    await triggerEvent(body, 'pointerdown', pt);
    await triggerEvent(document, 'pointermove', {
      ...pt,
      clientX: pt.clientX + 40,
    });
    await triggerEvent(document, 'pointerup', {
      ...pt,
      clientX: pt.clientX + 40,
    });
    assert.strictEqual(node('kr').getBoundingClientRect().left, before.left);
  });

  const flowEl = () => document.querySelector<HTMLElement>('.react-flow')!;
  const centre = (r: DOMRect) => ({
    x: r.x + r.width / 2,
    y: r.y + r.height / 2,
  });
  const inView = (el: Element) => {
    const a = el.getBoundingClientRect();
    const f = flowEl().getBoundingClientRect();
    return (
      a.right > f.left &&
      a.left < f.right &&
      a.bottom > f.top &&
      a.top < f.bottom
    );
  };
  const zoomTo = async (selector: string) => {
    const button = () => document.querySelector<HTMLButtonElement>(selector)!;
    for (let i = 0; i < 30 && !button().disabled; i++) await click(button());
  };
  const narrowFlow = async () => {
    const fit = EVA_FLOW_SAMPLE_FIT;
    const change = () => {};
    await render(
      <template>
        <div style="width: 360px">
          <EvaFlow
            @graph={{EVA_FLOW_SAMPLE}}
            @fitViewOptions={{fit}}
            @onBreachedChange={{change}}
            @phoneFit={{false}}
          />
        </div>
      </template>,
    );
    await ready();
  };

  test('zoom in and out disable at the zoom limits, and the panel is the Control Panel', async function (assert) {
    await narrowFlow();
    assert.dom('.eu-flow-controls').hasAttribute('aria-label', 'Control Panel');
    assert.dom('.react-flow__controls-zoomin').isNotDisabled();
    assert.dom('.react-flow__controls-zoomout').isNotDisabled();
    await zoomTo('.react-flow__controls-zoomin');
    assert.strictEqual(matrix().a, 4);
    assert.dom('.react-flow__controls-zoomin').isDisabled();
    assert.dom('.react-flow__controls-zoomout').isNotDisabled();
    await zoomTo('.react-flow__controls-zoomout');
    assert.strictEqual(matrix().a, 0.2);
    assert.dom('.react-flow__controls-zoomout').isDisabled();
    assert.dom('.react-flow__controls-zoomin').isNotDisabled();
  });

  test('focusing a node outside the view pans to centre it at the same zoom, and the frame never scrolls', async function (assert) {
    await narrowFlow();
    await zoomTo('.react-flow__controls-zoomin');
    assert.false(
      inView(node('trace')),
      'precondition: the node is out of view',
    );
    node('trace').focus();
    await settled();
    await waitUntil(() => inView(node('trace')), { timeout: 2000 });
    const at = centre(node('trace').getBoundingClientRect());
    const want = centre(flowEl().getBoundingClientRect());
    assert.true(
      Math.abs(at.x - want.x) < 2 && Math.abs(at.y - want.y) < 2,
      `centred: ${at.x},${at.y} vs ${want.x},${want.y}`,
    );
    assert.strictEqual(matrix().a, 4);
    assert.deepEqual([flowEl().scrollLeft, flowEl().scrollTop], [0, 0]);
  });

  test('focusing a cell outside the view brings it into view without scrolling the frame', async function (assert) {
    await narrowFlow();
    await zoomTo('.react-flow__controls-zoomin');
    for (const id of ['s26', 'd0']) {
      cell(id).focus();
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      assert.true(inView(cell(id)), `${id} is in view`);
      assert.true(
        inView(cell(id).closest('.react-flow__node')!),
        `${id}'s node is in view`,
      );
      assert.deepEqual(
        [flowEl().scrollLeft, flowEl().scrollTop],
        [0, 0],
        `${id}: no scroll`,
      );
    }
    flowEl().scrollTop = 40;
    flowEl().scrollLeft = 40;
    await waitUntil(
      () => flowEl().scrollTop === 0 && flowEl().scrollLeft === 0,
      { timeout: 1000 },
    );
    assert.deepEqual([flowEl().scrollLeft, flowEl().scrollTop], [0, 0]);
  });

  test('the frame, nodes and links are described to assistive technology as React Flow does', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} />
      </template>,
    );
    await ready();
    assert.dom('.react-flow').hasAttribute('role', 'application');
    const describedBy = node('dma').getAttribute('aria-describedby')!;
    assert
      .dom(`#${describedBy}`)
      .hasText(
        'Press enter or space to select a node. You can then use the arrow keys to move the node around. Press delete to remove it and escape to cancel.',
      );
    assert.dom(`#${describedBy}`).isNotVisible();
    assert
      .dom('.react-flow__edge[data-id="dma-kr"]')
      .hasAttribute('role', 'img')
      .hasAttribute('aria-label', 'Edge from dma to kr');
    assert
      .dom('.react-flow__edge[data-id="dma-kr"]')
      .hasClass('selectable')
      .hasClass('react-flow__edge-evaLink');
    await triggerKeyEvent(node('dma'), 'keydown', 'Enter');
    await triggerKeyEvent(node('dma'), 'keydown', 'ArrowRight');
    assert
      .dom('.react-flow [aria-live="assertive"]')
      .hasText('Moved selected node right. New position, x: 241, y: -34');
  });

  test('a still picture keeps its nodes focusable but never selects or moves them, and two flows keep apart', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    const still: EvaFlowGraph = {
      nodes: [
        {
          id: 'a',
          type: 'stack',
          position: { x: 0, y: 0 },
          cells: [{ id: 'a0' }],
        },
      ],
      links: [],
    };
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} />
        <EvaFlow @graph={{still}} @interactive={{false}} @height={{300}} />
      </template>,
    );
    await waitUntil(
      () => document.querySelectorAll('[data-ready="true"]').length === 2,
      { timeout: 3000 },
    );
    const a = node('a');
    assert.dom(a).hasAttribute('tabindex', '0');
    const before = a.style.transform;
    await triggerKeyEvent(a, 'keydown', 'Enter');
    await triggerKeyEvent(a, 'keydown', 'ArrowRight');
    assert.dom(a).doesNotHaveClass('selected').doesNotHaveClass('nopan');
    assert.strictEqual(a.style.transform, before);
    await click(node('dma'));
    await triggerKeyEvent(document.body, 'keydown', 'Backspace');
    assert.dom('.react-flow__node[data-id="dma"]').doesNotExist();
    assert.dom('.react-flow__node[data-id="a"]').exists();
    const ids = Array.from(
      document.querySelectorAll('.eu-flow [id]'),
      (e) => e.id,
    );
    assert.strictEqual(
      new Set(ids).size,
      ids.length,
      `ids are unique: ${ids.join(' ')}`,
    );
    assert.strictEqual(ids.length, 2, 'one node description each');
  });

  const key = (
    type: string,
    k: string,
    code: string,
    on: Element = document.body,
  ) => {
    const e = new KeyboardEvent(type, {
      key: k,
      code,
      bubbles: true,
      cancelable: true,
    });
    on.dispatchEvent(e);
    return e;
  };
  const dragPane = async () => {
    const pane = document.querySelector<HTMLElement>('.react-flow__pane')!;
    const r = pane.getBoundingClientRect();
    const at = (type: string, on: EventTarget, dx: number) =>
      on.dispatchEvent(
        new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          view: window,
          button: 0,
          clientX: r.x + 20 + dx,
          clientY: r.y + 20 + dx,
        }),
      );
    at('mousedown', pane, 0);
    at('mousemove', window, 40);
    at('mouseup', window, 40);
    await settled();
  };

  test('holding Space pans even a still picture, Shift marks the pane, and buttons keep their Space', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <button type="button">other</button>
        <EvaFlow
          @graph={{EVA_FLOW_SAMPLE}}
          @fitViewOptions={{fit}}
          @interactive={{false}}
        />
      </template>,
    );
    await ready();
    const before = viewport().style.transform;
    await dragPane();
    assert.strictEqual(
      viewport().style.transform,
      before,
      'a still picture does not drag',
    );
    assert.true(
      key('keydown', ' ', 'Space').defaultPrevented,
      'Space does not scroll the page',
    );
    await settled();
    assert.dom('.react-flow__pane').hasClass('draggable');
    await dragPane();
    assert.notStrictEqual(
      viewport().style.transform,
      before,
      'Space-drag pans',
    );
    key('keyup', ' ', 'Space');
    await settled();
    assert.dom('.react-flow__pane').doesNotHaveClass('draggable');
    const other = document.querySelector('#ember-testing button')!;
    assert.false(
      key('keydown', ' ', 'Space', other).defaultPrevented,
      'a button keeps its Space',
    );
    key('keyup', ' ', 'Space', other);
    key('keydown', 'Shift', 'ShiftLeft');
    await settled();
    assert.dom('.react-flow__pane').hasClass('selection');
    assert.strictEqual(
      getComputedStyle(document.querySelector('.react-flow__pane')!).cursor,
      'pointer',
    );
    key('keyup', 'Shift', 'ShiftLeft');
    await settled();
    assert.dom('.react-flow__pane').doesNotHaveClass('selection');
  });
});
