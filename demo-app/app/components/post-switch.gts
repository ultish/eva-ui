import { on } from '@ember/modifier';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import type { EvaPostService } from 'eva-ember-post';

export default class PostSwitch extends Component<{
  Args: { theme: string };
}> {
  @service('eva-post') declare post: EvaPostService;

  get note() {
    if (this.post.unavailable) return 'no WebGPU';
    if (this.args.theme === 'eva-original') return 'Modern and Mono only';
    return undefined;
  }

  change = (event: Event) =>
    this.post.setEnabled((event.target as HTMLInputElement).checked);

  <template>
    <label class="label gap-2 uppercase">
      <input
        type="checkbox"
        class="toggle toggle-sm"
        data-post-switch
        checked={{this.post.enabled}}
        disabled={{this.post.unavailable}}
        {{on "change" this.change}}
      />
      Post FX
      {{#if this.note}}<span data-post-note>({{this.note}})</span>{{/if}}
    </label>
  </template>
}
