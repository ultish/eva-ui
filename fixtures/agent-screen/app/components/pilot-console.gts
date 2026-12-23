import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import {
  EvaInputGroup,
  EvaLineChart,
  EvaMeter,
  EvaToastStack,
  type ChartDatum,
  type ChartSeries,
  type ToastService,
} from 'eva-ember';

const chartData: ChartDatum[] = [
  { run: 'T-4', sync: 41, field: 28 },
  { run: 'T-3', sync: 52, field: 34 },
  { run: 'T-2', sync: 63, field: 44 },
  { run: 'T-1', sync: 58, field: 51 },
  { run: 'NOW', sync: 72, field: 55 },
];

const chartSeries: ChartSeries[] = [
  { key: 'sync', label: 'SYNC', tone: 'amber' },
  { key: 'field', label: 'FIELD', tone: 'mint' },
];

export default class PilotConsole extends Component {
  @service declare toast: ToastService;

  @tracked pilot = '';
  @tracked unit = 'Unit-01';
  @tracked armed = false;

  setPilot = (value: string) => (this.pilot = value);

  setUnit = (event: Event) =>
    (this.unit = (event.target as HTMLSelectElement).value);

  setArmed = (event: Event) =>
    (this.armed = (event.target as HTMLInputElement).checked);

  submit = (event: SubmitEvent) => {
    event.preventDefault();
    const name = this.pilot.trim();
    if (!name) return;
    this.toast.push({
      variant: 'mint',
      message: `PILOT ${name} ASSIGNED TO ${this.unit}${this.armed ? ', ARMED' : ''}`,
      duration: 6000,
    });
  };

  <template>
    <main class="mx-auto max-w-3xl space-y-6 p-6">
      <h1 class="text-xl uppercase">Pilot console</h1>

      <form {{on "submit" this.submit}}>
        <fieldset class="fieldset bg-base-200 border border-base-300 p-4">
          <legend class="fieldset-legend">Pilot registration</legend>

          <label class="label" for="pilot">Pilot name</label>
          <EvaInputGroup
            id="pilot"
            name="pilot"
            required
            @value={{this.pilot}}
            @onInput={{this.setPilot}}
          />

          <label class="label" for="unit">Unit</label>
          <select id="unit" class="select w-full" {{on "change" this.setUnit}}>
            <option>Unit-00</option>
            <option selected>Unit-01</option>
            <option>Unit-02</option>
          </select>

          <label class="eva-row">
            <input
              type="checkbox"
              class="checkbox"
              checked={{this.armed}}
              {{on "change" this.setArmed}}
            />
            <span class="eva-row-label">Arm progressive knife</span>
          </label>

          <button type="submit" class="btn btn-primary">Register</button>
        </fieldset>
      </form>

      <EvaMeter
        @label="Sync ratio"
        @value={{72}}
        @showValue={{true}}
        @box={{true}}
      />

      <EvaLineChart
        @data={{chartData}}
        @xKey="run"
        @series={{chartSeries}}
        @max={{100}}
        @dots={{true}}
        @legend={{true}}
        @title="Sync history"
      />

      <div class="toast toast-top toast-end">
        <EvaToastStack />
      </div>
    </main>
  </template>
}
