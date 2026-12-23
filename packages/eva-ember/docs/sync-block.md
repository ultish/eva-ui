# Sync block

Header, four readouts, phase plot, scope and history on one model. Package: `eva-ember`.

## When to use it

Use it for a whole synchronization panel. Turn parts off with the `@show…` arguments.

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
import { EvaSyncBlock } from 'eva-ember';
```

## Examples

### Scenarios

`syncPreset` gives sample channels.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import {
  EvaSyncBlock,
  EvaSegmented,
  syncPreset,
  type SyncScenario,
} from 'eva-ember';

const { channels } = syncPreset('critical');
const scenarios = ['locked', 'drifting', 'lost'].map((value) => ({
  value,
  label: value.toUpperCase(),
}));

export default class extends Component {
  @tracked scenario: SyncScenario = 'locked';

  pick = (value: string) => (this.scenario = value as SyncScenario);

  <template>
    <div class="flex flex-col gap-3">
      <EvaSegmented
        @label="Scenario"
        @options={{scenarios}}
        @value={{this.scenario}}
        @onChange={{this.pick}}
      />
      <EvaSyncBlock @channels={{channels}} @scenario={{this.scenario}} />
    </div>
  </template>
}
```

### Your own offsets

Fixed measurements; reassign `offsets` as readings arrive.

```gts
import { EvaSyncBlock, type SyncChannel } from 'eva-ember';

const channels: SyncChannel[] = [
  { id: 'a', label: 'REPLICA 1' },
  { id: 'b', label: 'REPLICA 2' },
];
const offsets = { a: 3, b: 41 };

<template>
  <EvaSyncBlock
    @channels={{channels}}
    @offsets={{offsets}}
    @source="ORDERS DB · REPLICATION"
    @showScope={{false}}
  />
</template>
```

## API

### `<EvaSyncBlock>` arguments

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
- `@title` (`string | null`, optional, default `'SYNCHRONIZATION'`): Title plate; null hides it.
- `@titleJp` (`string | null`, optional, default `'同期'`): Second title; null hides it.
- `@source` (`string | null`, optional, default `'KESTREL-04 · PHASE MONITOR'`): Shown beside the title; null hides it.
- `@meta` (`string | null`, optional): Line under the source; defaults to channels, reference and limit; null hides it.
- `@showHeader` (`boolean`, optional, default `true`): Show the title row.
- `@showStatus` (`boolean`, optional, default `true`): Show the state plate in the header.
- `@scopeAlarm` (`string | null`, optional, default `'OUT OF PHASE'`): The scope's alarm plate; null hides it.
- `@scopeAlarmJp` (`string | null`, optional, default `'位相逸脱'`): Second line of the scope alarm plate; null hides it.
- `@showReadouts` (`boolean`, optional, default `true`): Show the four readout tiles.
- `@showPlot` (`boolean`, optional, default `true`): Show the phase plot.
- `@showScope` (`boolean`, optional, default `true`): Show the reference scope.
- `@showStrips` (`boolean`, optional, default `true`): Show the offset history.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The dashboard root.

## Accessibility and keyboard

- The status plate is a polite live region and announces a change of state. The plots are images; the readout tiles give the numbers as text.
- Flashing: the scope alarm plate and out-of-phase tags blink once a second, and hold still with reduced motion.
- With reduced motion it draws still frames and a scenario change jumps to its end. `@paused` also stops the frames but does not jump: a scenario change draws one frame, near the old offsets. The transition is timed from the change and shows when unpaused. Frames stop while it is offscreen or the tab is hidden.

## Themes

- Original: amber, mint and red on a ruled grid.
- Modern: hairlines and small labels, no glow.
- Mono: greys, with out of phase in white.

## Related

- [Sync model](sync-model.md): `SyncModel`: share one clock between instruments.
- [Phase plot](phase-plot.md): `EvaPhasePlot`: current offsets on one scale.
- [Scope](scope.md): `EvaScope`: traces against a reference wave.
- [Offset strips](offset-strips.md): `EvaOffsetStrips`: offset history per channel.
