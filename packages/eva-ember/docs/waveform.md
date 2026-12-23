# Waveform

A live ribbon of two tubes whose separation shows a phase error. Package: `eva-ember`.

## When to use it

Use it to show one signed phase value as a picture. `@phase` is -50 to +50; past `@tolerance` the offset tube turns to its alert colour.

To feed it, change `@phase`. It does not plot your samples: the wave itself is generated.

With no title, readout or legend it is the bare plot and fills its parent, so the parent needs a height.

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
import { EvaWaveform } from 'eva-ember';
```

## Examples

### Feeding the phase

A `WaveformReadout` gives the header box its own `label`, `value` and `unit`. `@readout={{true}}` shows the signed phase instead.

```gts
import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaWaveform, type WaveformReadout } from 'eva-ember';

export default class extends Component {
  @tracked phase = 0;
  step = 0;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 500);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  tick = () => {
    this.step++;
    this.phase = Math.round(40 * Math.sin(this.step / 5));
  };

  get readout(): WaveformReadout {
    return { label: 'PHASE ERROR', value: this.phase, unit: 'deg' };
  }

  <template>
    <EvaWaveform
      @title="Link A"
      @phase={{this.phase}}
      @readout={{this.readout}}
      @legend={{true}}
      @height={{220}}
    />
  </template>
}
```

## API

### `<EvaWaveform>` arguments

- `@phase` (`number`, optional, default `12`): Separation of the offset tube from the signal, -50 to +50.
- `@tolerance` (`number`, optional, default `22`): |phase| above this paints the offset tube in its alert colour.
- `@reference` (`boolean`, optional, default `false`): One steady reference tube instead of signal and offset.
- `@amplitude` (`number`, optional, default `0.36`): Share of the plot height, 0 to 0.5.
- `@speed` (`number`, optional, default `1`): Time multiplier; 0 holds the wave still.
- `@cycles` (`number`, optional, default `1.25`): Wavelengths across the plot.
- `@paused` (`boolean`, optional, default `false`): Hold the current frame.
- `@axis` (`boolean`, optional, default `true`): Show the scale under the plot.
- `@ticks` (`WaveformTicks`, optional, default `-5 to 5 by 1`): The scale under the plot.
- `@grid` (`boolean`, optional, default `true`): Show the crosses.
- `@rails` (`boolean`, optional, default `true`): Show the two rails.
- `@title` (`string`, optional): Heading over the plot, also part of the accessible name.
- `@subtitle` (`string`, optional): Line under the title.
- `@readout` (`boolean | WaveformReadout`, optional, default `false`): A value box in the header; true shows the signed phase.
- `@legend` (`boolean | WaveformLegendItem[]`, optional, default `false`): Items under the plot; true lists the visible tubes.
- `@header` (`boolean`, optional, default `true`): False hides the header even with a title or readout.
- `@colors` (`WaveformColors`, optional): Colour overrides for this instance.
- `@height` (`number | string`, optional): Plot height in px (or any CSS length).
- `@ariaLabel` (`string`, optional, default `"<title>: live waveform"`): Accessible name of the drawing.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The root, which fills its parent when bare.

### Exported types

#### `WaveformColors`

Colour overrides; each also reads from a --wf-* property on the root.

- `background` (`string`, optional): Plot background.
- `grid` (`string`, optional): The crosses.
- `carrier` (`string`, optional): The dim tube behind.
- `signal` (`string | [string, string, string]`, optional): The signal tube: one colour, or three across the tube.
- `offset` (`string | [string, string]`, optional): The offset tube: one colour, or [normal, out of tolerance].
- `reference` (`string | [string, string]`, optional): The reference tube: one colour, or two across it.
- `rail` (`string`, optional): The rails.
- `scale` (`string`, optional): Scale ticks and numbers.

#### `WaveformLegendItem`

One item under the plot.

- `label` (`string`, required): Text of the item.
- `tone` (`WaveformTone`, optional): Which tube the swatch borrows its colour from; default "signal".
- `color` (`string`, optional): Any CSS colour; wins over `tone`.

#### `WaveformReadout`

The value box in the header.

- `label` (`string`, optional): Small text over the value.
- `value` (`string | number`, optional): Defaults to the signed phase.
- `unit` (`string`, optional): Small text after the value.

#### `WaveformTicks`

The scale under the plot.

- `min` (`number`, optional, default `-5`): First tick.
- `max` (`number`, optional, default `5`): Last tick.
- `step` (`number`, optional, default `1`): Distance between ticks.
- `format` (`(n: number) => string`, optional, default `signed, "+3"`): Writes a tick label.

#### `WaveformTone`

Which tube a legend swatch is coloured after.

```ts
type WaveformTone = 'signal' | 'offset' | 'carrier' | 'reference';
```

## Accessibility and keyboard

- The canvas is an image named `@ariaLabel`, or by `@title`. The wave is not described, so use `@readout` to give the number.
- The readout is a polite live region: with fast data it can speak too often. Update it less often or leave it off.
- Nothing flashes. With reduced motion the wave stands still and repaints only when an argument changes. `@paused` does the same on demand.
- Frames stop while it is offscreen or the tab is hidden.

## Themes

- Original: magenta and amber tubes with glow. `--wf-*` properties or `@colors` override them.
- Modern and Mono: thinner strands in their palettes.

## Related

- [Hex field](hex-field.md): `EvaHexField`: a live hexagonal lattice.
- [Scope](scope.md): `EvaScope`: traces against a reference wave.
