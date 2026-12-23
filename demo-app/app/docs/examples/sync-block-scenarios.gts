import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import {
  EvaSyncBlock,
  EvaSegmented,
  syncPreset,
  type SyncScenario,
} from 'eva-ember';

const { channels } = syncPreset('critical');
const scenarios = ['locked', 'drifting', 'lost'].map((value) => ({
  value,
  label: value.toUpperCase(),
}));

export default class extends Component {
  @tracked scenario: SyncScenario = 'locked';

  pick = (value: string) => (this.scenario = value as SyncScenario);

  <template>
    <div class="flex flex-col gap-3">
      <EvaSegmented
        @label="Scenario"
        @options={{scenarios}}
        @value={{this.scenario}}
        @onChange={{this.pick}}
      />
      <EvaSyncBlock @channels={{channels}} @scenario={{this.scenario}} />
    </div>
  </template>
}
