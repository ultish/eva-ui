# Join

daisyUI's `join`: buttons pushed together into one strip. Package: `eva-daisyui`.

## When to use it

Use `join` to group related buttons, such as a date range.

If exactly one must be selected and you want keyboard behaviour, use `EvaSegmented`.

## Install and setup

CSS only, from the `eva-daisyui` package. Needs Tailwind CSS v4 and daisyUI v5. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

## Examples

### A range picker

You keep the state and set `aria-pressed`.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';

const RANGES = ['Day', 'Week', 'Month'];
const isSame = (a: string, b: string) => (a === b ? 'true' : 'false');

export default class Range extends Component {
  @tracked range = 'Day';

  pick = (range: string) => (this.range = range);

  <template>
    <div class="join" role="group" aria-label="Range">
      {{#each RANGES as |range|}}
        <button
          type="button"
          class="btn join-item"
          aria-pressed={{isSame range this.range}}
          {{on "click" (fn this.pick range)}}
        >{{range}}</button>
      {{/each}}
    </div>
  </template>
}
```

## API

### Classes

- `join`: The wrapper.
- `join-item`: Each child.
- `btn`: The buttons.

### Data and ARIA attributes

- `aria-pressed`: `"true"` on the selected button.

## Accessibility and keyboard

- Give the wrapper `role="group"` and an `aria-label`.
- Each button is its own Tab stop.

## Themes

- Original: the selected button is solid mint.
- Modern: the selected button takes accent type and a faint tint.
- Mono: as Modern in greys.

## Related

- Segmented control: Single choice with arrow keys.
- [Button](button.md): The buttons inside.
