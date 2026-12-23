import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';

const RANGES = ['Day', 'Week', 'Month'];
const isSame = (a: string, b: string) => (a === b ? 'true' : 'false');

export default class Range extends Component {
  @tracked range = 'Day';

  pick = (range: string) => (this.range = range);

  <template>
    <div class="join" role="group" aria-label="Range">
      {{#each RANGES as |range|}}
        <button
          type="button"
          class="btn join-item"
          aria-pressed={{isSame range this.range}}
          {{on "click" (fn this.pick range)}}
        >{{range}}</button>
      {{/each}}
    </div>
  </template>
}
