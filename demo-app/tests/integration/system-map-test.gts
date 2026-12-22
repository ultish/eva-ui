import {
  click,
  find,
  findAll,
  render,
  settled,
  triggerKeyEvent,
  waitUntil,
} from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import {
  EvaSystemMap,
  SystemMapCascade,
  systemMapFail,
  systemMapFleet,
  systemMapKubernetes,
  systemMapTriad,
  type SystemMapLink,
  type SystemMapNode,
} from 'eva-ember-topo';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const texts = (selector: string) =>
  findAll(selector).map((el) => el.textContent.trim());

const MAP = {
  center: 'gw',
  nodes: [
    { id: 'gw', label: 'GATEWAY' },
    {
      id: 'db',
      label: 'DB',
      code: '1',
      group: 'data',
      hub: true,
      value: 'PRIMARY',
    },
    { id: 'db2', label: 'DB', code: '2', group: 'data', value: 'REPLICA' },
    {
      id: 'api',
      label: 'API',
      code: '1',
      group: 'app',
      status: 'warn',
      value: 'P99 480MS',
    },
    { id: 'api2', label: 'API', code: '2', group: 'app', status: 'fail' },
  ] satisfies SystemMapNode[],
  links: [
    { from: 'gw', to: 'db', weight: 3 },
    { from: 'gw', to: 'api', weight: 3 },
    { from: 'db', to: 'db2', label: 'REPL' },
    { from: 'api', to: 'api2' },
  ] satisfies SystemMapLink[],
  groups: [
    { id: 'data', label: 'DATA' },
    { id: 'app', label: 'APP' },
  ],
  plate: { code: 'SYS-01', lines: ['ENV : PROD'], title: '系統図' },
};

