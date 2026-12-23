# Line chart

Traces on a ruled field with an optional limit line. Package: `eva-ember`.

## When to use it

Use it to watch values against a `@limit`. When any value reaches it, the `@alarm` words appear.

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
import { EvaLineChart } from 'eva-ember';
```

## Examples

### Two series with status

`@status` lines appear one after another in the card head.

```gts
import { EvaLineChart, type ChartDatum, type ChartSeries } from 'eva-ember';

const data: ChartDatum[] = [
  { month: 'JAN', sync: 41, field: 28 },
  { month: 'FEB', sync: 52, field: 34 },
  { month: 'MAR', sync: 63, field: 44 },
];
const series: ChartSeries[] = [
  { key: 'sync', label: 'SYNC', tone: 'amber' },
  { key: 'field', label: 'FIELD', tone: 'mint' },
];
const status = [{ label: 'UNIT', value: 'KESTREL-04' }];

<template>
  <EvaLineChart
    @data={{data}}
    @xKey="month"
    @series={{series}}
    @status={{status}}
    @dots={{true}}
    @legend={{true}}
    @title="Sync ratio"
  />
</template>
```

### Data changing over time

A row a second against a limit of 85.

```gts
import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaLineChart, type ChartDatum, type ChartSeries } from 'eva-ember';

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
    <EvaLineChart
      @data={{this.rows}}
      @xKey="t"
      @series={{series}}
      @max={{100}}
      @limit={{85}}
      @title="Link monitor"
    />
  </template>
}
```

## API

### `<EvaLineChart>` arguments

- `@data` (`ChartDatum[]`, required): Rows in x order. Each row has the x field and one number per series key.
- `@xKey` (`string`, required): The field of each row that holds the x label.
- `@series` (`ChartSeries[]`, required): The fields to draw, with their legend names and tones.
- `@curve` (`ChartCurve`, optional, default `'natural'`): How the points are joined.
- `@limit` (`number`, optional): a value line; reaching it raises the alarm boxes
- `@alarm` (`string[]`, optional, default `['NEAR LIMIT', 'DANGER']`): alarm box words
- `@status` (`ChartStatus[]`, optional): Readouts in the card head; the head needs `@title` or `@status`.
- `@ticks` (`number`, optional, default `6`): Number of y steps.
- `@max` (`number`, optional): Fixed y maximum; without it the data and the limit set it.
- `@dots` (`boolean`, optional, default `false`): Mark each point.
- `@legend` (`boolean`, optional, default `false`): Show the series names under the plot.
- `@height` (`number`, optional, default `260`): Plot height in px.
- `@title` (`string`, optional): Heading of the card, and the accessible name of the chart.
- `@titleJp` (`string`, optional): Secondary heading beside the title; needs `@title`.
- `@description` (`string`, optional): Line under the title.
- `@footer` (`string`, optional): Main line under the plot.
- `@footerNote` (`string`, optional): Muted line under the footer.
- `@formatX` (`(v: number | string) => string`, optional, default `String`): Writes an x label.
- `@formatY` (`(v: number) => string`, optional, default `1234 as "1.2k", else up to one decimal`): Writes a value in ticks and the tooltip.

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
- The alarm words are in a polite live region.
- Lines draw themselves once, on mount. Flashing: the alarm words blink once a second.
- With reduced motion the lines and status appear at once and the alarm words hold still.

## Themes

- Original: a ruler, crosses and glowing traces.
- Modern: a plain grid with thin lines.
- Mono: greys; tell series apart by the legend.
- Original draws no x labels: `@xKey` and `@formatX` show under Modern and Mono only. This is as Eva does it, not a fault in your data.

## Related

- [Area chart](area-chart.md): `EvaAreaChart`: volume and shares over time.
- [Bar chart](bar-chart.md): `EvaBarChart`: stacked columns with alarm levels.
