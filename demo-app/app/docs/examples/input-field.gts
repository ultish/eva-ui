import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaField, EvaInputGroup } from 'eva-ember';

export default class AccessCode extends Component {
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
  </template>
}
