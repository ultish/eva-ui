import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaOffsetStrips, type SyncChannel } from 'eva-ember';

const channels: SyncChannel[] = [
  { id: 'a', label: 'LINK 01', target: 8 },
  { id: 'b', label: 'LINK 02', target: -21 },
  { id: 'c', label: 'LINK 03', target: 47 },
];

export default class extends Component {
  @tracked offsets = { a: 0, b: 0, c: 0 };
  step = 0;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 200);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  // your measurements, in degrees, by channel id
  tick = () => {
    const s = ++this.step / 10;
    this.offsets = {
      a: 8 * Math.sin(s),
      b: -20 * Math.sin(s / 2),
      c: 45 * Math.sin(s / 3),
    };
  };

  <template>
    <EvaOffsetStrips @channels={{channels}} @offsets={{this.offsets}} />
  </template>
}
