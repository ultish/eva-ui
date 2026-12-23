import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import type ToastService from '../services/toast.ts';

/**
 * The toasts of the `toast` service, newest on top. It sits where you put it;
 * daisyUI's `toast toast-top toast-end` classes pin it to a corner.
 */
export default class EvaToastStack extends Component<{
  /** The `.eva-toast-stack` root, an `aria-live="polite"` region. */
  Element: HTMLDivElement;
}> {
  @service declare toast: ToastService;

  <template>
    <div class="eva-toast-stack" aria-live="polite" ...attributes>
      {{#each this.toast.toasts key="id" as |item|}}
        <div class="eva-toast" data-variant={{item.variant}}>
          {{#if item.jp}}
            <span class="eva-toast-jp" lang="ja">{{item.jp}}</span>
          {{/if}}
          <span class="eva-toast-msg">{{item.message}}</span>
          <button
            type="button"
            class="eva-toast-x"
            aria-label="Dismiss notification"
            {{on "click" (fn this.toast.dismiss item.id)}}
          >×</button>
        </div>
      {{/each}}
    </div>
  </template>
}
