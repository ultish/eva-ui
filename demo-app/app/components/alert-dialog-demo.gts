import { on } from '@ember/modifier';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaAlertDialog } from 'eva-ember';

export default class AlertDialogDemo extends Component {
  @tracked open = false;

  show = () => (this.open = true);
  close = () => (this.open = false);

  <template>
    <button
      type="button"
      class="btn btn-emergency"
      data-open="alert-dialog"
      {{on "click" this.show}}
    >Sever umbilical cable</button>
    <EvaAlertDialog
      id="alert-dialog"
      @open={{this.open}}
      @jp="電源供給切断確認"
      @title="Confirm umbilical cable severance?"
      @cancel="Abort"
      @confirm="Confirm sever"
      @onClose={{this.close}}
    >Unit-01 will drop immediately to internal battery reserve.</EvaAlertDialog>
  </template>
}
