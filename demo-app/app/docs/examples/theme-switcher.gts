import Component from '@glimmer/component';
import { service } from '@ember/service';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { THEMES, type ThemeService } from 'eva-ember';

const isSame = (a: string, b: string) => (a === b ? 'true' : 'false');

export default class Switcher extends Component {
  @service declare theme: ThemeService;

  <template>
    <div class="flex flex-wrap gap-2" role="group" aria-label="Theme (example)">
      {{#each THEMES as |name|}}
        <button
          type="button"
          class="btn"
          data-example-theme={{name}}
          aria-pressed={{isSame name this.theme.current}}
          {{on "click" (fn this.theme.select name)}}
        >{{name}}</button>
      {{/each}}
    </div>
  </template>
}
