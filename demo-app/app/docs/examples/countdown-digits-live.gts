import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaCountdownDigits } from 'eva-ember';

const two = (n: number) => String(n).padStart(2, '0');

export default class extends Component {
  @tracked centis = 9 * 6000;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 100);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  tick = () => (this.centis = this.centis > 10 ? this.centis - 10 : 9 * 6000);

  get time() {
    const c = this.centis;
    return {
      mins: String(Math.floor(c / 6000)),
      secs: two(Math.floor(c / 100) % 60),
      centis: two(c % 100),
    };
  }

  <template>
    <EvaCountdownDigits
      class="w-full max-w-sm"
      @mins={{this.time.mins}}
      @secs={{this.time.secs}}
      @centis={{this.time.centis}}
    />
  </template>
}
