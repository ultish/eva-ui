import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { EvaBarChart, type ChartDatum, type ChartSeries } from 'eva-ember';

const data: ChartDatum[] = [
  { hour: '09', core: 62, aux: 18 },
  { hour: '10', core: 96, aux: 20 },
  { hour: '11', core: 74, aux: 26 },
  { hour: '12', core: 120, aux: 24 },
];
const series: ChartSeries[] = [
  { key: 'core', label: 'CORE', tone: 'mint' },
  { key: 'aux', label: 'AUX', tone: 'blue' },
];

export default class extends Component {
  @tracked spike = false;

  toggle = () => (this.spike = !this.spike);

  <template>
    <button
      type="button"
      class="btn btn-sm"
      aria-pressed={{if this.spike "true" "false"}}
      {{on "click" this.toggle}}
    >Spike</button>
    <EvaBarChart
      @data={{data}}
      @xKey="hour"
      @series={{series}}
      @spike={{this.spike}}
      @alert={{130}}
      @legend={{true}}
      @title="Energy output"
    />
  </template>
}
