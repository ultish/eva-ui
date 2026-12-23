# Connectors

The nerve-connector wall: fixed bars that are seated or severed. Package: `eva-ember`.

## When to use it

Use it to show which of a fixed set of links are up. The wall’s layout and ids are fixed: `CONNECTORS_ORDER` lists them.

Data is the array of seated ids. Pass it as `@value` and handle `@onValueChange`, or leave both out and it keeps its own state. To feed live data, assign a new array.

`connectorsPreset(level)` returns the ids for `standby`, `contact`, `critical` and `berserk`. `ConnectorsAutoplay` severs and reseats a set in a loop.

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
import { EvaConnectors, ConnectorsAutoplay, connectorsPreset } from 'eva-ember';
```

## Examples

### Presets and sweep

Change `@sweepKey` to replay the sweep.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import {
  EvaConnectors,
  connectorsPreset,
  type ConnectorsLevel,
} from 'eva-ember';

const levels: ConnectorsLevel[] = ['standby', 'contact', 'critical', 'berserk'];

export default class extends Component {
  @tracked seated = connectorsPreset('critical');
  @tracked sweep = 0;

  set = (level: ConnectorsLevel) => (this.seated = connectorsPreset(level));
  change = (ids: string[]) => (this.seated = ids);
  replay = () => this.sweep++;

  <template>
    <div class="flex flex-wrap gap-2">
      {{#each levels as |level|}}
        <button
          type="button"
          class="btn btn-sm"
          {{on "click" (fn this.set level)}}
        >{{level}}</button>
      {{/each}}
      <button type="button" class="btn btn-sm" {{on "click" this.replay}}>
        replay sweep
      </button>
    </div>
    <EvaConnectors
      @value={{this.seated}}
      @onValueChange={{this.change}}
      @sweepKey={{this.sweep}}
    />
  </template>
}
```

### Autoplay

Pass `autoplay.seated` as `@value`. It starts stopped here.

```gts
import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { tracked } from '@glimmer/tracking';
import { ConnectorsAutoplay, EvaConnectors, connectorsPreset } from 'eva-ember';

export default class extends Component {
  // `this` owns the timer and stops it when the component is destroyed
  autoplay = new ConnectorsAutoplay(this, connectorsPreset('contact'));
  @tracked running = false;

  constructor(owner: ConstructorParameters<typeof Component>[0], args: object) {
    super(owner, args);
    this.autoplay.running = false;
  }

  toggle = () => {
    this.running = !this.running;
    this.autoplay.running = this.running;
  };

  <template>
    <button
      type="button"
      class="btn btn-sm"
      aria-pressed={{if this.running "true" "false"}}
      {{on "click" this.toggle}}
    >Autoplay</button>
    <EvaConnectors
      @variant="coupling"
      @value={{this.autoplay.seated}}
      @interactive={{false}}
      @labels="codes"
    />
  </template>
}
```

## API

### `<EvaConnectors>` arguments

- `@value` (`readonly string[]`, optional): Ids of the seated connectors. Uncontrolled when omitted.
- `@defaultValue` (`readonly string[]`, optional, default `connectorsPreset('critical')`): Seated ids when uncontrolled; the critical level when omitted.
- `@onValueChange` (`(ids: string[]) => void`, optional): Called with the new seated ids after a click.
- `@sweepKey` (`string | number`, optional, default `0`): Change it to replay the sweep.
- `@sweepOnMount` (`boolean`, optional, default `false`): Also play the sweep once on mount.
- `@interactive` (`boolean`, optional, default `true`): Let a click seat or sever a single connector.
- `@variant` (`ConnectorsVariant`, optional, default `'slab'`): `coupling` splits each bar into a plug and a socket.
- `@traces` (`boolean`, optional, default `true`): The amber wiring behind the wall.
- `@borderLine` (`boolean`, optional, default `true`): The BORDER-LINE plate across column c.
- `@absoluteLines` (`boolean`, optional, default `true`): The red ABSOLUTE-LINE leads and feeder, with their captions.
- `@labels` (`ConnectorsLabels`, optional, default `'all'`): Which text to print: everything, only the row numbers and codes, or none.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The scrolling wrapper, a focusable group named "Connector wall".

### Class `ConnectorsAutoplay`

Plays the wall by itself. Starting from `target` (the ids seated at rest), `seated` severs them one by one in wall order, rests, seats them again in the same order, rests, and loops. Pass it to `EvaConnectors` as `@value`. The loop waits while the tab is hidden and does not run under prefers-reduced-motion. Create it with the owner (a component) that should stop it; set `running = false` to hold the wall on `target`.

```ts
new ConnectorsAutoplay(owner: object, target: readonly string[], options?: ConnectorsAutoplayOptions)
```

- `target` (`readonly string[]`): The ids seated at rest, where each loop starts.
- `running` (`boolean`): False holds the wall on `target`.
- `seated` (`string[]`): The ids seated right now.

### Exported types

#### `ConnectorsLabels`

How much text the wall prints.

```ts
type ConnectorsLabels = 'all' | 'codes' | 'none';
```

#### `ConnectorsVariant`

One bar per connector, or a plug and a socket.

```ts
type ConnectorsVariant = 'slab' | 'coupling';
```

#### `ConnectorsAutoplayOptions`

Timing of the autoplay loop, in ms.

- `running` (`boolean`, optional, default `true`): False stops the loop and shows `target` as it is. Read by `connectorsAutoplayFrame` only: the `ConnectorsAutoplay` class ignores it here, so set `autoplay.running = false` on the instance.
- `stepMs` (`number`, optional, default `60`): time between two connectors (ms)
- `holdMs` (`number`, optional, default `2600`): how long the wall rests fully seated before it starts severing (ms)
- `severedHoldMs` (`number`, optional, default `900`): how long it rests fully severed before it starts seating (ms)

#### `ConnectorsLevel`

An alert level, from every connector seated to mostly severed.

```ts
type ConnectorsLevel = "standby" | "contact" | "critical" | "berserk";
```

### Helpers

- `const CONNECTORS_ORDER: readonly string[]`: Every connector id in wall order: column by column from the left, top to bottom inside a column.

- `const CONNECTORS_SWEEP_MS: number`: How long the whole sweep takes, ms.

- `const CONNECTORS_TOTAL: number`: How many connectors the wall has.

- `connectorsAutoplayFrame(target: readonly string[], tick: number, input?: ConnectorsAutoplayOptions): string[]`: The ids seated at `tick` of the autoplay loop. Starting from `target` (the ids seated at rest), the loop severs them one by one in wall order, rests, seats them again in the same order, rests, and starts over.

- `connectorsPreset(level: ConnectorsLevel): string[]`: Which connectors are seated at each alert level. The right-hand bank is the hostile one.

## Accessibility and keyboard

- The wrapper is a focusable group named "Connector wall"; arrow keys scroll it when it is wider than the screen, and a mouse can drag it.
- Each bar is a toggle button named by its code and "seated" or "severed". With `@interactive={{false}}` they are disabled.
- The wall printing is hidden from assistive technology, and changes are not announced.
- Flashing: the sweep plays once, about 2.7 seconds, column by column. A changed bar blinks once. Autoplay changes one bar every 60 ms (`stepMs`), a travelling change, not a blinking area.
- With reduced motion there is no sweep, blink or latch animation, and autoplay does not run.

## Themes

- Original: amber wiring with red absolute lines.
- Modern and Mono: the same single drawing in their palettes.

## Related

- [Level bars](level-bars.md): `EvaLevelBars`: several columns against a safety line.
- [Status plate](status-plate.md): `EvaStatusPlate`: a state in words.
