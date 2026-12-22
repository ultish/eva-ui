import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import Choices from 'choices-ember/components/choices';
import namePart from '../modifiers/name-part.ts';

const SECTORS = [
  { value: 'geofront', label: 'Geofront' },
  { value: 'tokyo-3', label: 'Tokyo-3' },
  { value: 'terminal-dogma', label: 'Terminal Dogma' },
];
const UNITS = ['EVA-00', 'EVA-01', 'EVA-02'].map((unit) => ({
  value: unit,
  label: unit,
}));

// Eva's select has no search box, and no "press to select" hint.
const SELECT_CONFIG = {
  searchEnabled: false,
  shouldSort: false,
  itemSelectText: '',
};
const MULTI_CONFIG = { shouldSort: false, itemSelectText: '' };

export default class ChoicesDemo extends Component {
  @tracked sector = 'geofront';
  @tracked units = ['EVA-00', 'EVA-01'];

  pickSector = (value: string | string[] | null) => {
    this.sector = value as string;
  };

  pickUnits = (value: string | string[] | null) => {
    this.units = value as string[];
  };

  <template>
    <div data-test-choices="single" {{namePart ".choices" "Sector"}}>
      <Choices
        @options={{SECTORS}}
        @value={{this.sector}}
        @onChange={{this.pickSector}}
        @config={{SELECT_CONFIG}}
      />
    </div>
    <p class="label">Picked: <span data-test-picked>{{this.sector}}</span></p>
    <div
      data-test-choices="multiple"
      {{namePart ".choices__input--cloned" "Units"}}
    >
      <Choices
        @type="multiple"
        @options={{UNITS}}
        @value={{this.units}}
        @onChange={{this.pickUnits}}
        @config={{MULTI_CONFIG}}
      />
    </div>
  </template>
}
