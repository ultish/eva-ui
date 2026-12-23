import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import {
  EvaConnectors,
  connectorsPreset,
  type ConnectorsLevel,
} from 'eva-ember';

const levels: ConnectorsLevel[] = ['standby', 'contact', 'critical', 'berserk'];

export default class extends Component {
  @tracked seated = connectorsPreset('critical');
  @tracked sweep = 0;

  set = (level: ConnectorsLevel) => (this.seated = connectorsPreset(level));
  change = (ids: string[]) => (this.seated = ids);
  replay = () => this.sweep++;

  <template>
    <div class="flex flex-wrap gap-2">
      {{#each levels as |level|}}
        <button
          type="button"
          class="btn btn-sm"
          {{on "click" (fn this.set level)}}
        >{{level}}</button>
      {{/each}}
      <button type="button" class="btn btn-sm" {{on "click" this.replay}}>
        replay sweep
      </button>
    </div>
    <EvaConnectors
      @value={{this.seated}}
      @onValueChange={{this.change}}
      @sweepKey={{this.sweep}}
    />
  </template>
}
