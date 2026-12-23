import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaWaveform, type WaveformReadout } from 'eva-ember';

export default class extends Component {
  @tracked phase = 0;
  step = 0;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 500);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  tick = () => {
    this.step++;
    this.phase = Math.round(40 * Math.sin(this.step / 5));
  };

  get readout(): WaveformReadout {
    return { label: 'PHASE ERROR', value: this.phase, unit: 'deg' };
  }

  <template>
    <EvaWaveform
      @title="Link A"
      @phase={{this.phase}}
      @readout={{this.readout}}
      @legend={{true}}
      @height={{220}}
    />
  </template>
}
