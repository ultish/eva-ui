import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';

const TABS = ['Anatomy', 'Harmonics', 'Core hex'];
const isSame = (a: string, b: string) => (a === b ? 'true' : 'false');

export default class Tabs extends Component {
  @tracked tab = 'Anatomy';

  pick = (tab: string) => (this.tab = tab);

  <template>
    <div class="eva-tabs max-w-xl">
      <div role="tablist" class="tabs tabs-box">
        {{#each TABS as |tab|}}
          <button
            type="button"
            role="tab"
            class="tab"
            aria-selected={{isSame tab this.tab}}
            {{on "click" (fn this.pick tab)}}
          >{{tab}}</button>
        {{/each}}
      </div>
      <div role="tabpanel" class="eva-tabpanel">{{this.tab}} readout.</div>
    </div>
  </template>
}
