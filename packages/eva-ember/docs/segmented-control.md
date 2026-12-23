# Segmented control

One choice out of a few, shown side by side. Package: `eva-ember`.

## When to use it

Use `<EvaSegmented />` when two to four choices should all be visible and one is always selected.

For many choices use a select. For independent settings use `EvaToggleGroup`.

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

Import in a template or module:

```
import { EvaSegmented } from 'eva-ember';
```

## Examples

### Tones

`tone` colours a segment while it is selected.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaSegmented } from 'eva-ember';

const OPTIONS = [
  { value: 'standby', label: 'STANDBY', tone: 'mint' as const },
  { value: 'contact', label: 'PATTERN BLUE' },
  { value: 'critical', label: 'CRITICAL', tone: 'alert' as const },
];

export default class Condition extends Component {
  @tracked condition = 'standby';

  setCondition = (value: string) => (this.condition = value);

  <template>
    <EvaSegmented
      @label="Alert condition"
      @options={{OPTIONS}}
      @value={{this.condition}}
      @onChange={{this.setCondition}}
    />
  </template>
}
```

## API

### Classes

- `eva-seg`: The frame. The component renders it.
- `eva-seg-item`: One segment.

### Data and ARIA attributes

- `aria-checked`: Marks the selected segment.
- `data-tone`: `mint` or `alert`, from the option's `tone`.

### `<EvaSegmented>` arguments

- `@label` (`string`, required): Names the radio group.
- `@options` (`SegmentOption[]`, required): The segments, in order.
- `@value` (`string`, required): The selected value. The component keeps no state of its own.
- `@onChange` (`(value: string) => void`, required): Called with the value of a clicked or arrowed-to segment.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The radio group.

### Exported types

#### `SegmentOption`

One segment of `<EvaSegmented />`.

- `value` (`string`, required): Unique among the options; what `@value` and `@onChange` carry.
- `label` (`string`, required): The segment's text and accessible name.
- `tone` (`'mint' | 'alert'`, optional): Colours the segment while selected: mint for nominal, alert for alarm.

## Accessibility and keyboard

- A `radiogroup` named by `@label`, with a `radio` per option.
- One Tab stop on the selected segment; arrow keys move and select, wrapping at the ends.
- With reduced motion the press scale is dropped.

## Themes

- Original: accent frame, selected is a solid slab (mint or alert by tone).
- Modern: a quiet track; selected is white type on a faint tint.
- Mono: as Modern in greys.

## Related

- [Toggle group](toggle-group.md): Several independent settings.
- Tabs: To switch what a panel shows.
- Radio: Choices listed one per row.
