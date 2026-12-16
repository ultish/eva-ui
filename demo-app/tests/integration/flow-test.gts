import { click, render, settled, triggerEvent, triggerKeyEvent, waitUntil } from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import {
  EVA_FLOW_SAMPLE,
  EVA_FLOW_SAMPLE_FIT,
  EvaFlow,
  EvaFlowIntrusion,
  evaFlowLinkTravel,
  evaFlowRng,
  planEvaFlowIntrusion,
} from 'eva-ember-flow';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const frame = () => document.querySelector<HTMLElement>('.eu-flow')!;
const viewport = () => document.querySelector<HTMLElement>('.react-flow__viewport')!;
const cell = (id: string) =>
  document.querySelector<HTMLElement>(`[data-cell-id="${id}"]`)!;
const row = (id: string) => cell(id).closest<HTMLElement>('.eu-flow-row')!;
const edge = (id: string) =>
  document.querySelector<SVGPathElement>(`[data-id="${id}"] .eu-flow-edge`)!;
const node = (id: string) =>
  document.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)!;
const matrix = () => new DOMMatrix(getComputedStyle(viewport()).transform);
const ready = () =>
  waitUntil(() => document.querySelector('.react-flow__viewport')?.getAttribute('data-ready') === 'true', {
    timeout: 3000,
  });

const sheetRules = (list: CSSRuleList, out: CSSRule[] = []): CSSRule[] => {
  for (const r of Array.from(list)) {
    out.push(r);
    const inner = (r as CSSGroupingRule).cssRules;
    if (inner) sheetRules(inner, out);
  }
  return out;
};
const allRules = () => document.styleSheets.length
  ? Array.from(document.styleSheets).flatMap((sh) => {
      try { return sheetRules(sh.cssRules); } catch { return []; }
    })
  : [];
