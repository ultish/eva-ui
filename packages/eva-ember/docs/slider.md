# Slider and range-fill

A range input with a thin track fill, drawn with the `range-fill` modifier. Package: `eva-ember`.

## When to use it

Use a slider to pick a number where the position matters more than the digits.

The fill needs `{{rangeFill}}`: without it the track shows no fill in WebKit and Chromium. When code changes the value, pass it as in `{{rangeFill this.value}}`, with the same property bound to `value={{this.value}}`, and the fill follows.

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
import { rangeFill } from 'eva-ember';
```

## Examples

### With the modifier



```gts
import { rangeFill } from 'eva-ember';

<template>
  <input
    type="range"
    class="range w-full"
    min="0"
    max="100"
    value="40"
    aria-label="Sync threshold"
    {{rangeFill}}
  />
</template>
```

## API

### Classes

- `range`: Required.

### CSS variables

- `--eva-pct`: The fill, 0% to 100%. `rangeFill` sets it.

### Helpers

- `{{rangeFill ...}} on an HTMLInputElement`: Keeps `--eva-pct` in sync with a range input, so that the Eva track fill draws. It reads `min`, `max` and `value` from the input when it is installed and on every `input` event. To follow a value that code changes, pass the value bound to the input, as in `{{rangeFill this.value}}`: the optional argument (`number` or `string`) reruns the modifier when it changes. The fill is still computed from the input, so changing only `min` or `max` does not move it.

## Accessibility and keyboard

- A native range: arrows, Page Up/Down, Home and End.
- Name it with `aria-label` or a `<label>`.

## Themes

- Original: 5px track, tall thumb with an accent border.
- Modern: a hairline track with a thicker run and a solid tab.
- Mono: as Modern in greys.

## Related

- [Input](input.md): Typing an exact number.
- Progress: Read-only.
