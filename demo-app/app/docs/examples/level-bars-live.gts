import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaLevelBars, type LevelBarsColumn } from 'eva-ember';

export default class extends Component {
  @tracked step = 0;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 1000);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  tick = () => this.step++;

  get columns(): LevelBarsColumn[] {
    return [86, 34, 62].map((base, i) => ({
      key: `d${i}`,
      label: `DISK ${i + 1}`,
      value: (base + this.step * (7 + i)) % 101,
    }));
  }

  <template>
    <EvaLevelBars
      class="h-56"
      @label="Disk load"
      @columns={{this.columns}}
      @threshold={{40}}
      @thresholdLabel="MIN 40%"
    />
  </template>
}
