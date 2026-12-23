# Level bars

Columns of cells that turn red below a safety line. Package: `eva-ember`.

## When to use it

Use it to compare a handful of levels of the same kind: disks, tanks, batteries.

For one value use `EvaMeter`.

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
import { EvaLevelBars } from 'eva-ember';
```

## Examples

### Live columns

Pass a new `@columns` array to update. Give the element a height.

```gts
import type Owner from '@ember/owner';
import { registerDestructor } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaLevelBars, type LevelBarsColumn } from 'eva-ember';

export default class extends Component {
  @tracked step = 0;

  constructor(owner: Owner, args: object) {
    super(owner, args);
    const timer = window.setInterval(this.tick, 1000);
    registerDestructor(this, () => window.clearInterval(timer));
  }

  tick = () => this.step++;

  get columns(): LevelBarsColumn[] {
    return [86, 34, 62].map((base, i) => ({
      key: `d${i}`,
      label: `DISK ${i + 1}`,
      value: (base + this.step * (7 + i)) % 101,
    }));
  }

  <template>
    <EvaLevelBars
      class="h-56"
      @label="Disk load"
      @columns={{this.columns}}
      @threshold={{40}}
      @thresholdLabel="MIN 40%"
    />
  </template>
}
```

## API

### `<EvaLevelBars>` arguments

- `@columns` (`LevelBarsColumn[]`, required): One entry per column.
- `@segments` (`number`, optional, default `8`): Cells per column.
- `@max` (`number`, optional, default `100`): Top of every column that sets no `max` of its own.
- `@threshold` (`number`, optional): A level in max units: columns below it turn red, and a line marks it.
- `@thresholdLine` (`boolean`, optional, default `true`): false keeps the red columns but hides the line.
- `@thresholdLabel` (`string`, optional): Text at the right of the heading, e.g. "MIN 55%".
- `@label` (`string`, optional): Heading over the columns, and the accessible name of the group.
- `@labels` (`boolean`, optional, default `true`): Show the column labels row.
- `@box` (`boolean`, optional, default `false`): Draw a frame around the gauge.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The root, `role="group"`.

### Exported types

#### `LevelBarsColumn`

One column of `EvaLevelBars`.

- `key` (`string`, required): Unique key, and the name when there is no label.
- `label` (`string`, optional): Text under the column, and its accessible name.
- `value` (`number`, required): The level, in the units of `max`.
- `max` (`number`, optional): Top of this column's scale; defaults to `@max`.
- `tone` (`GaugeTone`, optional): Fixed colour: `mint`, `amber`, `red` or `grey`. Omit it for `mint` that turns `red` below the threshold.

## Accessibility and keyboard

- The root is a group named by `@label`. Each column is a `meter` with its value as a percentage, plus "below threshold" when it is.
- Name each column with `label`; without it the `key` is read.
- Colour alone marks a low column on screen: keep `@thresholdLabel` visible.
- It does not animate, so there is nothing to change under reduced motion.

## Themes

- Original: lit cells with glow.
- Modern: thin hatched cells.
- Mono: greys, with low columns in white.

## Related

- [Meter](meter.md): `EvaMeter`: one value in a range.
- [Stat tile](stat-tile.md): `EvaStatTile`: one labelled readout.
