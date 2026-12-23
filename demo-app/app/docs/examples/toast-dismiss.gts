import { on } from '@ember/modifier';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import type { ToastService } from 'eva-ember';

// Assumes one <EvaToastStack /> is already on the page.
export default class ToastDismiss extends Component {
  @service declare toast: ToastService;
  @tracked lastId: number | null = null;

  brief = () =>
    this.toast.push({ message: 'GONE IN 4 SECONDS', duration: 4000 });

  stay = () => (this.lastId = this.toast.push({ message: 'STANDING BY' }));

  clear = () => {
    if (this.lastId !== null) this.toast.dismiss(this.lastId);
  };

  <template>
    <div class="flex flex-wrap gap-3">
      <button type="button" class="btn" {{on "click" this.brief}}>Brief</button>
      <button type="button" class="btn" {{on "click" this.stay}}>Stay</button>
      <button type="button" class="btn" {{on "click" this.clear}}>Dismiss it</button>
    </div>
  </template>
}
