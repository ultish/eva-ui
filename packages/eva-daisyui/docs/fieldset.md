# Fieldset

daisyUI's `fieldset` with Eva legend, labels and hint. Package: `eva-daisyui`.

## When to use it

Use a fieldset for fields that belong together.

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

### Registration



```gts
<template>
  <fieldset class="fieldset bg-base-200 border border-base-300 p-4">
    <legend class="fieldset-legend">Pilot registration</legend>
    <label class="label" for="doc-pilot">Name</label>
    <input id="doc-pilot" class="input w-full" />
    <p class="label">Third Child and later.</p>
  </fieldset>
</template>
```

## API

### Classes

- `fieldset`: The group.
- `fieldset-legend`: Its caption.
- `label`: A field label; on a `<p>`, a hint.

## Accessibility and keyboard

- The legend names the group.
- Join each `label` to its field with `for`. A `p.label` hint is not tied to a field unless you use `aria-describedby`.

## Themes

- Original: caps accent legend and labels, muted mono hint.
- Modern: underline fields inside.
- Mono: as Modern in greys.

## Related

- Input: `EvaField` for one field.
