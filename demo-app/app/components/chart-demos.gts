// The previews and examples of the live Area, Bar and Line Chart pages.
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import {
  EvaAreaChart,
  EvaBarChart,
  EvaLineChart,
  type ChartSeries,
  type ChartStatus,
} from 'eva-ember';
import {
  AREA_MONTHS,
  areaDays,
  BAR_SHIFT,
  LINE_MONTHS,
  lineTrace,
} from './chart-samples.ts';
import Specimen from './specimen.gts';

const DAYS = areaDays(90);
const MONTH_DAYS = areaDays(30);
const DRAW: ChartSeries[] = [
  { key: 'external', label: 'EXTERNAL', tone: 'blue' },
  { key: 'internal', label: 'INTERNAL', tone: 'amber' },
];
const RESERVE: ChartSeries[] = [
  { key: 'internal', label: 'INTERNAL', tone: 'red' },
];
const DAY_RANGES = [
  { label: '90 D', points: 90 },
  { label: '30 D', points: 30 },
  { label: '7 D', points: 7 },
];
const SYNC: ChartSeries[] = [{ key: 'sync', label: 'SYNC', tone: 'amber' }];
const OUTPUT: ChartSeries[] = [
  { key: 'field', label: 'FIELD', tone: 'red' },
  { key: 'sync', label: 'SYNC', tone: 'amber' },
];
const LOAD: ChartSeries[] = [{ key: 'load', label: 'LOAD', tone: 'mint' }];
const SHARE: ChartSeries[] = [
  { key: 'load', label: 'LOAD', tone: 'blue' },
  ...OUTPUT,
];

const CORE: ChartSeries[] = [{ key: 'core', label: 'CORE', tone: 'mint' }];
const RELAY: ChartSeries[] = [{ key: 'core', label: 'LOAD', tone: 'amber' }];
const SOURCES: ChartSeries[] = [
  ...CORE,
  { key: 'aux', label: 'AUX', tone: 'blue' },
];
const SHIFT_HIGHLIGHT = [3, 10];
const RELAY_HIGHLIGHT = [4];
const LAST_HOURS = BAR_SHIFT.slice(-8);
const FIRST_HOURS = BAR_SHIFT.slice(0, 8);
const RADIATION = [{ label: 'RADIATION', value: 'NEGATIVE' }];
const SURVEY = [
  { label: 'SOURCE', value: 'ANALYZING' },
  ...RADIATION,
  { label: 'HEAT', value: 'NEGATIVE' },
];
const HOLDING: ChartStatus[] = [
  { label: 'RELAY', value: 'HOLDING', tone: 'mint' },
];
const PLACES = ['SECTOR 9', 'KESTREL-04', 'CAGE 2'];
const SHIFT_TAGS = ['UNIT KESTREL-04', 'SHIFT B'];
const HOUR_RANGES = [
  { label: '14 H', points: 14 },
  { label: '6 H', points: 6 },
];

const TRACE = lineTrace(64);
const DRIFT = lineTrace(64).filter((_, i) => i % 4 === 0);
const SHORT_TRACE = lineTrace(48);
const PAIR_TRACE = lineTrace(12);
const STEP_TRACE = lineTrace(24);
const LINK: ChartSeries[] = [{ key: 'link', label: 'LINK A', tone: 'amber' }];
const LINK_MINT: ChartSeries[] = [
  { key: 'link', label: 'LINK A', tone: 'mint' },
];
const REFERENCE: ChartSeries[] = [
  { key: 'ref', label: 'REFERENCE', tone: 'blue' },
];
const LINKS = [...LINK, ...REFERENCE];
// the live "Reference drift" card abbreviates the label
const DRIFT_REFERENCE: ChartSeries[] = [
  { key: 'ref', label: 'REF', tone: 'blue' },
];
const PILOT: ChartSeries[] = [
  { key: 'sync', label: 'SYNC', tone: 'amber' },
  { key: 'field', label: 'FIELD', tone: 'mint' },
];
const UNIT = [{ label: 'UNIT', value: 'KESTREL-04' }];
const READERS = [...UNIT, { label: 'READ BY', value: 'NODE 3' }];
const signed = (v: number) => `+${String(Math.round(v)).padStart(2, '0')}`;

