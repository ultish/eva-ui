# Switch

Eva's Switch: daisyUI's `toggle` on a checkbox. Package: `eva-daisyui`.

## When to use it

Use a switch for a setting that applies at once. Eva's "Toggle" is something else: a pressed button.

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

### On and off



```gts
<template>
  <label class="flex items-center gap-3">
    <input type="checkbox" class="toggle" checked />
    Cooling
  </label>
  <label class="flex items-center gap-3">
    <input type="checkbox" class="toggle" />
    Recorder
  </label>
</template>
```

## API

### Classes

- `toggle`: Required.

### Data and ARIA attributes

- `checked`: On.

## Accessibility and keyboard

- A native checkbox, announced as one. Space toggles it. To have it announced as a switch add `role="switch"`; that alone is enough. The browser exposes the checked state, so do not set `aria-checked` on the input.
- With reduced motion the thumb jumps.

## Themes

- Original: square frame; on is a mint frame, fill and thumb.
- Modern: on is a solid accent slab.
- Mono: as Modern in greys.

## Related

- [Checkbox](checkbox.md): Applied on submit.
- Toggle group: Pressed buttons.