module('Integration | Component | system map', function (hooks) {
  setupRenderingTest(hooks);

  test('triad: three slabs round the centre plate, with verdict plates and the result', async function (assert) {
    const data = systemMapTriad('contact');
    await render(
      <template>
        <EvaSystemMap
          @nodes={{data.nodes}}
          @links={{data.links}}
          @center={{data.center}}
          @plate={{data.plate}}
          @animate={{false}}
        />
      </template>,
    );
    assert.dom('.eu-sysmap').hasAttribute('data-layout', 'triad');
    assert.dom('.eu-sm-slab').exists({ count: 3 });
    assert.dom('.eu-sm-core').exists({ count: 1 });
    assert.deepEqual(texts('.eu-sm-slab-label'), [
      'THALAMUS·1',
      'CORTEX·2',
      'MEDULLA·3',
    ]);
    assert.deepEqual(texts('.eu-sm-slab-value'), [
      'LOAD 48%',
      'LOAD 41%',
      'LOAD 57%',
    ]);
    assert.dom('.eu-sm-core-label').hasText('TRIAD');
    assert.deepEqual(texts('.eu-sm-file text'), [
      'CODE : 204',
      'FILE : TRIAD_SYS',
      'EXTENSION : 4004',
      'EX_MODE : OFF',
      'PRIORITY : AAA',
    ]);
    assert.dom('.eu-sm-title-jp').hasText('決議');
    assert.dom('.eu-sm-result').hasAttribute('data-tone', 'ok');
    assert.dom('.eu-sm-result text').hasText('可決 3/3');
    assert.dom('.eu-sm-verdict').exists({ count: 3 });
    assert.dom('.eu-sm-bar[data-state="ok"]').exists({ count: 3 });
    assert.dom('svg').hasAttribute('aria-label', 'System map 決議');
    assert.dom('svg').hasAttribute('viewBox', '0 0 720 400');
    // min-width: 720 * 0.62, rounded
    assert.dom('svg').hasStyle({ minWidth: '446px' });
  });

  test('triad, berserk: the third chamber fails, its verdict flips, its bar snaps into two stubs', async function (assert) {
    const data = systemMapTriad('berserk');
    await render(
      <template>
        <EvaSystemMap
          @nodes={{data.nodes}}
          @links={{data.links}}
          @center={{data.center}}
          @plate={{data.plate}}
          @animate={{false}}
        />
      </template>,
    );
    assert
      .dom('.eu-sm-slab[aria-label^="MEDULLA"]')
      .hasAttribute('data-status', 'fail');
    assert
      .dom('.eu-sm-slab[aria-label^="MEDULLA"]')
      .hasAttribute('aria-label', 'MEDULLA·3, failed, reject, NO CARRIER');
    assert.dom('.eu-sm-verdict[data-verdict="reject"] text').hasText('否');
    assert.dom('.eu-sm-result').hasAttribute('data-tone', 'fail');
    assert.dom('.eu-sm-result text').hasText('否決 1/3');
    assert.dom('.eu-sm-bar[data-state="severed"] polygon').exists({ count: 2 });
    assert.dom('.eu-sm-bar[data-state="ok"]').exists({ count: 2 });
    assert.dom('.eu-sm-breach rect').exists({ count: 9 });
    assert.dom('.eu-sm-file text:first-child').hasText('CODE : 204');
    assert.deepEqual(texts('.eu-sm-file text').slice(3), [
      'EX_MODE : ON',
      'PRIORITY : AAA',
    ]);
  });

  test('clusters: a dashed frame per group, link labels, offline traces, verdict-less slabs', async function (assert) {
    await render(
      <template>
        <EvaSystemMap
          @nodes={{MAP.nodes}}
          @links={{MAP.links}}
          @groups={{MAP.groups}}
          @center={{MAP.center}}
          @plate={{MAP.plate}}
          @animate={{false}}
        />
      </template>,
    );
    assert.dom('.eu-sysmap').hasAttribute('data-layout', 'clusters');
    assert.deepEqual(texts('.eu-sm-group-label'), ['DATA', 'APP']);
    assert.dom('.eu-sm-slab').exists({ count: 4 });
    assert.dom('.eu-sm-link-label text').hasText('REPL');
    // api2 failed: the api → api2 bar severs, nothing else does
    assert.dom('.eu-sm-bar[data-state="severed"]').exists({ count: 1 });
    // a hub is bigger than a member and its value shows
    assert
      .dom('.eu-sm-slab[aria-label^="DB·1"] .eu-sm-slab-value')
      .hasText('PRIMARY');
    assert
      .dom('.eu-sm-slab[aria-label^="API·2"] .eu-sm-slab-value')
      .doesNotExist();
    assert.dom('.eu-sm-breach').doesNotExist();
    assert.dom('.eu-sm-file text').hasText('CODE : SYS-01');
  });

  test('kubernetes: the failed worker severs its bar and darkens its pods to dashed traces', async function (assert) {
    const data = systemMapKubernetes();
    await render(
      <template>
        <EvaSystemMap
          @nodes={{data.nodes}}
          @links={{data.links}}
          @groups={{data.groups}}
          @center={{data.center}}
          @plate={{data.plate}}
          @layout={{data.layout}}
          @animate={{false}}
        />
      </template>,
    );
    assert.dom('.eu-sm-group').exists({ count: 4 });
    assert.dom('.eu-sm-slab').exists({ count: 4 + 17 });
    assert.dom('.eu-sm-slab[data-status="fail"]').exists({ count: 1 });
    assert.dom('.eu-sm-slab[data-status="offline"]').exists({ count: 4 });
    assert.dom('.eu-sm-slab[data-kind="pod"]').exists({ count: 17 });
    // node-c's bar from the control plane and to each of its 4 pods sever; the replication link ends on an offline pod and is a dashed trace
    assert.dom('.eu-sm-bar[data-state="severed"]').exists({ count: 5 });
    assert.dom('.eu-sm-trace').exists({ count: 1 });
    assert.dom('.eu-sm-link-label[data-state="offline"] text').hasText('REPL');
    assert.dom('.eu-sm-file text').hasText('CODE : K8S-31');
  });

  test('selecting: click, Enter and Space toggle a node and read it out in the file block', async function (assert) {
    const data = systemMapTriad('standby');
    const picked: (string | undefined)[] = [];
    const onSelect = (n: SystemMapNode | null) => picked.push(n?.id);
    await render(
      <template>
        <EvaSystemMap
          @nodes={{data.nodes}}
          @links={{data.links}}
          @center={{data.center}}
          @plate={{data.plate}}
          @onSelect={{onSelect}}
          @animate={{false}}
        />
      </template>,
    );
    const cortex = '.eu-sm-slab[aria-label^="CORTEX"]';
    assert
      .dom(cortex)
      .hasAttribute('aria-pressed', 'false')
      .hasAttribute('tabindex', '0');
    assert.dom(cortex).hasAttribute('role', 'button');
    await click(cortex);
    assert
      .dom(cortex)
      .hasAttribute('aria-pressed', 'true')
      .hasAttribute('data-selected');
    assert.deepEqual(texts('.eu-sm-file text'), [
      'NODE : CORTEX·2',
      'KIND : CHAMBER',
      'STATUS : NOMINAL',
      'VERDICT : APPROVE',
      'VALUE : LOAD 18%',
      'ROLE : REASONING',
      'CYCLE : 3.8 MS',
    ]);
    await click(cortex);
    assert.dom(cortex).hasAttribute('aria-pressed', 'false');
    assert.dom('.eu-sm-file text:first-child').hasText('CODE : 204');

    await triggerKeyEvent('.eu-sm-core', 'keydown', 'Enter');
    assert.dom('.eu-sm-core').hasAttribute('aria-pressed', 'true');
    assert.dom('.eu-sm-file text:first-child').hasText('NODE : TRIAD');
    await triggerKeyEvent('.eu-sm-core', 'keydown', ' ');
    assert.dom('.eu-sm-core').hasAttribute('aria-pressed', 'false');
    await triggerKeyEvent('.eu-sm-core', 'keydown', 'A');
    assert.dom('.eu-sm-core').hasAttribute('aria-pressed', 'false');
    assert.deepEqual(picked, ['cortex', undefined, 'triad', undefined]);
  });

  test('selected is controlled: the map shows what the caller says, and reports clicks', async function (assert) {
    const data = systemMapTriad('standby');
    class State {
      @tracked id: string | null = 'thalamus';
    }
    const state = new State();
    const onSelect = (n: SystemMapNode | null) => (state.id = n?.id ?? null);
    await render(
      <template>
        <EvaSystemMap
          @nodes={{data.nodes}}
          @links={{data.links}}
          @center={{data.center}}
          @selected={{state.id}}
          @onSelect={{onSelect}}
          @animate={{false}}
        />
      </template>,
    );
    assert
      .dom('.eu-sm-slab[aria-label^="THALAMUS"]')
      .hasAttribute('aria-pressed', 'true');
    assert.dom('.eu-sm-file text:first-child').hasText('NODE : THALAMUS·1');
    await click('.eu-sm-slab[aria-label^="MEDULLA"]');
    assert.strictEqual(state.id, 'medulla');
    assert
      .dom('.eu-sm-slab[aria-label^="THALAMUS"]')
      .hasAttribute('aria-pressed', 'false');
    state.id = null;
    await settled();
    assert.dom('.eu-sm-slab[aria-pressed="true"]').doesNotExist();
  });

  test('a long label is cut with an ellipsis to fit its slab', async function (assert) {
    const nodes = [
      { id: 'a', label: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
    ];
    await render(
      <template><EvaSystemMap @nodes={{nodes}} @animate={{false}} /></template>,
    );
    // 720 * 0.28 - 12 = 189.6 wide at 24px and 0.5 per em: 15 characters
    assert.dom('.eu-sm-slab-label').hasText('ABCDEFGHIJKLMN…');
  });

  test('animate: packets step along live bars only; none when animate is off', async function (assert) {
    const data = systemMapTriad('standby');
    await render(
      <template>
        <EvaSystemMap
          @nodes={{data.nodes}}
          @links={{data.links}}
          @center={{data.center}}
          @animate={{false}}
        />
      </template>,
    );
    assert.dom('.eu-sm-packet').doesNotExist();

    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    await render(
      <template>
        <div style="height: 500px">
          <EvaSystemMap
            @nodes={{data.nodes}}
            @links={{data.links}}
            @center={{data.center}}
          />
        </div>
      </template>,
    );
    // with reduced motion no packet is ever drawn; otherwise one to three fly
    await waitUntil(() => reduced || find('.eu-sm-packet'), { timeout: 3000 });
    const packets = findAll('.eu-sm-packet').length;
    assert.true(packets >= (reduced ? 0 : 1), `${packets} packets`);
    assert.true(packets <= (reduced ? 0 : 3), `${packets} packets`);
  });

  test('compact: a shorter frame', async function (assert) {
    const data = systemMapTriad('standby');
    await render(
      <template>
        <EvaSystemMap
          @nodes={{data.nodes}}
          @links={{data.links}}
          @center={{data.center}}
          @plate={{data.plate}}
          @compact={{true}}
          @animate={{false}}
        />
      </template>,
    );
    assert.dom('.eu-sysmap').hasAttribute('data-compact');
    assert.dom('svg').hasAttribute('viewBox', '0 0 720 244');
    assert.deepEqual(texts('.eu-sm-file text').length, 5);
  });

  module('helpers', function () {
    test('systemMapFail fails a hub, rejects its verdict and darkens its group', function (assert) {
      const out = systemMapFail(
        {
          nodes: [
            { id: 'h', label: 'H', group: 'g', hub: true, verdict: 'approve' },
            { id: 'm', label: 'M', group: 'g' },
            { id: 'o', label: 'O', group: 'x' },
          ],
        },
        ['h'],
      );
      assert.deepEqual(
        out.nodes.map((n) => [n.id, n.status, n.verdict]),
        [
          ['h', 'fail', 'reject'],
          ['m', 'offline', undefined],
          ['o', undefined, undefined],
        ],
      );
    });

    test('systemMapTriad counts the votes: critical warns, two failures read 2/3', function (assert) {
      const crit = systemMapTriad('critical');
      assert.strictEqual(crit.nodes[1]!.status, 'warn');
      assert.strictEqual(crit.nodes[0]!.value, 'LOAD 71%');
      const two = systemMapTriad('standby', ['thalamus', 'cortex']);
      assert.strictEqual(two.plate!.result!.label, '否決 2/3');
      assert.strictEqual(two.nodes[0]!.value, 'NO CARRIER');
    });

    test('systemMapFleet: 4 relays and 20 units by default, 8 and 60 when sized', function (assert) {
      const d = systemMapFleet();
      assert.strictEqual(d.groups!.length, 4);
      assert.strictEqual(d.plate!.code, 'FLT-20');
      const big = systemMapFleet([], { regions: 8, units: 60 });
      assert.strictEqual(big.groups!.length, 8);
      assert.strictEqual(big.plate!.code, 'FLT-60');
    });
  });

  test('cascade: the wave turns every node amber then red, then reports done; reset restores', async function (assert) {
    const base = systemMapFleet();
    const cascade = new SystemMapCascade(() => base, {
      duration: 400,
      stage: 100,
    });
    assert.strictEqual(cascade.data, base);
    assert.false(cascade.running);
    cascade.start();
    assert.true(cascade.running);
    await waitUntil(() => cascade.done, { timeout: 3000 });
    assert.false(cascade.running);
    const nodes = cascade.data.nodes;
    // every node the wave reaches ends red; a node that was already offline or failed is reached too
    assert.ok(nodes.every((n) => n.status === 'fail'));
    cascade.reset();
    assert.strictEqual(cascade.data, base);
    assert.false(cascade.done);
  });
});
