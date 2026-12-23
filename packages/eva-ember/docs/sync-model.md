# Sync model

The simulation behind the sync instruments, and how to share one between them. Package: `eva-ember`.

## When to use it

Every sync part runs a `SyncModel`. Make one yourself when several parts, or your own text, must show the same moment.

Create it once, as a class field, and pass it as `@model`. A part given `@model` ignores `@channels` and the model options.

Change it with `model.update(options)`. The options replace the previous ones, so pass every one you still want. `threshold`, `range`, `frequency`, `history` and the channels are fixed when the model is made.

`model.reading` is tracked: templates and getters that read it rerender a few times a second and on every state change. `model.subscribe` gives every frame, for drawing your own.

The clock runs only while a plot, scope, strips or sync block using the model is on screen. Text that reads `model.reading` alone will not advance.

Feeding data: call `update({ offsets })` for each measurement. Offsets are degrees from the reference; to convert a delay, offset = ms × Hz × 0.36.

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
import { SyncModel, syncPreset } from 'eva-ember';
```

## Examples

### One model, several instruments

A tile, a plate, a phase plot, a scope and the history all read one model; the switch calls `update`.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import {
  EvaOffsetStrips,
  EvaPhasePlot,
  EvaScope,
  EvaSegmented,
  EvaStatTile,
  EvaStatusPlate,
  SyncModel,
  type SyncChannel,
  type SyncScenario,
} from 'eva-ember';

const channels: SyncChannel[] = [
  { id: 'a', label: 'LINK 01', target: 8 },
  { id: 'b', label: 'LINK 02', target: -21 },
  { id: 'c', label: 'LINK 03', target: 47 },
];
const scenarios = ['locked', 'drifting', 'lost'].map((value) => ({
  value,
  label: value.toUpperCase(),
}));

export default class extends Component {
  @tracked scenario: SyncScenario = 'drifting';
  model = new SyncModel(channels, { scenario: 'drifting' });

  pick = (value: string) => {
    this.scenario = value as SyncScenario;
    this.model.update({ scenario: this.scenario });
  };

  get ratio() {
    return this.model.reading.ratio.toFixed(1);
  }

  get tone() {
    return this.model.reading.state === 'out' ? 'alert' : 'ok';
  }

  <template>
    <div class="flex flex-col gap-3">
      <EvaSegmented
        @label="Scenario"
        @options={{scenarios}}
        @value={{this.scenario}}
        @onChange={{this.pick}}
      />
      <div class="flex items-center justify-between gap-3">
        <EvaStatTile @label="SYNC RATIO" @value={{this.ratio}} @unit="%" />
        <EvaStatusPlate @tone={{this.tone}} />
      </div>
      <EvaPhasePlot @model={{this.model}} />
      <EvaScope @model={{this.model}} />
      <EvaOffsetStrips @model={{this.model}} />
    </div>
  </template>
}
```

### Feeding live data

`update` with new offsets on a timer.

```gts
import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { EvaPhasePlot, SyncModel, type SyncChannel } from 'eva-ember';

const channels: SyncChannel[] = [
  { id: 'a', label: 'LINK 01', target: 8 },
  { id: 'b', label: 'LINK 02', target: -21 },
  { id: 'c', label: 'LINK 03', target: 47 },
];

export default class extends Component {
  model = new SyncModel(channels, { offsets: { a: 0, b: 0, c: 0 } });
  step = 0;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 200);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  // update() takes the whole set of options, not a patch
  tick = () => {
    const s = ++this.step / 10;
    this.model.update({
      offsets: { a: 8 * Math.sin(s), b: -20, c: 45 * Math.sin(s / 3) },
    });
  };

  get worst() {
    return this.model.reading.worst.label;
  }

  <template>
    <p>Furthest out: {{this.worst}}</p>
    <EvaPhasePlot @model={{this.model}} />
  </template>
}
```

## API

### Class `SyncModel`

Eases channel offsets between scenarios, or follows offsets you give it. Pass one to several instruments as `@model` and they run on one clock.

```ts
new SyncModel(channels: SyncChannel[], options?: SyncModelOptions, now?: () => number)
```

- `reading` (`SyncReading`): live readings, refreshed a few times a second and on every state change
- `channels` (`ResolvedSyncChannel[]`): The channels with every default filled in.
- `threshold` (`number`): The limit, degrees.
- `range` (`number`): The offset scale, plus and minus, degrees.
- `frequency` (`number`): Reference frequency, Hz.
- `history` (`number`): seconds of history
- `update` (`(options: SyncModelOptions) => void`): New options: a scenario change starts a transition from where the channels are now.
- `frame` (`(force = false) => void`): Advances to the clock's time, draws one frame and refreshes the readings.
- `subscribe` (`(fn: (frame: SyncFrame) => void) => (() => void)`): every frame; called at once with the latest frame if there is one
- `observe` (`(el: Element) => (() => void)`): run the clock only while at least one observed element is on screen

### Exported types

#### `ResolvedSyncChannel`

A channel with every default filled in, as `model.channels` holds it.

```ts
type ResolvedSyncChannel = Required<SyncChannel>;
```

#### `SyncAlert`

A preset level for `syncPreset`.

```ts
type SyncAlert = 'standby' | 'contact' | 'critical' | 'berserk';
```

#### `SyncChannel`

One line measured against the reference.

