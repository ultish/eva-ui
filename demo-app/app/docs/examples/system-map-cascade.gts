import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import {
  EvaSystemMap,
  SystemMapCascade,
  type EvaSystemMapData,
} from 'eva-ember-topo';

const DATA: EvaSystemMapData = {
  nodes: [
    { id: 'gw', label: 'GATEWAY', kind: 'relay', status: 'ok' },
    { id: 'api', label: 'API', status: 'ok', value: 'CPU 41%' },
    { id: 'db', label: 'DB', status: 'warn', value: '82%' },
    { id: 'queue', label: 'QUEUE', status: 'ok' },
  ],
  links: [
    { from: 'gw', to: 'api' },
    { from: 'api', to: 'db', status: 'warn' },
    { from: 'api', to: 'queue' },
  ],
  layout: 'ring',
};

export default class Cascade extends Component {
  cascade = new SystemMapCascade(() => DATA);

  willDestroy() {
    super.willDestroy();
    this.cascade.stopLoop();
  }

  <template>
    <button type="button" class="btn btn-sm" {{on "click" this.cascade.start}}>
      Fail</button>
    <button type="button" class="btn btn-sm" {{on "click" this.cascade.reset}}>
      Reset</button>
    <EvaSystemMap
      @nodes={{this.cascade.data.nodes}}
      @links={{this.cascade.data.links}}
      @layout={{this.cascade.data.layout}}
      @ariaLabel="Services"
    />
  </template>
}
