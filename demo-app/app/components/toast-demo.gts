import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { EvaToastStack, type ToastInput, type ToastService } from 'eva-ember';

const IDENTIFIED: ToastInput = {
  jp: '使徒識別',
  message: 'BLOOD TYPE CONFIRMED: PATTERN BLUE',
};
const NOMINAL: ToastInput = {
  variant: 'mint',
  jp: '冷却完了',
  message: 'COOLANT FLOOD COMPLETE (96%)',
};
const WARNING: ToastInput = {
  jp: '使徒接近',
  message: 'TARGET CLOSING · RANGE 280M',
};
const EMERGENCY: ToastInput = {
  variant: 'emergency',
  jp: '非常事態',
  message: 'SYNC EXCEEDS 400% · BERSERK',
};

export default class ToastDemo extends Component {
  @service declare toast: ToastService;

  constructor(owner: unknown, args: object) {
    super(owner as never, args);
    // the live page opens with one telop in the stack; push after this render
    queueMicrotask(() => {
      if (!this.isDestroying && this.toast.toasts.length === 0) {
        this.toast.push(IDENTIFIED);
      }
    });
  }

  <template>
    <div class="grid max-w-lg gap-3">
      <div class="flex flex-wrap gap-3">
        <button
          type="button"
          class="btn btn-nominal"
          data-toast="nominal"
          {{on "click" (fn this.toast.push NOMINAL)}}
        >Nominal telop</button>
        <button
          type="button"
          class="btn btn-primary"
          data-toast="warning"
          {{on "click" (fn this.toast.push WARNING)}}
        >Warning telop</button>
        <button
          type="button"
          class="btn btn-emergency"
          data-toast="emergency"
          {{on "click" (fn this.toast.push EMERGENCY)}}
        >Emergency telop</button>
      </div>
      <EvaToastStack class="min-h-43" />
    </div>
  </template>
}
