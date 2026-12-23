import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { EvaEmergency } from 'eva-ember';

export default class extends Component {
  @tracked open = false;

  raise = () => (this.open = true);
  change = (open: boolean) => (this.open = open);

  <template>
    <button type="button" class="btn btn-emergency" {{on "click" this.raise}}>
      Raise emergency
    </button>
    <EvaEmergency
      @open={{this.open}}
      @onOpenChange={{this.change}}
      @code="K4-ALM-0712"
      @message="Containment pressure lost in the lower cage."
      @pulse="breathe"
    />
  </template>
}
