import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaBarChart, type ChartDatum, type ChartSeries } from 'eva-ember';

const series: ChartSeries[] = [{ key: 'load', label: 'LOAD', tone: 'mint' }];

const row = (t: number): ChartDatum => ({
  t: `T+${t}`,
  load: 50 + Math.round(40 * Math.sin(t / 2)),
});

export default class extends Component {
  @tracked rows = Array.from({ length: 12 }, (_, t) => row(t));
  next = 12;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 1000);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  // a new array each time: keep the last 12 rows
  tick = () => (this.rows = [...this.rows.slice(1), row(this.next++)]);

  <template>
    <EvaBarChart
      @data={{this.rows}}
      @xKey="t"
      @series={{series}}
      @warn={{70}}
      @alert={{85}}
      @axes={{true}}
      @title="Core draw"
    />
  </template>
}
