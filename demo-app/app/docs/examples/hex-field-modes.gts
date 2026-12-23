import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaHexField, EvaSegmented, type HexFieldMode } from 'eva-ember';

const modes = [
  { value: 'operation', label: 'OPERATION' },
  { value: 'breach', label: 'BREACH' },
  { value: 'spread', label: 'SPREAD' },
];
const tags = [{ code: 'ZONE A-17', label: 'EDGE CACHE' }];

export default class extends Component {
  @tracked mode: HexFieldMode = 'operation';

  pick = (mode: string) => (this.mode = mode as HexFieldMode);

  <template>
    <div class="flex flex-col gap-3">
      <EvaHexField @mode={{this.mode}} @tags={{tags}} @eyebrow="KESTREL-04" />
      <EvaSegmented
        @label="Mode"
        @options={{modes}}
        @value={{this.mode}}
        @onChange={{this.pick}}
      />
    </div>
  </template>
}
