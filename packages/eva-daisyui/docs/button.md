# Button

Eva's buttons as CSS classes on a native `<button>`. Package: `eva-daisyui`.

## When to use it

Use a button to start an action: submit, deploy, close. It is plain HTML with daisyUI's `btn` class, so there is nothing to import in a template.

To move to another page use a link. For an on/off setting that stays on, put `aria-pressed` on the button; for one choice out of several use a `join` group.

## Install and setup

CSS only, from the `eva-daisyui` package. Needs Tailwind CSS v4 and daisyUI v5. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";
```

Set the theme on `<html>` or any container:

```
<html data-theme="eva-original">
```

## Examples

### Variants

The default (Eva's secondary) is `btn` alone.

```gts
<template>
  <div class="flex flex-wrap gap-3">
    <button type="button" class="btn">Default</button>
    <button type="button" class="btn btn-primary">Primary</button>
    <button type="button" class="btn btn-nominal">Nominal</button>
    <button type="button" class="btn btn-emergency">Emergency</button>
    <button type="button" class="btn btn-monolith">Monolith</button>
    <button type="button" class="btn btn-ghost">Ghost</button>
  </div>
</template>
```

### Disabled and toggle

A toggle is a button with `aria-pressed`; you keep the state.

```gts
import { on } from '@ember/modifier';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';

export default class ButtonStates extends Component {
  @tracked armed = false;

  toggle = () => (this.armed = !this.armed);

  <template>
    <div class="flex flex-wrap items-center gap-3">
      <button type="button" class="btn btn-primary" disabled>Disabled</button>
      <button
        type="button"
        class="btn"
        aria-pressed={{if this.armed "true" "false"}}
        {{on "click" this.toggle}}
      >A.T. field</button>
    </div>
  </template>
}
```

## API

### Classes

- `btn`: Required. Alone it is Eva's secondary (default) button.
- `btn-secondary`: The same as the default.
- `btn-primary`: The main action.
- `btn-nominal / btn-success`: A safe or nominal action.
- `btn-info`: An informational action.
- `btn-emergency / btn-error`: A destructive or emergency action.
- `btn-monolith / btn-neutral`: The black monolith button, in the serif or wide face.
- `btn-ghost`: daisyUI's borderless button.
- `btn-square / btn-circle`: A square or round button for a single glyph. Give it an `aria-label`.
- `btn-active`: Draws the toggled-on look without `aria-pressed`.
- `btn-disabled`: Draws the disabled look on an element that cannot take `disabled`.

### Required markup

- `<button type="button" class="btn">Label</button>`. Use `type="submit"` only to submit a form.

### Data and ARIA attributes

- `disabled`: Dims the button, keeps its colours, and stops clicks and focus.
- `aria-pressed`: Makes a toggle button (outside a `join`): smaller, softly framed, filled when `"true"`.

### CSS variables

- `--btn-p`: Inline padding. Set it on the `btn` element itself: the class declares it, so a value set on a parent is ignored.
- `--eu-accent, --eu-mint, --eu-blue, --eu-alert`: Theme tokens the variants read. They are set per theme; use the class, not a colour of your own.

## Accessibility and keyboard

- A native button: Tab reaches it, Enter and Space press it.
- Its text is its name. A button with only a glyph needs `aria-label`.
- A toggle button announces its state from `aria-pressed`; keep the label the same in both states.
- A `disabled` button is skipped by Tab. Hover and press effects are not the only sign of anything; with reduced motion the transition is off.

## Themes

- Original: 2px frame, caps label; primary and emergency are solid with a glow.
- Modern: flat 40px buttons with no glow; secondary is a grey slab, nominal and monolith are hairline outlines, emergency is a red tint with red text.
- Mono: as Modern in greys; the alarm colour is white, so say what is dangerous in the label.

## Related

- Join: `join` with `btn join-item` for a segmented control.
- Toggle group: `EvaToggleGroup` from eva-ember manages a set of toggle buttons.
- Toast: Confirm what an action did.
