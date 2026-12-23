# Checkbox

A square box with a small square mark, usually in an Eva row. Package: `eva-daisyui`.

## When to use it

Use a checkbox for an option that takes effect when the form is sent. For an immediate setting use the switch.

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

### Rows with kanji captions

The whole row is the label.

```gts
<template>
  <label class="eva-row">
    <input type="checkbox" class="checkbox" checked />
    <span class="eva-row-label">LCL Pressurization</span>
    <span class="eva-jp">LCL注水</span>
  </label>
  <label class="eva-row">
    <input type="checkbox" class="checkbox" />
    <span class="eva-row-label">Umbilical Cable Lock</span>
    <span class="eva-jp">外部電源</span>
  </label>
</template>
```

## API

### Classes

- `checkbox`: Required.
- `eva-row`: The strip that holds control and label.
- `eva-row-label`: The label text.
- `eva-jp`: The kanji caption.

### Data and ARIA attributes

- `checked`: On.
- `aria-checked`: `"mixed"` draws the indeterminate dash.

## Accessibility and keyboard

- A native checkbox: Space toggles it. The row's text is its name, including the caption.

## Themes

- Original: accent frame, mint square when checked.
- Modern: hairline box, accent square.
- Mono: as Modern in greys.

## Related

- [Radio](radio.md): One of several.
- [Switch](switch.md): Immediate on/off.
