# Toggle group

Buttons that are each pressed or not, held by one Tab stop. Package: `eva-ember`.

## When to use it

Use `<EvaToggleGroup />` for several independent on/off settings that belong together.

For one choice out of several use `EvaSegmented`. For a single on/off setting use a switch or a button with `aria-pressed`.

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
import { EvaToggleGroup } from 'eva-ember';
```

## Examples

### Pressed values

You hold the list of pressed values.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaToggleGroup } from 'eva-ember';

const OPTIONS = [
  { value: 'field', label: 'A.T. field' },
  { value: 'dummy', label: 'Dummy plug' },
  { value: 'berserk', label: 'Berserk' },
];

export default class Overrides extends Component {
  @tracked pressed = ['field'];

  setPressed = (value: string[]) => (this.pressed = value);

  <template>
    <EvaToggleGroup
      @label="Overrides"
      @options={{OPTIONS}}
      @value={{this.pressed}}
      @onChange={{this.setPressed}}
    />
    <p class="label">Pressed: {{#each this.pressed as |p|}}{{p}} {{/each}}</p>
  </template>
}
```

## API

### Classes

- `eva-toggle-group`: The wrapping row. The component renders it.
- `btn`: Each button.

### Data and ARIA attributes

- `aria-pressed`: The component sets it from `@value`.

### `<EvaToggleGroup>` arguments

- `@label` (`string`, required): Names the group.
- `@options` (`ToggleOption[]`, required): The buttons, in order.
- `@value` (`string[]`, required): The pressed values.
- `@onChange` (`(value: string[]) => void`, required): Called with the new list of pressed values.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The group.

### Exported types

#### `ToggleOption`

One button of `<EvaToggleGroup />`.

- `value` (`string`, required): Unique among the options; what `@value` and `@onChange` carry.
- `label` (`string`, required): The button's text and accessible name.

## Accessibility and keyboard

- The group has `role="group"` named by `@label`; each button announces its pressed state.
- One Tab stop: arrows, Home and End move between buttons; Space or Enter presses.
- With reduced motion the press scale is dropped.

## Themes

- Original: outlined accent buttons; pressed is solid mint.
- Modern: hairline, upper-cased; pressed is an accent outline with a faint tint.
- Mono: as Modern in greys.

## Related

- [Segmented control](segmented-control.md): One choice of a few.
- Switch: A single setting.
- Button: `aria-pressed` on one button.
