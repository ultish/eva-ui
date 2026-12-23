# Bar chart

Stacked columns with warning levels and a spike. Package: `eva-ember`.

## When to use it

Use it for amounts per bucket. A column total at `@warn` turns amber and at `@alert` red.

Data is an array of rows (`ChartDatum`): one field, named by `@xKey`, holds the x label and each `ChartSeries.key` names a number field. The y axis starts at 0; a missing or non-numeric value draws as 0.

To feed live data assign a new array to a tracked property (do not push into the old one), and drop old rows yourself.

## Install and setup

From `eva-ember`, styled by `eva-daisyui`. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

/* relative to this CSS file */
@source "../../node_modules/eva-ember/dist";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

Import it in a template:

```
import { EvaBarChart } from 'eva-ember';
```

## Examples

### Alarm levels and spike

`@spike` slams every column to the ceiling until you set it false.

```gts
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
```

### Data changing over time

A row a second, keeping the last twelve.

```gts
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
```

## API

### `<EvaBarChart>` arguments

- `@data` (`ChartDatum[]`, required): Rows in x order. Each row has the x field and one number per series key.
- `@xKey` (`string`, required): The field of each row that holds the x label.
- `@series` (`ChartSeries[]`, required): The fields to draw, stacked bottom to top in order.
- `@highlight` (`number[]`, optional): Column indexes in `@data` drawn as capsule stacks (Original) or accent bars.
- `@warn` (`number`, optional): a column total at or past this turns amber
- `@alert` (`number`, optional): a column total at or past this turns red
- `@spike` (`boolean`, optional): True slams every column to the ceiling. Passing true or false keeps headroom for it.
- `@spikeScale` (`number`, optional, default `2.8`): the tallest resting column sits at 1/spikeScale of the plot
- `@status` (`ChartStatus[]`, optional): Readouts in the card head; the head needs `@title` or `@status`.
- `@tags` (`string[]`, optional): outlined tags under the plot
- `@axes` (`boolean`, optional, default `false`): Show y ticks.
- `@legend` (`boolean`, optional, default `false`): Show the series names under the plot.
- `@height` (`number`, optional, default `240`): Plot height in px.
- `@title` (`string`, optional): Heading of the card, and the accessible name of the chart.
- `@titleJp` (`string`, optional): Secondary heading beside the title; needs `@title`.
- `@description` (`string`, optional): Line under the title.
- `@footer` (`string`, optional): Main line under the plot.
- `@footerNote` (`string`, optional): Muted line under the footer.
- `@ranges` (`ChartRange[]`, optional): Buttons that keep the last `points` rows. The first one starts pressed.
- `@formatX` (`(v: number | string) => string`, optional, default `String`): Writes an x label.
- `@formatY` (`(v: number) => string`, optional, default `1234 as "1.2k", else rounded`): Writes a value in ticks and the tooltip.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The chart card.

### Exported types

#### `ChartCurve`

How points are joined: smooth (never overshoots), straight or stepped.

```ts
type ChartCurve = 'natural' | 'linear' | 'step';
```

#### `ChartDatum`

One row: the x field and a number per series key. A missing or non-numeric value draws as 0.

```ts
type ChartDatum = Record<string, number | string>;
```

#### `ChartRange`

A button that narrows the chart to the newest rows: `@ranges` of `EvaAreaChart` and `EvaBarChart`. `EvaLineChart` takes none.

- `label` (`string`, required): Text on the button.
- `points` (`number`, required): How many rows from the end to keep.

#### `ChartSeries`

Series colours come from tones, so each theme keeps to its own palette.

- `key` (`string`, required): The field of each row that holds this series’ values.
- `label` (`string`, required): Name in the legend and tooltip.
- `tone` (`ChartTone`, optional, default `the next of the chart’s own tones`): Colour of the series or readout value.

#### `ChartStatus`

A readout in the card head.

- `label` (`string`, required): What is read, e.g. "SOURCE".
- `value` (`string`, required): Its value, already formatted.
- `tone` (`'amber' | 'red' | 'mint'`, optional, default `'amber'`): Colour of the series or readout value.

#### `ChartTone`

A series colour, resolved by the theme.

```ts
type ChartTone = 'amber' | 'red' | 'blue' | 'mint' | 'grey';
```

## Accessibility and keyboard

- The SVG is an image named by `@title`. The values are not read out: give the same numbers in text or a table if they matter.
- The hover tooltip is pointer only; the chart takes no keyboard focus.
- `@ranges` buttons are real buttons with `aria-pressed`.
- Columns ease to new values. A spike rises in under half a second, then the column heights jitter about 12 times a second.
- Flashing: during a spike the columns at or past `@alert` flash twice a second until it is reset.
- With reduced motion there is no entry animation, easing, jitter or flash: a spike jumps to its final height.

## Themes

- Original: capsule stacks and a mint floor ruler; columns in `@highlight` stand out.
- Modern: solid columns that grow from the floor.
- Mono: greys, with alert in white.
- Original draws no x labels: `@xKey` and `@formatX` show under Modern and Mono only. This is as Eva does it, not a fault in your data.

## Related

- [Line chart](line-chart.md): `EvaLineChart`: traces against a limit.
- [Area chart](area-chart.md): `EvaAreaChart`: volume and shares over time.
