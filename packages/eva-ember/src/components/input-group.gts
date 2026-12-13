import { on } from '@ember/modifier';
import Component from '@glimmer/component';

interface Signature {
  Args: {
    value: string;
    onInput: (value: string) => void;
  };
  /** Attributes go to the input. */
  Element: HTMLInputElement;
}

/** A text input with a CLR button, shown while there is something to clear. */
export default class EvaInputGroup extends Component<Signature> {
  input = (event: Event) =>
    this.args.onInput((event.target as HTMLInputElement).value);

  clear = (event: Event) => {
    const input = (event.currentTarget as HTMLElement)
      .previousElementSibling as HTMLInputElement;
    input.value = '';
    input.focus();
    this.args.onInput('');
  };

  <template>
    <div class="eva-input-group">
      <input
        class="input"
        value={{@value}}
        {{on "input" this.input}}
        ...attributes
      />
      {{#if @value}}
        <button
          type="button"
          class="eva-input-clear"
          aria-label="Clear"
          {{on "click" this.clear}}
        >CLR</button>
      {{/if}}
    </div>
  </template>
}
