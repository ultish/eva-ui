import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaSegmented } from 'eva-ember';

const OPTIONS = [
  { value: 'standby', label: 'STANDBY', tone: 'mint' as const },
  { value: 'contact', label: 'PATTERN BLUE' },
  { value: 'critical', label: 'CRITICAL', tone: 'alert' as const },
];

export default class Condition extends Component {
  @tracked condition = 'standby';

  setCondition = (value: string) => (this.condition = value);

  <template>
    <EvaSegmented
      @label="Alert condition"
      @options={{OPTIONS}}
      @value={{this.condition}}
      @onChange={{this.setCondition}}
    />
  </template>
}
