# Stat tile

A key line, a large value with a unit and a caption. Package: `eva-ember`.

## When to use it

Use it for a number that has no range worth drawing.

Format the value yourself. For a value in a range use `EvaMeter`.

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
import { EvaStatTile } from 'eva-ember';
```

## Examples

### Live value

Change the tracked state the tile is given.

```gts
import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaStatTile } from 'eva-ember';

export default class extends Component {
  @tracked ratio = 41.3;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 1000);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  tick = () => (this.ratio = this.ratio > 90 ? 20 : this.ratio + 3.7);

  get value() {
    return this.ratio.toFixed(1);
  }

  get tone() {
    return this.ratio < 40 ? 'alert' : 'default';
  }

  <template>
    <EvaStatTile
      @label="SYNC RATIO"
      @labelJp="同期率"
      @value={{this.value}}
      @unit="%"
      @caption="LAST SECOND"
      @tone={{this.tone}}
    />
  </template>
}
```

## API

### `<EvaStatTile>` arguments

- `@label` (`string`, optional): Key line, e.g. "SYNC RATIO".
- `@labelJp` (`string`, optional): Secondary key text, smaller and muted.
- `@value` (`string | number`, optional): The value, already formatted.
- `@unit` (`string`, optional): Small text after the value, e.g. "%".
- `@caption` (`string`, optional): Small line under the value; "" keeps its height.
- `@tone` (`StatTone`, optional, default `'default'`): Colours the value.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The tile.

### Exported types

#### `StatTone`

The colour of the value.

```ts
type StatTone = 'default' | 'ok' | 'warn' | 'alert';
```

## Accessibility and keyboard

- Plain text, read in order: label, value, unit, caption.
- It is not a live region. Put changes that must be announced in an `EvaStatusPlate`.
- It does not animate, so there is nothing to change under reduced motion.

## Themes

- Original: large telop numerals with glow.
- Modern: a smaller number under a small grey label.
- Mono: greys, with alert in white.

## Related

- [Status plate](status-plate.md): `EvaStatusPlate`: a state in words.
- [Meter](meter.md): `EvaMeter`: one value in a range.
- [Sync block](sync-block.md): `EvaSyncBlock`: the whole dashboard.
