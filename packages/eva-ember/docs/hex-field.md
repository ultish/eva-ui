# Hex field

A live hexagonal lattice on a canvas, with an optional plate, callouts and caution bands. Package: `eva-ember`.

## When to use it

Use it as the status of a barrier or a spreading fault: `operation` is calm, `breach` is red, `spread` shows a front covering the field.

Feed it through arguments: `@intensity` is 0 to 100, and in spread mode `@spreadProgress` (0 to 1) places the front from your own data. Without it the field animates itself over `@spreadDuration` seconds.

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
import { EvaHexField } from 'eva-ember';
```

## Examples

### Modes

Only one field is mounted here; each canvas costs a frame loop while on screen.

```gts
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
```

## API

### `<EvaHexField>` arguments

- `@mode` (`HexFieldMode`, optional, default `'operation'`): A centred ember cluster, a red breach, or a front spreading over the field.
- `@intensity` (`number`, optional, default `74`): 0 to 100: how strong the field reads.
- `@label` (`boolean`, optional, default `true`): false removes the plate, tags and alarm.
- `@eyebrow` (`string`, optional): Small line at the top of the plate.
- `@title` (`string | null`, optional, default `'FIELD ACTIVE'`): The plate's main line; null drops it.
- `@subtitle` (`string`, optional): Line under the title.
- `@nameplate` (`string`, optional): Text in the plate on the top band; omit for a plain band.
- `@bands` (`boolean | 'top' | 'bottom'`, optional, default `true`): Caution bands above and below the field.
- `@frame` (`boolean`, optional, default `true`): Draw the outer frame.
- `@interactive` (`boolean`, optional, default `true`): Pointer glow and click ripples.
- `@tags` (`HexFieldTag[]`, optional): Callouts at the top left of the field.
- `@alarm` (`{ line?: string; word: string; } | null`, optional): A large warning at the bottom of the field: an optional small line and the word.
- `@spreadDuration` (`number`, optional, default `8`): Spread mode: seconds for the front to cover the field.
- `@spreadCurve` (`HexFieldCurve`, optional, default `'linear'`): Spread mode: how the front advances over time.
- `@spreadLoop` (`boolean`, optional, default `false`): When covered, hold and start again.
- `@spreadProgress` (`number`, optional): Spread mode: drive the front yourself, 0 to 1.
- `@ariaLabel` (`string`, optional, default `"Hex field, <mode>, <intensity>%"`): Accessible name of the drawing.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The root around the bands and the canvas.

### Exported types

#### `HexFieldCurve`

How the spread front advances over time; a function maps 0..1 time to 0..1 reach.

```ts
type HexFieldCurve = 'linear' | 'exponential' | 'logistic' | 'ease-out' | ((t: number) => number);
```

#### `HexFieldMode`

What the field shows.

```ts
type HexFieldMode = 'operation' | 'breach' | 'spread';
```

#### `HexFieldTag`

A callout tag drawn at the top left of the field.

- `code` (`string`, required): Short code; tags are keyed by it.
- `label` (`string`, required): What the code names.

## Accessibility and keyboard

- The canvas is an image named `@ariaLabel`, or the mode and intensity. The plate is a polite live region. Tags and the alarm are hidden from assistive technology, so repeat what matters in the title or subtitle.
- With `@interactive` (default) the pointer glows and a click ripples; it is decoration and has no keyboard equivalent.
- Flashing: there is no full-field blink. In spread mode single cells flicker a little over once a second.
- With reduced motion the canvas draws still frames, and spread shows the field already covered unless `@spreadProgress` is set.
- Frames stop while it is offscreen or the tab is hidden.

## Themes

- Original: ember cluster on a blue to green lattice.
- Modern and Mono: redrawn from their own palettes; Mono is grey.

## Related

- [Waveform](waveform.md): `EvaWaveform`: a live phase ribbon.
- [Emergency hex](emergency-hex.md): `EvaEmergencyHex`: one tile of the takeover wall.
