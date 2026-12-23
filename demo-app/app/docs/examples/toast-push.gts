import { on } from '@ember/modifier';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { EvaToastStack, type ToastService } from 'eva-ember';

export default class ToastPush extends Component {
  @service declare toast: ToastService;

  nominal = () =>
    this.toast.push({
      variant: 'mint',
      jp: '冷却完了',
      message: 'COOLANT FLOOD COMPLETE',
    });

  emergency = () =>
    this.toast.push({ variant: 'emergency', message: 'UMBILICAL SEVERED' });

  <template>
    <div class="grid gap-3">
      <div class="flex flex-wrap gap-3">
        <button
          type="button"
          class="btn btn-nominal"
          data-push="mint"
          {{on "click" this.nominal}}
        >Nominal</button>
        <button
          type="button"
          class="btn btn-emergency"
          data-push="emergency"
          {{on "click" this.emergency}}
        >Emergency</button>
      </div>
      <EvaToastStack />
    </div>
  </template>
}
