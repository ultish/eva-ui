import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { THEMES, type Theme, type ThemeService } from 'eva-ember';

const isSame = (a: Theme, b: Theme) => a === b;

export default class ThemeSwitcher extends Component {
  @service declare theme: ThemeService;

  <template>
    <div class="join max-w-full overflow-x-auto" role="group" aria-label="Theme">
      {{#each THEMES as |theme|}}
        <button
          type="button"
          class="btn btn-sm join-item
            {{if (isSame theme this.theme.current) 'btn-primary'}}"
          aria-current={{if (isSame theme this.theme.current) "true"}}
          {{on "click" (fn this.theme.select theme)}}
        >{{theme}}</button>
      {{/each}}
    </div>
  </template>
}
