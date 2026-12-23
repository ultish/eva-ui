# Select

A native `<select>` in Eva's trigger and list. Package: `eva-daisyui`.

## When to use it

Use a native select for one value from a list. For search or multiple values use the choices-ember select list.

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

### Sector



```gts
<template>
  <fieldset class="fieldset max-w-xs">
    <legend class="fieldset-legend">Sector</legend>
    <select class="select w-full" aria-label="Sector">
      <option>Geofront</option>
      <option>Tokyo-3</option>
    </select>
  </fieldset>
</template>
```

## API

### Classes

- `select`: Required.
- `fieldset / fieldset-legend`: The group and its caption.

## Accessibility and keyboard

- Native keyboard behaviour: arrows, type-ahead, Enter, Escape.
- A legend does not name the select: add `aria-label` or a `<label>`.

## Themes

- Original: accent frame, caps; browsers with customizable select draw Eva's list, others their own.
- Modern: underline trigger, tinted highlight.
- Mono: as Modern in greys.

## Related

- [Select list (choices-ember)](choices.md): Search and multi-select.
