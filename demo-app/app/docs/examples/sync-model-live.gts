import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { EvaPhasePlot, SyncModel, type SyncChannel } from 'eva-ember';

const channels: SyncChannel[] = [
  { id: 'a', label: 'LINK 01', target: 8 },
  { id: 'b', label: 'LINK 02', target: -21 },
  { id: 'c', label: 'LINK 03', target: 47 },
];

export default class extends Component {
  model = new SyncModel(channels, { offsets: { a: 0, b: 0, c: 0 } });
  step = 0;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 200);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  // update() takes the whole set of options, not a patch
  tick = () => {
    const s = ++this.step / 10;
    this.model.update({
      offsets: { a: 8 * Math.sin(s), b: -20, c: 45 * Math.sin(s / 3) },
    });
  };

  get worst() {
    return this.model.reading.worst.label;
  }

  <template>
    <p>Furthest out: {{this.worst}}</p>
    <EvaPhasePlot @model={{this.model}} />
  </template>
}