const keyframes = (name: string) =>
  allRules().find((r): r is CSSKeyframesRule => r instanceof CSSKeyframesRule && r.name === name);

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
    await render(<template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} /></template>);
    await ready();
    assert.dom('.react-flow__node').exists({ count: 6 });
    assert.dom('.eu-flow-stack').exists({ count: 4 });
    assert.dom('.eu-flow-listing').exists({ count: 2 });
    assert.dom('.eu-flow-cell').exists({ count: 90 });
    assert.dom('.react-flow__edge').exists({ count: 7 });
    assert.dom('.eu-flow-name').exists({ count: 3 });
    assert.dom('.eu-flow-banner-word span').exists({ count: 4 });
    assert.dom(frame()).hasStyle({ height: '560px' });
    assert.dom('.eu-flow-listing[data-state="breach"]').exists({ count: 1 });
  });

  test('every link starts and ends on the cells it names', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(<template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} /></template>);
    await ready();
    const path = edge('dma-kr');
    const [from, to] = path.getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number).reduce<number[][]>(
      (acc, n, i) => (i % 2 ? (acc[acc.length - 1]!.push(n), acc) : [...acc, [n]]),
      [],
    ) as [number[], number[]];
    const vp = matrix();
    // the test frame is shown scaled down, so map local coordinates through it
    const host = frame().getBoundingClientRect();
    const k = host.width / frame().offsetWidth;
    const screen = (p: number[]) => ({ x: (vp.e + p[0]! * vp.a) * k, y: (vp.f + p[1]! * vp.a) * k });
    const start = screen(from);
    const end = screen(to);
    const src = cell('d8').getBoundingClientRect();
    const dst = cell('k1').getBoundingClientRect();
    // leaves the right of dma's label for the left edge of kr's cell row
    assert.true(Math.abs(host.top + start.y - (src.top + src.height / 2)) < 2, 'starts level with dma.d8');
    assert.true(host.left + start.x > src.right, 'starts to the right of the cell, at the end of its label');
    assert.true(Math.abs(host.top + end.y - (dst.top + dst.height / 2)) < 2, `ends level with kr.k1 (${host.top + end.y} vs ${dst.top + dst.height / 2}; start ${host.top + start.y} vs ${src.top + src.height / 2})`);
    assert.true(host.left + end.x < dst.left, 'ends to the left of the cell');
    assert.strictEqual(edge('kr-q-a').closest('g')!.querySelectorAll('.eu-flow-edge').length, 2, 'a double link is two lines');
    assert.dom(edge('kr-q-b')).hasAttribute('data-weight', '3');
  });

  test('clicking a cell flips it, reports the new list, and a link reddens only when both ends are down', async function (assert) {
    const state = new Breached();
    const change = (ids: string[]) => (state.ids = ids);
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} @breached={{state.ids}} @onBreachedChange={{change}} />
      </template>,
    );
    await ready();
    assert.dom(frame()).doesNotHaveAttribute('data-intrusion');
    assert.dom(cell('d8')).hasAttribute('role', 'switch').hasAttribute('aria-checked', 'false').hasAttribute('tabindex', '0');
    assert.dom(cell('d8')).hasAttribute('aria-label', 'close: ok');
    await click(cell('d8'));
    assert.deepEqual(state.ids, ['d8']);
    assert.dom(row('d8')).hasAttribute('data-state', 'breach');
    assert.dom(cell('d8')).hasAttribute('aria-checked', 'true').hasAttribute('aria-label', 'close: breach');
    assert.dom(frame()).hasAttribute('data-intrusion');
    assert.dom(edge('dma-kr')).hasAttribute('data-state', 'ok');
    assert.dom('.react-flow__edge[data-id="dma-kr"] .eu-flow-packet').exists({ count: 1 }, 'a packet races from the end that fell');
    assert.dom('.react-flow__edge[data-id="dma-kr"] .eu-flow-packet').hasAttribute('data-dir', 'fwd');
    await click(cell('k1'));
    assert.deepEqual(state.ids, ['d8', 'k1']);
    assert.dom(edge('dma-kr')).hasAttribute('data-state', 'breach');
    assert.dom('.react-flow__edge[data-id="dma-kr"] .eu-flow-packet').doesNotExist();
    assert.dom(edge('main-dma-a')).hasAttribute('data-state', 'ok');
    await click(cell('d8'));
    assert.deepEqual(state.ids, ['k1']);
    assert.dom(row('d8')).hasAttribute('data-state', 'ok');
  });

  test('edgeBreach either reddens a link as soon as one end falls', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    const d8only = ['d8'];
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} @edgeBreach="either" @breached={{d8only}} />
      </template>,
    );
    await ready();
    assert.dom(edge('dma-kr')).hasAttribute('data-state', 'breach');
    assert.dom(edge('sync-kr')).hasAttribute('data-state', 'ok');
  });

  test('a cell takes Enter and Space from the keyboard, and Enter does not select its node', async function (assert) {
    const state = new Breached();
    const change = (ids: string[]) => (state.ids = ids);
    await render(
      <template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @breached={{state.ids}} @onBreachedChange={{change}} /></template>,
    );
    await ready();
    cell('s3').focus();
    await triggerKeyEvent(cell('s3'), 'keydown', 'Enter');
    assert.deepEqual(state.ids, ['s3']);
    await triggerKeyEvent(cell('s3'), 'keydown', ' ');
    assert.deepEqual(state.ids, []);
    await triggerKeyEvent(cell('s3'), 'keydown', 'Q');
    assert.deepEqual(state.ids, [], 'other keys do nothing');
    assert.dom('.react-flow__node.selected').doesNotExist();
  });

  test('without @onBreachedChange the cells are not switches', async function (assert) {
    await render(<template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} /></template>);
    await ready();
    assert.dom('.eu-flow-cell[role="switch"]').doesNotExist();
    await click(cell('d8'));
    assert.dom(row('d8')).hasAttribute('data-state', 'ok');
  });

  test('the zoom controls zoom in and out by the same step, and fit view returns to the fitted frame', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(<template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} /></template>);
    await ready();
    const fitted = matrix();
    assert.dom('.eu-flow-controls .react-flow__controls-button').exists({ count: 3 });
    assert.dom('.react-flow__controls-zoomin').hasAttribute('aria-label', 'Zoom In');
    await click('.react-flow__controls-zoomin');
    await waitUntil(() => matrix().a > fitted.a * 1.1);
    const zoomed = matrix().a;
    assert.true(zoomed > fitted.a * 1.1, 'zoom in enlarges');
    await click('.react-flow__controls-zoomout');
    await waitUntil(() => matrix().a < zoomed * 0.95);
    assert.true(Math.abs(matrix().a - fitted.a) < 0.02, 'zoom out undoes it');
    await click('.react-flow__controls-zoomin');
    await click('.react-flow__controls-zoomin');
    await click('.react-flow__controls-fitview');
    await waitUntil(() => Math.abs(matrix().a - fitted.a) < 0.001);
    assert.true(Math.abs(matrix().e - fitted.e) < 1 && Math.abs(matrix().f - fitted.f) < 1, 'fit view restores the pan');
  });

  test('a node drags by its own body, and a click without movement does not move it', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(<template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} /></template>);
    await ready();
    const before = node('kr').getBoundingClientRect();
    const body = node('kr').querySelector<HTMLElement>('.eu-flow-column')!;
    const at = body.getBoundingClientRect();
    const pt = { clientX: at.left + 5, clientY: at.top + 20, pointerId: 1, button: 0, isPrimary: true };
    await triggerEvent(body, 'pointerdown', pt);
    await triggerEvent(document, 'pointermove', { ...pt, clientX: pt.clientX + 40, clientY: pt.clientY + 25 });
    await triggerEvent(document, 'pointerup', { ...pt, clientX: pt.clientX + 40, clientY: pt.clientY + 25 });
    const after = node('kr').getBoundingClientRect();
    assert.true(Math.abs(after.left - before.left - 40) < 1, `moved 40px right (${after.left - before.left}, zoom ${matrix().a})`);
    assert.true(Math.abs(after.top - before.top - 25) < 1, 'moved 25px down');
    await new Promise((r) => setTimeout(r, 10));
    await click(body);
    assert.true(Math.abs(node('kr').getBoundingClientRect().left - after.left) < 0.5, 'a plain click stays put');
    assert.dom(node('kr')).hasClass('selected');
    assert.dom(node('dma')).doesNotHaveClass('selected');
  });

  test('a link follows its node when the node is dragged', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(<template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} /></template>);
    await ready();
    const d0 = edge('dma-kr').getAttribute('d');
    const body = node('kr').querySelector<HTMLElement>('.eu-flow-column')!;
    const at = body.getBoundingClientRect();
    const pt = { clientX: at.left + 5, clientY: at.top + 20, pointerId: 1, button: 0, isPrimary: true };
    await triggerEvent(body, 'pointerdown', pt);
    await triggerEvent(document, 'pointermove', { ...pt, clientY: pt.clientY + 60 });
    await triggerEvent(document, 'pointerup', { ...pt, clientY: pt.clientY + 60 });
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
    assert.true(node('kr').getBoundingClientRect().left > x, 'ArrowRight moves it right');
    await triggerKeyEvent(node('kr'), 'keydown', 'Escape');
    assert.dom(node('kr')).doesNotHaveClass('selected');
  });

  const multi = { metaKey: true, ctrlKey: true };
  const selected = () =>
    Array.from(document.querySelectorAll<HTMLElement>('.react-flow__node.selected'), (n) => n.dataset['id']!).sort();
  const body = (id: string) => node(id).querySelector<HTMLElement>('.eu-flow-column')!;
  const pointer = async (from: Element, dx: number, dy: number, extra: object = {}, at?: { x: number; y: number }) => {
    const box = from.getBoundingClientRect();
    const x = at?.x ?? box.left + 4;
    const y = at?.y ?? box.top + box.height / 2;
    const pt = { pointerId: 1, button: 0, isPrimary: true, ...extra };
    await triggerEvent(from, 'pointerdown', { ...pt, clientX: x, clientY: y });
    await triggerEvent(document, 'pointermove', { ...pt, clientX: x + dx, clientY: y + dy });
    await triggerEvent(document, 'pointerup', { ...pt, clientX: x + dx, clientY: y + dy });
    await new Promise((r) => setTimeout(r, 10));
  };
  const draw = async (graph = EVA_FLOW_SAMPLE) => {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(<template><EvaFlow @graph={{graph}} @fitViewOptions={{fit}} /><input data-test-field /></template>);
    await ready();
  };

  test('the multi-select key adds and removes nodes; a plain click replaces the selection', async function (assert) {
    await draw();
    await click(body('kr'));
    await click(body('dma'), multi);
    assert.deepEqual(selected(), ['dma', 'kr']);
    await click(body('kr'));
    assert.deepEqual(selected(), ['dma', 'kr'], 'a plain click on one of them keeps both');
    await click(body('kr'), multi);
    assert.deepEqual(selected(), ['dma']);
    await click(body('sync'));
    assert.deepEqual(selected(), ['sync']);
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
    const before = [node('kr').getBoundingClientRect().left, node('dma').getBoundingClientRect().left];
    await pointer(body('dma'), 30, 0);
    assert.true(Math.abs(node('kr').getBoundingClientRect().left - before[0]! - 30) < 1, 'kr came along');
    assert.true(Math.abs(node('dma').getBoundingClientRect().left - before[1]! - 30) < 1);
    const x = node('kr').getBoundingClientRect().left;
    await triggerKeyEvent(node('dma'), 'keydown', 'ArrowRight');
    assert.true(node('kr').getBoundingClientRect().left > x, 'a keyboard nudge moves both');
  });

  test('Shift-drag draws a box that selects the nodes inside it, then drags them as one', async function (assert) {
    await draw();
    const k = node('kr').getBoundingClientRect();
    const pane = document.querySelector('.react-flow__pane')!;
    const pt = { pointerId: 1, button: 0, shiftKey: true, isPrimary: true };
    await triggerEvent(pane, 'pointerdown', { ...pt, clientX: k.left - 3, clientY: k.top - 3 });
    await triggerEvent(document, 'pointermove', { ...pt, clientX: k.right + 3, clientY: k.bottom + 3 });
    assert.dom('.react-flow__selection').exists();
    for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
      document.documentElement.dataset['theme'] = theme;
      const look = getComputedStyle(document.querySelector('.react-flow__selection')!);
      assert.strictEqual(look.borderTopStyle, 'dashed', `${theme} draws a dashed box`);
      assert.strictEqual(look.backgroundColor === 'rgba(0, 0, 0, 0)', theme !== 'eva-original', `${theme} box fill`);
    }
    document.documentElement.dataset['theme'] = 'eva-original';
    await triggerEvent(document, 'pointerup', { ...pt, clientX: k.right + 3, clientY: k.bottom + 3 });
    assert.dom('.react-flow__selection').doesNotExist();
    assert.deepEqual(selected(), ['kr']);
    assert.dom('.react-flow__nodesselection-rect').isFocused();
    await new Promise((r) => setTimeout(r, 10));
    const x = node('kr').getBoundingClientRect().left;
    await pointer(document.querySelector('.react-flow__nodesselection-rect')!, 25, 0);
    assert.true(Math.abs(node('kr').getBoundingClientRect().left - x - 25) < 1, 'the outline drags its nodes');
  });

  test('Backspace removes the selected nodes and their links, but not while typing', async function (assert) {
    await draw();
    await click(body('kr'));
    await triggerKeyEvent('[data-test-field]', 'keydown', 'Backspace');
    assert.dom('.react-flow__node').exists({ count: 6 });
    await triggerKeyEvent(document.body, 'keydown', 'Backspace');
    assert.dom('.react-flow__node').exists({ count: 5 });
    assert.dom('.react-flow__node[data-id="kr"]').doesNotExist();
    assert.dom('.react-flow__edge').exists({ count: 3 }, 'the four links of kr went too');
  });

  test('a finger on a node drags it, not the page, but only when interactive', async function (assert) {
    await draw();
    assert.strictEqual(getComputedStyle(node('kr')).touchAction, 'none');
    await render(<template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @interactive={{false}} /></template>);
    await ready();
    assert.notStrictEqual(getComputedStyle(node('kr')).touchAction, 'none');
  });

  test('interactive={{false}} is a still picture: no controls, no drag, no switches', async function (assert) {
    const noop = () => {};
    await render(
      <template><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @interactive={{false}} @onBreachedChange={{noop}} /></template>,
    );
    await ready();
    assert.dom('.eu-flow-controls').doesNotExist();
    assert.dom('.eu-flow-cell[role="switch"]').doesNotExist();
    const before = node('kr').getBoundingClientRect();
    const body = node('kr').querySelector<HTMLElement>('.eu-flow-column')!;
    const at = body.getBoundingClientRect();
    const pt = { clientX: at.left + 5, clientY: at.top + 20, pointerId: 1, button: 0, isPrimary: true };
    await triggerEvent(body, 'pointerdown', pt);
    await triggerEvent(document, 'pointermove', { ...pt, clientX: pt.clientX + 40 });
    await triggerEvent(document, 'pointerup', { ...pt, clientX: pt.clientX + 40 });
    assert.strictEqual(node('kr').getBoundingClientRect().left, before.left);
  });

  test('on a phone the first view frames the leftmost stack, and a pan away holds the rest', async function (assert) {
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <div style="width: 340px"><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} /></div>
      </template>,
    );
    await ready();
    const wide = matrix().a;
    const original = window.matchMedia;
    window.matchMedia = ((q: string) =>
      q === '(max-width: 600px)'
        ? ({ matches: true, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList)
        : original.call(window, q)) as typeof window.matchMedia;
    try {
      await render(
        <template>
          <div style="width: 340px"><EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} /></div>
        </template>,
      );
      await ready();
      const narrow = matrix().a;
      assert.true(narrow > wide * 1.5, `one stack is framed larger (${narrow.toFixed(2)} vs ${wide.toFixed(2)})`);
      const host = frame().getBoundingClientRect();
      const sync = node('sync').getBoundingClientRect();
      assert.true(sync.left >= host.left - 1 && sync.right <= host.right + 1, 'the leftmost stack (sync) fits the frame');
    } finally {
      window.matchMedia = original;
    }
  });

  test('the intrusion plan is deterministic, honours protect, and ends near the extent', function (assert) {
    const a = planEvaFlowIntrusion(EVA_FLOW_SAMPLE, { protect: ['main'], origin: 'kr' });
    const b = planEvaFlowIntrusion(EVA_FLOW_SAMPLE, { protect: ['main'], origin: 'kr' });
    assert.deepEqual(a, b);
    const flipped = a.steps.flat();
    assert.strictEqual(new Set(flipped).size, flipped.length, 'every cell falls once');
    assert.false(flipped.some((id) => id.startsWith('m')), 'the protected main stack holds');
    // 67 stack cells outside main + 3 ports; 0.9 of the 70 reachable
    assert.strictEqual(flipped.length, 63);
    assert.true(flipped.slice(0, 3).some((id) => id.startsWith('k')), 'it starts in the origin node');
    assert.deepEqual(a.delays.reduce((s, d) => s + d, 0), a.times.at(-1));
    assert.strictEqual(planEvaFlowIntrusion(EVA_FLOW_SAMPLE, { seed: 9 }).steps.flat().length > 0, true);
  });

  test('the packet and strike motion is wired to real keyframes, and reduced motion switches it off', async function (assert) {
    const state = new Breached();
    const change = (ids: string[]) => (state.ids = ids);
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} @breached={{state.ids}} @onBreachedChange={{change}} />
      </template>,
    );
    await ready();
    await click(cell('d8'));
    const packet = document.querySelector<SVGElement>('.eu-flow-packet')!;
    assert.strictEqual(getComputedStyle(packet).animationName, 'eu-flow-packet');
    const kf = keyframes('eu-flow-packet')!;
    assert.ok(kf, 'the eu-flow-packet @keyframes exists in a loaded stylesheet');
    assert.strictEqual(kf.cssRules.length, 2);
    assert.strictEqual(getComputedStyle(cell('d8')).animationName, 'eu-flow-strike');
    for (const name of ['eu-flow-strike', 'eu-flow-frame-hit', 'eu-flow-packet-rev', 'eu-flow-scan', 'eu-flow-roll', 'eu-flow-line-fall']) {
      assert.ok(keyframes(name), `${name} keyframes exist`);
    }
    const reduced = allRules().filter(
      (r): r is CSSMediaRule => r instanceof CSSMediaRule && r.conditionText.includes('prefers-reduced-motion') && r.cssText.includes('eu-flow-packet'),
    );
    assert.true(reduced.length > 0, 'a reduced-motion media rule covers the packet');
    const off = sheetRules(reduced[0]!.cssRules).filter(
      (r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText.includes('eu-flow-packet'),
    );
    assert.true(off.length > 0 && off.every((r) => r.style.animationName === 'none'), 'reduced motion sets animation to none');
  });

  test('breach, selection, drag and delete changes replay no animation but their own', async function (assert) {
    const state = new Breached();
    const change = (ids: string[]) => (state.ids = ids);
    const fit = EVA_FLOW_SAMPLE_FIT;
    await render(
      <template>
        <EvaFlow @graph={{EVA_FLOW_SAMPLE}} @fitViewOptions={{fit}} @breached={{state.ids}} @onBreachedChange={{change}} />
      </template>,
    );
    await ready();
    const pinned = document.querySelector<HTMLElement>('.eu-flow-listing[data-state="breach"]')!;
    const lines = () => Array.from(document.querySelectorAll<HTMLElement>('.eu-flow-line'));
    const before = lines();
    const parts = Array.from(frame().querySelectorAll('.eu-flow-stack *, .eu-flow-listing *'));
    const deleted = node('kr');
    // the longest listing (76 lines at 10 ms each) has fallen after this
    const fall = () => new Promise((done) => setTimeout(done, 1000));
    await fall();
    const fallen = () =>
      Array.from(pinned.querySelectorAll('.eu-flow-line')).flatMap((l) => l.getAnimations());
    const animations = fallen();
    assert.true(animations.length > 0, 'the pinned listing has fallen');

    let started: AnimationEvent[] = [];
    const log = (e: AnimationEvent) => started.push(e);
    frame().addEventListener('animationstart', log);
    const same = (label: string) => {
      const now = lines();
      assert.true(
        now.length === before.length && now.every((l, i) => l === before[i]),
        `${label}: the listing lines are the same elements`,
      );
      assert.true(
        parts.every((el) => el.isConnected || (deleted.contains(el) && !deleted.isConnected)),
        `${label}: no element of a remaining stack or listing is recreated`,
      );
      assert.true(fallen().every((a, i) => a === animations[i]), `${label}: their fall was not restarted`);
      assert.strictEqual(
        started.filter((e) => pinned.contains(e.target as Node)).length,
        0,
        `${label}: nothing replays in the pinned listing`,
      );
    };

    await click(cell('d8'));
    await fall();
    same('cell click');
    assert.deepEqual(
      started.map((e) => e.animationName).sort(),
      ['eu-flow-frame-hit', 'eu-flow-packet', 'eu-flow-strike'],
      'only the fallen cell, its column and its link move',
    );

    started = [];
    const run = new EvaFlowIntrusion(EVA_FLOW_SAMPLE, { protect: ['main'], origin: 'sync' });
    run.complete();
    state.ids = [...new Set(['d8', ...run.breached])];
    await settled();
    await fall();
    same('intrusion');
    assert.false(started.some((e) => e.target === cell('d8')), 'a cell already down does not strike again');

    started = [];
    await click(body('kr'));
    await pointer(body('kr'), 30, 20);
    await triggerKeyEvent(document.body, 'keydown', 'Backspace');
    await fall();
    assert.dom('.react-flow__node[data-id="kr"]').doesNotExist();
    same('select, drag and delete');
    assert.deepEqual(
      started.map((e) => e.animationName),
      [],
      'selecting, dragging and deleting animate nothing',
    );
    frame().removeEventListener('animationstart', log);
  });

  test('a packet takes 150 to 250 ms per link and the same time both ways of asking', function (assert) {
    const t = evaFlowLinkTravel('d8', 'k1');
    assert.true(t >= 150 && t <= 250);
    assert.strictEqual(t, evaFlowLinkTravel('d8', 'k1'));
    assert.strictEqual(evaFlowRng(4)(), evaFlowRng(4)());
    assert.notStrictEqual(evaFlowRng(4)(), evaFlowRng(5)());
  });

  test('the intrusion runs against the clock, purge clears it, complete jumps to the end', async function (assert) {
    const run = new EvaFlowIntrusion(EVA_FLOW_SAMPLE, { protect: ['main'], interval: 4 });
    assert.strictEqual(run.step, 0);
    assert.deepEqual(run.breached, []);
    run.start();
    await waitUntil(() => run.step > 0, { timeout: 2000 });
    assert.true(run.breached.length > 0, 'cells have fallen');
    assert.true(run.running || run.done);
    run.complete();
    assert.true(run.done);
    assert.strictEqual(run.breached.length, 63);
    run.purge();
    assert.deepEqual(run.breached, []);
    assert.false(run.running);
    await settled();
  });
});
