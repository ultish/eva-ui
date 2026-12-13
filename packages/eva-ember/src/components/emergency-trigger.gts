import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import EvaEmergency, { type EmergencyOptions } from './emergency.gts';

interface Signature {
  Args: { emergency?: EmergencyOptions };
  /** The button's text. */
  Blocks: { default: [] };
  Element: HTMLButtonElement;
}

/** A button that owns the open state and raises the takeover. */
export default class EvaEmergencyTrigger extends Component<Signature> {
  @tracked open = false;

  raise = () => (this.open = true);
  change = (open: boolean) => (this.open = open);

  <template>
    <button type="button" {{on "click" this.raise}} ...attributes>
      {{#if (has-block)}}{{yield}}{{else}}RAISE EMERGENCY{{/if}}
    </button>
    <EvaEmergency
      @open={{this.open}}
      @onOpenChange={{this.change}}
      @label={{@emergency.label}}
      @message={{@emergency.message}}
      @code={{@emergency.code}}
      @dismissible={{@emergency.dismissible}}
      @onAcknowledge={{@emergency.onAcknowledge}}
      @seed={{@emergency.seed}}
      @from={{@emergency.from}}
      @igniteMs={{@emergency.igniteMs}}
      @pulse={{@emergency.pulse}}
    />
  </template>
}
