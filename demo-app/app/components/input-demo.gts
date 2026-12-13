import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaField, EvaInputGroup } from 'eva-ember';

export default class InputDemo extends Component {
  @tracked code = 'CODE: 418-AAA';

  setCode = (code: string) => (this.code = code);

  <template>
    <EvaField @label="Directive access code" as |field|>
      <EvaInputGroup
        id={{field.id}}
        placeholder="ENTER CODE..."
        @value={{this.code}}
        @onInput={{this.setCode}}
      />
    </EvaField>
    <EvaField @label="Bridge operator log" as |field|>
      <textarea
        id={{field.id}}
        class="textarea w-full"
        rows="3"
        value="Pattern Blue detected at 380m. Counter-field standing by."
      ></textarea>
    </EvaField>
  </template>
}
