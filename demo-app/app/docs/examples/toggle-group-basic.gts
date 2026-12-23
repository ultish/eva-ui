import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaToggleGroup } from 'eva-ember';

const OPTIONS = [
  { value: 'field', label: 'A.T. field' },
  { value: 'dummy', label: 'Dummy plug' },
  { value: 'berserk', label: 'Berserk' },
];

export default class Overrides extends Component {
  @tracked pressed = ['field'];

  setPressed = (value: string[]) => (this.pressed = value);

  <template>
    <EvaToggleGroup
      @label="Overrides"
      @options={{OPTIONS}}
      @value={{this.pressed}}
      @onChange={{this.setPressed}}
    />
    <p class="label">Pressed: {{#each this.pressed as |p|}}{{p}} {{/each}}</p>
  </template>
}
