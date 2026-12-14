import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { THEMES, type Theme, type ThemeService } from 'eva-ember';

const isSame = (a: Theme, b: Theme) => a === b;

export default class ThemeSwitcher extends Component {
  @service declare theme: ThemeService;

  // Chrome leaves a partly visible button where it is on Tab, ring and all.
  // Keyboard only: scrolling on a press would move the button from the pointer.
  reveal = ({ target }: Event) => {
    if (target instanceof HTMLElement && target.matches(':focus-visible')) {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  <template>
    {{! Scrolls the switcher where it is wider than the page. The padding, taken
      back by the margin, is room for the focus ring, which a scroller clips. }}
    <div
      class="-m-1.5 flex max-w-[calc(100%+0.75rem)] scroll-px-1.5 overflow-x-auto p-1.5"
    >
      <div class="join shrink-0" role="group" aria-label="Theme">
        {{#each THEMES as |theme|}}
          <button
            type="button"
            class="btn btn-sm join-item
              {{if (isSame theme this.theme.current) 'btn-primary'}}"
            aria-current={{if (isSame theme this.theme.current) "true"}}
            {{on "click" (fn this.theme.select theme)}}
            {{on "focus" this.reveal}}
          >{{theme}}</button>
        {{/each}}
      </div>
    </div>
  </template>
}
