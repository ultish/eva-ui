import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import Choices from 'choices-ember/components/choices';

const UNITS = ['EVA-00', 'EVA-01', 'EVA-02'].map((unit) => ({
  value: unit,
  label: unit,
}));
// Eva's select has no search box, and no "press to select" hint.
const SINGLE = {
  searchEnabled: false,
  shouldSort: false,
  itemSelectText: '',
  labelId: 'doc-choices-lead',
};
// placeholderValue also names the text input
const MULTI = {
  shouldSort: false,
  itemSelectText: '',
  placeholderValue: 'Add wing unit',
};

export default class Units extends Component {
  @tracked lead = 'EVA-01';
  @tracked wing = ['EVA-00'];

  setLead = (value: string | string[] | null) => (this.lead = value as string);
  setWing = (value: string | string[] | null) =>
    (this.wing = value as string[]);

  <template>
    <span class="eva-field-label" id="doc-choices-lead">Lead unit</span>
    <Choices
      @theme="default"
      @options={{UNITS}}
      @value={{this.lead}}
      @onChange={{this.setLead}}
      @config={{SINGLE}}
    />
    <span class="eva-field-label">Wing units</span>
    <Choices
      @type="multiple"
      @theme="default"
      @options={{UNITS}}
      @value={{this.wing}}
      @onChange={{this.setWing}}
      @config={{MULTI}}
    />
  </template>
}
