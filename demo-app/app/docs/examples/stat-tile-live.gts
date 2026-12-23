import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaStatTile } from 'eva-ember';

export default class extends Component {
  @tracked ratio = 41.3;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 1000);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  tick = () => (this.ratio = this.ratio > 90 ? 20 : this.ratio + 3.7);

  get value() {
    return this.ratio.toFixed(1);
  }

  get tone() {
    return this.ratio < 40 ? 'alert' : 'default';
  }

  <template>
    <EvaStatTile
      @label="SYNC RATIO"
      @labelJp="同期率"
      @value={{this.value}}
      @unit="%"
      @caption="LAST SECOND"
      @tone={{this.tone}}
    />
  </template>
}
