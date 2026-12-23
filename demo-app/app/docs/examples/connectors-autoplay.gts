import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { ConnectorsAutoplay, EvaConnectors, connectorsPreset } from 'eva-ember';

export default class extends Component {
  // `this` owns the timer and stops it when the component is destroyed
  autoplay = new ConnectorsAutoplay(this, connectorsPreset('contact'), {
    running: false,
  });

  toggle = () => {
    this.autoplay.running = !this.autoplay.running;
  };

  <template>
    <button
      type="button"
      class="btn btn-sm"
      aria-pressed={{if this.autoplay.running "true" "false"}}
      {{on "click" this.toggle}}
    >Autoplay</button>
    <EvaConnectors
      @variant="coupling"
      @value={{this.autoplay.seated}}
      @interactive={{false}}
      @labels="codes"
    />
  </template>
}
