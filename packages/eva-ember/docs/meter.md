# Meter

A gauge for one value in a known range, coloured by whether it is good. Package: `eva-ember`.

## When to use it

Use `<EvaMeter />` to show where a measured value sits now: battery, sync ratio, pressure. It takes HTML meter's `low`, `high` and `optimum`, and picks mint, amber or red from them.

For the progress of a task use daisyUI's `progress`. For several values side by side use `EvaLevelBars`.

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

Import the component in a template:

```
import { EvaMeter } from 'eva-ember';
```

## Examples

### Levels

The tone follows `@low`, `@high` and `@optimum`.

```gts
import { EvaMeter } from 'eva-ember';

<template>
  <div class="grid gap-4">
    <EvaMeter @label="Sync ratio" @value={{72}} @showValue={{true}} />
    <EvaMeter
      @label="Internal battery"
      @value={{18}}
      @low={{25}}
      @high={{60}}
      @optimum={{90}}
      @showValue={{true}}
      @box={{true}}
    />
  </div>
</template>
```

### Cells, ticks and a formatted value

`@formatValue` also sets what screen readers hear.

```gts
import { EvaMeter } from 'eva-ember';

const depth = (value: number) => `${value} m`;

<template>
  <div class="grid gap-4">
    <EvaMeter
      @label="Depth"
      @value={{640}}
      @max={{1000}}
      @formatValue={{depth}}
      @showValue={{true}}
      @ticks={{true}}
      @tone="grey"
    />
    <EvaMeter @label="LCL reserve" @value={{55}} @segments={{20}} @size="lg" />
  </div>
</template>
```

## API

### `<EvaMeter>` arguments

- `@value` (`number`, required): The measured value. It is clamped to min and max for the bar.
- `@min` (`number`, optional, default `0`): Low end of the scale.
- `@max` (`number`, optional, default `100`): High end of the scale.
- `@low` (`number`, optional): Upper bound of the low region, as on HTML meter. Also marked on the track.
- `@high` (`number`, optional): Lower bound of the high region, as on HTML meter. Also marked on the track.
- `@optimum` (`number`, optional, default `the middle of min and max`): Where the good values are: below `low` means low is good, above `high` means high is good.
- `@label` (`string`, optional): Text above the gauge, left. It also names the meter for screen readers.
- `@showValue` (`boolean`, optional, default `false`): Show the value above the gauge, right.
- `@formatValue` (`(value: number, details: GaugeValueDetails) => string | number`, optional, default `the value as a percentage, such as "64%"`): Callback that formats the value: its result replaces the default text and is also read to screen readers.
- `@ticks` (`boolean | number`, optional, default `false`): Tick marks under the gauge: true for 10 intervals, or the count.
- `@segments` (`number`, optional): Draw as this many cells instead of a continuous bar.
- `@tone` (`GaugeTone`, optional, default `derived from low, high and optimum`): Fixed colour.
- `@marks` (`boolean`, optional, default `true when low or high is given`): Mark low and high on the track.
- `@size` (`GaugeSize`, optional, default `'md'`): Track thickness.
- `@box` (`boolean`, optional, default `false`): Draw the framed box around the gauge.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The `role="meter"` root: the whole gauge with its label and ticks.

### Exported types

#### `GaugeSize`

Track thickness.

```ts
type GaugeSize = 'sm' | 'md' | 'lg';
```

#### `GaugeTone`

The colour a gauge draws in. Each theme maps it (Mono to greys only).

```ts
type GaugeTone = 'mint' | 'amber' | 'red' | 'grey';
```

#### `GaugeValueDetails`

What `formatValue` receives beside the value.

- `min` (`number`, required): The low end of the scale.
- `max` (`number`, required): The high end of the scale.
- `percent` (`number`, required): Where the value sits between min and max, 0 to 100.

#### `MeterLevel`

Where the value falls against low / high / optimum (as HTML meter reads it).

```ts
type MeterLevel = 'optimum' | 'suboptimal' | 'critical';
```

### Helpers

- `meterLevel(value: number, input: { min?: number; max?: number; low?: number; high?: number; optimum?: number; }): MeterLevel`: Which region a value is in, by the HTML <meter> algorithm: what picks the tone.

## Accessibility and keyboard

- The root has `role="meter"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext` (the formatted value).
- `@label` names it. Without a label it is named "Meter", so pass `aria-label` to say what it measures.
- It is read-only and not focusable.
- Colour is not announced: if red means trouble, say so in the label or the formatted value.
- The default text is the value followed by a percent sign, whatever `@max` is. Pass `@formatValue` when the scale is not 0 to 100.

## Themes

- Original: a bordered track filled by tone.
- Modern: a thinner hatched track; mint draws as yellow and amber as a yellow and red mix.
- Mono: greys only, with red drawn white. Do not rely on tone to tell states apart.

## Related

- Level bars: `EvaLevelBars`: several columns with a safety line.
- Stat tile: `EvaStatTile`: a number without a range.
- Progress: daisyUI `progress` for how far a task has got.
