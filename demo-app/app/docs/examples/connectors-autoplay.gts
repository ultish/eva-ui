import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { tracked } from '@glimmer/tracking';
import { ConnectorsAutoplay, EvaConnectors, connectorsPreset } from 'eva-ember';

export default class extends Component {
  // `this` owns the timer and stops it when the component is destroyed
  autoplay = new ConnectorsAutoplay(this, connectorsPreset('contact'));
  @tracked running = false;

  constructor(owner: ConstructorParameters<typeof Component>[0], args: object) {
    super(owner, args);
    this.autoplay.running = false;
  }

  toggle = () => {
    this.running = !this.running;
    this.autoplay.running = this.running;
  };

  <template>
    <button
      type="button"
      class="btn btn-sm"
      aria-pressed={{if this.running "true" "false"}}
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