// The live preview's column, so labels thin out and chips wrap where they do
// there: 716px (302px on a 390px phone), and 702px (324px) in Modern and Mono.
const COLUMN =
  'flex w-full max-w-[716px] flex-col gap-3 max-[600px]:px-5 [[data-theme=eva-modern]_&]:max-w-[702px] [[data-theme=eva-mono]_&]:max-w-[702px] max-[600px]:[[data-theme=eva-modern]_&]:px-[9px] max-[600px]:[[data-theme=eva-mono]_&]:px-[9px]';

export const AreaChartDemo = <template>
  <Specimen @name="area-chart" @title="Area Chart">
    <div class={{COLUMN}}>
      <div class="eu-ac-gallery">
        <EvaAreaChart
          class="eu-ac-wide"
          @data={{DAYS}}
          @xKey="day"
          @series={{DRAW}}
          @stacked={{true}}
          @axes={{true}}
          @legend={{true}}
          @height={{250}}
          @ranges={{DAY_RANGES}}
          @title="Power draw"
          @titleJp="電力消費"
          @description="Internal battery against the external umbilical, last 90 days"
        />
        <EvaAreaChart
          @data={{AREA_MONTHS}}
          @xKey="month"
          @series={{SYNC}}
          @title="Sync ratio"
          @titleJp="同調率"
          @description="January to June"
          @footer="Up 5.2% this month"
          @footerNote="Pilot trials, unit KESTREL-04"
        />
        <EvaAreaChart
          @data={{AREA_MONTHS}}
          @xKey="month"
          @series={{OUTPUT}}
          @stacked={{true}}
          @legend={{true}}
          @title="Field output"
          @titleJp="出力"
          @description="Stacked: sync and field"
        />
        <EvaAreaChart
          @data={{AREA_MONTHS}}
          @xKey="month"
          @series={{LOAD}}
          @curve="step"
          @axes={{true}}
          @title="Relay load"
          @titleJp="負荷"
          @description="Step: the load changes in steps"
        />
        <EvaAreaChart
          @data={{AREA_MONTHS}}
          @xKey="month"
          @series={{SHARE}}
          @curve="linear"
          @expanded={{true}}
          @legend={{true}}
          @title="Share of draw"
          @titleJp="比率"
          @description="Expanded: each month to 100%"
        />
      </div>
      <EvaAreaChart
        @data={{MONTH_DAYS}}
        @xKey="day"
        @series={{DRAW}}
        @stacked={{true}}
        @axes={{true}}
        @legend={{true}}
        @title="KESTREL-04 POWER DRAW"
      />
      <EvaAreaChart
        @data={{MONTH_DAYS}}
        @xKey="day"
        @series={{DRAW}}
        @expanded={{true}}
        @legend={{true}}
        @title="POWER SOURCE SHARE"
      />
      <EvaAreaChart
        @data={{MONTH_DAYS}}
        @xKey="day"
        @series={{RESERVE}}
        @curve="step"
        @height={{180}}
        @title="INTERNAL RESERVE DRAW"
      />
    </div>
  </Specimen>
</template>;

export class BarChartDemo extends Component {
  @tracked surging = false;

  spike = () => (this.surging = true);
  reset = () => (this.surging = false);

