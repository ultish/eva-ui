import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaSegmented, EvaToggleGroup } from 'eva-ember';
import Specimen from './specimen.gts';

const CONDITIONS = [
  { value: 'standby', label: 'STANDBY', tone: 'mint' as const },
  { value: 'contact', label: 'PATTERN BLUE' },
  { value: 'critical', label: 'CRITICAL', tone: 'alert' as const },
];
const OVERRIDES = [
  { value: 'field', label: 'A.T. field' },
  { value: 'dummy', label: 'Dummy plug' },
  { value: 'berserk', label: 'Berserk' },
];

export default class ChoiceGroupsDemo extends Component {
  @tracked condition = 'critical';
  @tracked overrides = ['field'];

  setCondition = (value: string) => (this.condition = value);
  setOverrides = (value: string[]) => (this.overrides = value);

  <template>
    <Specimen @name="toggle-group" @title="Toggle group">
      <EvaToggleGroup
        @label="Overrides"
        @options={{OVERRIDES}}
        @value={{this.overrides}}
        @onChange={{this.setOverrides}}
      />
    </Specimen>

    <Specimen @name="segmented-control" @title="Segmented control">
      <div class="grid justify-items-start gap-1.5">
        <span class="eva-field-label">Alert condition // 戦闘態勢</span>
        <EvaSegmented
          @label="Alert condition"
          @options={{CONDITIONS}}
          @value={{this.condition}}
          @onChange={{this.setCondition}}
        />
      </div>
    </Specimen>
  </template>
}
