import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import type { EvaPostService } from 'eva-ember-post';

export default class PostSetting extends Component {
  @service('eva-post') declare post: EvaPostService;

  <template>
    <label class="label gap-2">
      <input
        type="checkbox"
        class="toggle"
        checked={{this.post.enabled}}
        disabled={{this.post.unavailable}}
        {{on "change" this.post.toggle}}
      />
      Post effects
    </label>
    <p data-bloom="text">PATTERN BLUE</p>
  </template>
}
