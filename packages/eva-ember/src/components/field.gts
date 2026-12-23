import { hash } from '@ember/helper';
import { guidFor } from '@ember/object/internals';
import Component from '@glimmer/component';

interface Signature {
  Args: {
    /** The label's text. */
    label: string;
  };
  Blocks: {
    /** Give `field.id` to the control, so the label names it. */
    default: [field: { id: string }];
  };
  /** The field wrapper. */
  Element: HTMLDivElement;
}

/** Eva's field: a caps label over one control. */
export default class EvaField extends Component<Signature> {
  id = `eva-field-${guidFor(this)}`;

  <template>
    <div class="eva-field" ...attributes>
      <label class="eva-field-label" for={{this.id}}>{{@label}}</label>
      {{yield (hash id=this.id)}}
    </div>
  </template>
}
