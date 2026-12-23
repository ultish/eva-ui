import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { EvaAlertFlash } from 'eva-ember';

export default class extends Component {
  @tracked open = false;

  fire = () => (this.open = true);
  done = () => (this.open = false);

  <template>
    <button type="button" class="btn btn-error" {{on "click" this.fire}}>
      Flash for 3 seconds
    </button>
    <EvaAlertFlash
      @open={{this.open}}
      @variant="danger"
      @duration={{3000}}
      @onDone={{this.done}}
    />
  </template>
}
