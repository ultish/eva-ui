import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { EvaAlertDialog } from 'eva-ember';

export default class Sever extends Component {
  @tracked open = false;
  @tracked answer = 'none';

  show = () => (this.open = true);

  close = (confirmed: boolean) => {
    this.open = false;
    this.answer = confirmed ? 'confirmed' : 'aborted';
  };

  <template>
    <button
      type="button"
      class="btn btn-emergency"
      {{on "click" this.show}}
    >Sever cable</button>
    <p class="label">Answer: {{this.answer}}</p>
    <EvaAlertDialog
      @open={{this.open}}
      @jp="電源供給切断確認"
      @title="Sever the umbilical cable?"
      @cancel="Abort"
      @confirm="Confirm sever"
      @onClose={{this.close}}
    >The unit drops to internal battery.</EvaAlertDialog>
  </template>
}
