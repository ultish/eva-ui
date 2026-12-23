import { on } from '@ember/modifier';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';

export default class ButtonStates extends Component {
  @tracked armed = false;

  toggle = () => (this.armed = !this.armed);

  <template>
    <div class="flex flex-wrap items-center gap-3">
      <button type="button" class="btn btn-primary" disabled>Disabled</button>
      <button
        type="button"
        class="btn"
        aria-pressed={{if this.armed "true" "false"}}
        {{on "click" this.toggle}}
      >A.T. field</button>
    </div>
  </template>
}