  <template>
    <Specimen @name="bar-chart" @title="Bar Chart">
      <div class={{COLUMN}}>
        <div class="flex gap-3">
          <button
            type="button"
            class="btn btn-sm btn-error"
            {{on "click" this.spike}}
          >SPIKE</button>
          <button
            type="button"
            class="btn btn-sm"
            {{on "click" this.reset}}
          >RESET</button>
        </div>
        <div class="eu-ac-gallery">
          <EvaBarChart
            class="eu-ac-wide"
            @data={{BAR_SHIFT}}
            @xKey="hour"
            @series={{CORE}}
            @highlight={{SHIFT_HIGHLIGHT}}
            @warn={{150}}
            @alert={{190}}
            @spike={{this.surging}}
            @status={{SURVEY}}
            @tags={{PLACES}}
            @height={{300}}
            @title="Energy output"
            @titleJp="出力観測"
            @description="Shift 3 · core draw by hour"
          />
          <EvaBarChart
            @data={{LAST_HOURS}}
            @xKey="hour"
            @series={{SOURCES}}
            @axes={{true}}
            @legend={{true}}
            @title="Draw by source"
            @titleJp="電源"
            @description="Stacked: core and auxiliary"
            @footer="Core peaked at 13:00"
            @footerNote="Hourly, unit KESTREL-04"
          />
          <EvaBarChart
            @data={{FIRST_HOURS}}
            @xKey="hour"
            @series={{RELAY}}
            @highlight={{RELAY_HIGHLIGHT}}
            @status={{HOLDING}}
            @title="Relay load"
            @titleJp="負荷"
            @description="One hour flagged"
          />
        </div>
        <EvaBarChart
          @data={{BAR_SHIFT}}
          @xKey="hour"
          @series={{CORE}}
          @highlight={{SHIFT_HIGHLIGHT}}
          @status={{RADIATION}}
          @title="CORE OUTPUT"
        />
        <EvaBarChart
          @data={{BAR_SHIFT}}
          @xKey="hour"
          @series={{SOURCES}}
          @warn={{100}}
          @alert={{130}}
          @axes={{true}}
          @legend={{true}}
          @title="SHIFT OUTPUT"
        />
        <EvaBarChart
          @data={{BAR_SHIFT}}
          @xKey="hour"
          @series={{CORE}}
          @ranges={{HOUR_RANGES}}
          @tags={{SHIFT_TAGS}}
          @height={{180}}
        />
      </div>
    </Specimen>
  </template>
}

export const LineChartDemo = <template>
  <Specimen @name="line-chart" @title="Line Chart">
    <div class={{COLUMN}}>
      <div class="eu-ac-gallery">
        <EvaLineChart
          class="eu-ac-wide"
          @data={{TRACE}}
          @xKey="t"
          @series={{LINK}}
          @curve="linear"
          @max={{12}}
          @ticks={{12}}
          @limit={{10.5}}
          @formatY={{signed}}
          @status={{READERS}}
          @height={{340}}
          @title="Link monitor"
          @titleJp="波形表示"
          @description="Phase 4 · link A"
        />
        <EvaLineChart
          @data={{LINE_MONTHS}}
          @xKey="month"
          @series={{PILOT}}
          @ticks={{4}}
          @dots={{true}}
          @legend={{true}}
          @title="Sync ratio"
          @titleJp="同調率"
          @description="January to June"
          @footer="Up 5.2% this month"
          @footerNote="Pilot trials, unit KESTREL-04"
        />
        <EvaLineChart
          @data={{DRIFT}}
          @xKey="t"
          @series={{DRIFT_REFERENCE}}
          @curve="step"
          @max={{10}}
          @ticks={{5}}
          @title="Reference drift"
          @titleJp="基準"
          @description="Step: the reference moves in steps"
        />
      </div>
      <EvaLineChart
        @data={{SHORT_TRACE}}
        @xKey="t"
        @series={{LINK}}
        @curve="linear"
        @max={{12}}
        @ticks={{12}}
        @limit={{10.5}}
      />
      <EvaLineChart
        @data={{PAIR_TRACE}}
        @xKey="t"
        @series={{LINKS}}
        @dots={{true}}
        @legend={{true}}
        @height={{220}}
      />
      <EvaLineChart
        @data={{STEP_TRACE}}
        @xKey="t"
        @series={{LINK_MINT}}
        @curve="step"
        @status={{UNIT}}
        @height={{200}}
      />
    </div>
  </Specimen>
</template>;