- `id` (`string`, required): Unique key; `offsets` and `reading` use it.
- `label` (`string`, required): shown at the left of its row, e.g. "LINK 03"
- `frequency` (`number`, optional, default `the reference frequency`): Hz. Only changes the trace shape and the ms conversion.
- `amplitude` (`number`, optional, default `1`): 0 to 1 of the scope's half height.
- `phase` (`number`, optional, default `0`): Fixed offset from the reference in every scenario.
- `noise` (`number`, optional, default `1.2`): Jitter on the offset, degrees.
- `target` (`number`, optional, default `0`): Offset the channel eases to when drifting or lost.
- `drift` (`number`, optional, default `0`): Slip once lost, degrees per second.

#### `SyncFrame`

one frame of the clock, handed to subscribers

- `t` (`number`, required): seconds
- `offsets` (`number[]`, required): offsets by channel index, degrees in -180..180
- `states` (`SyncState[]`, required): State by channel index.
- `loss` (`number`, required): 0..1: how far into the "lost" scenario the channels are (tangles the scope)
- `controlled` (`boolean`, required): true when the offsets are controlled (no noise)
- `history` (`Float32Array[]`, required): per channel, oldest to newest, one sample every SYNC_STEP seconds

#### `SyncModelOptions`

How a model behaves. Angles are in degrees.

- `scenario` (`SyncScenario`, optional, default `'locked'`): Where the channels are heading: `locked`, `drifting` or `lost`. A change starts a transition.
- `duration` (`number`, optional, default `6000`): How long a scenario change takes, ms.
- `offsets` (`Record<string, number>`, optional): Exact offsets by channel id, degrees. Overrides scenario and noise.
- `threshold` (`number`, optional, default `30`): Past it a channel is out; past half of it, drifting. Fixed when the model is made.
- `range` (`number`, optional, default `90`): The offset scales run from -range to +range. Fixed when the model is made.
- `frequency` (`number`, optional, default `1`): Reference frequency, Hz. Fixed when the model is made.
- `history` (`number`, optional, default `12`): Seconds of offset history kept. Fixed when the model is made.
- `paused` (`boolean`, optional, default `false`): Freeze on the current frame.
- `spread` (`number`, optional, default `1`): Scales how far the channels fan apart.
- `onStateChange` (`(reading: SyncReading) => void`, optional): Called when any channel state, or the worst one, changes.

#### `SyncReading`

The numbers behind the readouts and state colours.

- `ratio` (`number`, required): 0 to 100: the mean of max(0, cos offset) over the channels.
- `worst` (`{ id: string; label: string; offset: number; ms: number }`, required): The channel furthest from the reference: id, label, offset in degrees and in ms.
- `drift` (`number`, required): The fastest offset change over the last second, degrees per second.
- `fastest` (`{ id: string; label: string }`, required): The channel that change belongs to.
- `out` (`string[]`, required): Ids of the channels past the limit.
- `state` (`SyncState`, required): The worst channel state.
- `states` (`Record<string, SyncState>`, required): State by channel id.
- `offsets` (`Record<string, number>`, required): Offset by channel id, degrees in -180 to 180.

#### `SyncScenario`

Where the channels head: in phase, apart, or slipping away.

```ts
type SyncScenario = 'locked' | 'drifting' | 'lost';
```

#### `SyncSourceArgs`

What a part takes: a shared model, or channels and model options to run its own.

- `model` (`SyncModel`, optional): A shared model. With it, the channels and the model options are ignored.
- `channels` (`SyncChannel[]`, optional): The channels of the part's own model, when no `model` is given.
- `scenario` (`SyncScenario`, optional, default `'locked'`): Where the channels are heading: `locked`, `drifting` or `lost`. A change starts a transition.
- `duration` (`number`, optional, default `6000`): How long a scenario change takes, ms.
- `offsets` (`Record<string, number>`, optional): Exact offsets by channel id, degrees. Overrides scenario and noise.
- `threshold` (`number`, optional, default `30`): Past it a channel is out; past half of it, drifting. Fixed when the model is made.
- `range` (`number`, optional, default `90`): The offset scales run from -range to +range. Fixed when the model is made.
- `frequency` (`number`, optional, default `1`): Reference frequency, Hz. Fixed when the model is made.
- `history` (`number`, optional, default `12`): Seconds of offset history kept. Fixed when the model is made.
- `paused` (`boolean`, optional, default `false`): Freeze on the current frame.
- `spread` (`number`, optional, default `1`): Scales how far the channels fan apart.
- `onStateChange` (`(reading: SyncReading) => void`, optional): Called when any channel state, or the worst one, changes.

#### `SyncState`

A channel: within half the limit, past half of it, or past it.

```ts
type SyncState = 'lock' | 'drift' | 'out';
```

### Helpers

- `syncPreset(alert: SyncAlert): { channels: SyncChannel[]; scenario: SyncScenario; threshold: number; duration: number; }`: Channels, scenario and limit for an alert level, from all locked to all lost.

- `const SYNC_STEP = 0.05`: The history sample period, in seconds.

## Accessibility and keyboard

- The model draws nothing itself; each part states its own names and live regions.
- With reduced motion or `paused` the clock does not loop: a frame is drawn only when something changes.
- With reduced motion a scenario change jumps to its end. `paused` does not: the change draws one frame, near the old offsets. The transition is timed from the change and shows when unpaused.

## Themes

- The model holds no colours; the parts take them from the theme.

## Related

- [Sync block](sync-block.md): `EvaSyncBlock`: the whole dashboard.
- [Phase plot](phase-plot.md): `EvaPhasePlot`: current offsets on one scale.
- [Scope](scope.md): `EvaScope`: traces against a reference wave.
- [Offset strips](offset-strips.md): `EvaOffsetStrips`: offset history per channel.
- [Stat tile](stat-tile.md): `EvaStatTile`: one labelled readout.
- [Status plate](status-plate.md): `EvaStatusPlate`: a state in words.
