# Offset strips

A strip of recent offset history per channel against the limit band. Package: `eva-ember`.

## When to use it

Use it to see how each channel got where it is. History is sampled every 50 ms from the current offsets, for `@history` seconds.

A channel (`SyncChannel`) needs `id` and `label`. Feed measurements with `@offsets`, degrees by channel id, or let a `@scenario` (`locked`, `drifting`, `lost`) move the channels toward their `target`.

Given `@channels`, it makes its own model. To keep several parts on one clock pass each the same `@model` (see Sync model).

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
import { EvaOffsetStrips } from 'eva-ember';
```

## Examples

### Live offsets

The strips fill with what you feed.

```gts
import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaOffsetStrips, type SyncChannel } from 'eva-ember';

const channels: SyncChannel[] = [
  { id: 'a', label: 'LINK 01', target: 8 },
  { id: 'b', label: 'LINK 02', target: -21 },
  { id: 'c', label: 'LINK 03', target: 47 },
];

export default class extends Component {
  @tracked offsets = { a: 0, b: 0, c: 0 };
  step = 0;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 200);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  // your measurements, in degrees, by channel id
  tick = () => {
    const s = ++this.step / 10;
    this.offsets = {
      a: 8 * Math.sin(s),
      b: -20 * Math.sin(s / 2),
      c: 45 * Math.sin(s / 3),
    };
  };

  <template>
    <EvaOffsetStrips @channels={{channels}} @offsets={{this.offsets}} />
  </template>
}
```

## API

### `<EvaOffsetStrips>` arguments

- `@model` (`SyncModel`, optional): A shared model. With it, the channels and the model options are ignored.
- `@channels` (`SyncChannel[]`, optional): The channels of the part's own model, when no `model` is given.
- `@scenario` (`SyncScenario`, optional, default `'locked'`): Where the channels are heading: `locked`, `drifting` or `lost`. A change starts a transition.
- `@duration` (`number`, optional, default `6000`): How long a scenario change takes, ms.
- `@offsets` (`Record<string, number>`, optional): Exact offsets by channel id, degrees. Overrides scenario and noise.
- `@threshold` (`number`, optional, default `30`): Past it a channel is out; past half of it, drifting. Fixed when the model is made.
- `@range` (`number`, optional, default `90`): The offset scales run from -range to +range. Fixed when the model is made.
- `@frequency` (`number`, optional, default `1`): Reference frequency, Hz. Fixed when the model is made.
- `@history` (`number`, optional, default `12`): Seconds of offset history kept. Fixed when the model is made.
- `@paused` (`boolean`, optional, default `false`): Freeze on the current frame.
- `@spread` (`number`, optional, default `1`): Scales how far the channels fan apart.
- `@onStateChange` (`(reading: SyncReading) => void`, optional): Called when any channel state, or the worst one, changes.
- `@caption` (`string | null`, optional, default `'OFFSET HISTORY'`): Caption at the top left; null or "" hides it.
- `@captionJp` (`string | null`, optional, default `'位相偏差履歴'`): Second part of the caption; null hides it.
- `@unit` (`string | null`, optional, default `"±<range>° · LAST <history> s"`): Text at the top right; null hides it.
- `@showLabels` (`boolean`, optional, default `true`): Show channel names.
- `@showValues` (`boolean`, optional, default `true`): Show the current offset.
- `@showTags` (`boolean`, optional, default `true`): Show the state tag.
- `@showTimeAxis` (`boolean`, optional, default `true`): Show seconds under the strips.
- `@tags` (`OffsetStripTags`, optional): Tag wording per state.
- `@ariaLabel` (`string`, optional, default `"<caption>: N channels over the last H seconds, …"`): Accessible name of the drawing.

Blocks: none.

`...attributes` goes to an `SVGSVGElement`: The SVG, an image with a summary as its name.

### Exported types

#### `OffsetStripTags`

The tag wording for each channel state (`lock`, `drift`, `out`); `jp` is the small second word.

```ts
type OffsetStripTags = Partial<Record<SyncState, { label: string; jp?: string; }>>;
```

## Accessibility and keyboard

- An image whose name gives the channel count, window and limit, not the values.
- Flashing: the tag of a channel that is out of phase blinks once a second. It holds still with reduced motion.
- Below 560px wide the labels and tags shorten and the drawing is laid out again.
- With reduced motion it draws still frames and a scenario change jumps to its end. `@paused` also stops the frames but does not jump: a scenario change draws one frame, near the old offsets. The transition is timed from the change and shows when unpaused. Frames stop while it is offscreen or the tab is hidden.

## Themes

- Original: amber, mint and red on a ruled grid.
- Modern: hairlines and small labels, no glow.
- Mono: greys, with out of phase in white.

## Related

- [Sync model](sync-model.md): `SyncModel`: share one clock between instruments.
- [Phase plot](phase-plot.md): `EvaPhasePlot`: current offsets on one scale.
- [Scope](scope.md): `EvaScope`: traces against a reference wave.
