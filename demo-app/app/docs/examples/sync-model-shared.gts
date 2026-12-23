import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import {
  EvaOffsetStrips,
  EvaPhasePlot,
  EvaScope,
  EvaSegmented,
  EvaStatTile,
  EvaStatusPlate,
  SyncModel,
  type SyncChannel,
  type SyncScenario,
} from 'eva-ember';

const channels: SyncChannel[] = [
  { id: 'a', label: 'LINK 01', target: 8 },
  { id: 'b', label: 'LINK 02', target: -21 },
  { id: 'c', label: 'LINK 03', target: 47 },
];
const scenarios = ['locked', 'drifting', 'lost'].map((value) => ({
  value,
  label: value.toUpperCase(),
}));

export default class extends Component {
  @tracked scenario: SyncScenario = 'drifting';
  model = new SyncModel(channels, { scenario: 'drifting' });

  pick = (value: string) => {
    this.scenario = value as SyncScenario;
    this.model.update({ scenario: this.scenario });
  };

  get ratio() {
    return this.model.reading.ratio.toFixed(1);
  }

  get tone() {
    return this.model.reading.state === 'out' ? 'alert' : 'ok';
  }

  <template>
    <div class="flex flex-col gap-3">
      <EvaSegmented
        @label="Scenario"
        @options={{scenarios}}
        @value={{this.scenario}}
        @onChange={{this.pick}}
      />
      <div class="flex items-center justify-between gap-3">
        <EvaStatTile @label="SYNC RATIO" @value={{this.ratio}} @unit="%" />
        <EvaStatusPlate @tone={{this.tone}} />
      </div>
      <EvaPhasePlot @model={{this.model}} />
      <EvaScope @model={{this.model}} />
      <EvaOffsetStrips @model={{this.model}} />
    </div>
  </template>
}
