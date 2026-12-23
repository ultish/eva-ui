import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { EvaFlow, EvaFlowIntrusion, type EvaFlowGraph } from 'eva-ember-flow';

const GRAPH: EvaFlowGraph = {
  nodes: [
    {
      id: 'a',
      type: 'stack',
      name: 'CORE',
      position: { x: 0, y: 0 },
      cells: [
        { id: 'a0', label: 'read' },
        { id: 'a1', label: 'sync' },
      ],
    },
    {
      id: 'b',
      type: 'stack',
      name: 'DMA',
      position: { x: 260, y: 40 },
      cells: [{ id: 'b0' }, { id: 'b1' }],
    },
  ],
  links: [{ id: 'l1', from: 'a.a0', to: 'b.b0', weight: 2 }],
};

export default class Intrusion extends Component {
  intrusion = new EvaFlowIntrusion(GRAPH, { origin: 'a0' });

  <template>
    <button
      type="button"
      class="btn btn-sm"
      {{on "click" this.intrusion.start}}
    >
      Start</button>
    <button
      type="button"
      class="btn btn-sm"
      {{on "click" this.intrusion.purge}}
    >
      Purge</button>
    <EvaFlow
      @graph={{GRAPH}}
      @breached={{this.intrusion.breached}}
      @height={{300}}
    />
  </template>
}
