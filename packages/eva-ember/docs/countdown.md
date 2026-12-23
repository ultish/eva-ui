# Countdown and its digits

The Active Time Remaining clock and its seven-segment numerals. Package: `eva-ember`.

## When to use it

`EvaCountdown` is a self-running widget: it reads its arguments once, and the user switches tempo and power. It reports nothing back and takes no live data.

To show a time your code keeps, use `EvaCountdownDigits` and pass it new strings.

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
import { EvaCountdown, EvaCountdownDigits } from 'eva-ember';
```

## Examples

### The chassis

Tempos are `stop`, `slow` (0.45), `normal` (1), `racing` (1.4) and `danger` (2.8) seconds per second. External power recharges up to 340 s. At zero the clock restarts from 299.99 s.

```gts
import { EvaCountdown } from 'eva-ember';

<template>
  <EvaCountdown @seconds={{300}} @tempo="stop" @power="internal" />
</template>
```

### Feeding the digits

Pass minutes, seconds and hundredths as strings.

```gts
import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaCountdownDigits } from 'eva-ember';

const two = (n: number) => String(n).padStart(2, '0');

export default class extends Component {
  @tracked centis = 9 * 6000;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 100);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  tick = () => (this.centis = this.centis > 10 ? this.centis - 10 : 9 * 6000);

  get time() {
    const c = this.centis;
    return {
      mins: String(Math.floor(c / 6000)),
      secs: two(Math.floor(c / 100) % 60),
      centis: two(c % 100),
    };
  }

  <template>
    <EvaCountdownDigits
      class="w-full max-w-sm"
      @mins={{this.time.mins}}
      @secs={{this.time.secs}}
      @centis={{this.time.centis}}
    />
  </template>
}
```

## API

### `<EvaCountdown>` arguments

- `@seconds` (`number`, optional, default `294.08`): Where the clock starts, in seconds. Read once.
- `@tempo` (`CountdownTempo`, optional, default `'racing'`): Which drain lamp starts selected. Read once.
- `@power` (`CountdownPower`, optional, default `'internal'`): Which supply starts on: internal drains, external recharges. Read once.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The chassis around the digits, lamps and switches.

### `<EvaCountdownDigits>` arguments

- `@mins` (`string`, required): Minutes, one character: a digit, "-" or " ".
- `@secs` (`string`, required): Seconds, two characters.
- `@centis` (`string`, required): Hundredths, two characters.

Blocks: none.

`...attributes` goes to an `SVGSVGElement`: The SVG, an image named "M:SS.cc".

### Exported types

#### `CountdownPower`

Internal power drains the clock; external recharges it.

```ts
type CountdownPower = 'internal' | 'external';
```

#### `CountdownTempo`

A drain lamp: how many seconds pass per second (0, 0.45, 1, 1.4 and 2.8).

```ts
type CountdownTempo = 'stop' | 'slow' | 'normal' | 'racing' | 'danger';
```

## Accessibility and keyboard

- The digits are an image named "M:SS.cc". It is not a live region, so a screen reader reads it when visited, not on every tick.
- The tempo lamps are a radio group: Arrow keys move and select, wrapping. The power boxes are toggle buttons.
- Nothing flashes. The digits are redrawn up to 20 times a second while it counts.
- With reduced motion the press scale of the lamps and boxes is off; the clock keeps counting, because the count is the content.

## Themes

- Original: segmented digits in the warning colour, green on external power.
- Modern and Mono: the same layout in their palettes.

## Related

- [Meter](meter.md): `EvaMeter`: one value in a range.
- [Stat tile](stat-tile.md): `EvaStatTile`: one labelled readout.
