# File input

A native file input drawn as an Eva field. Package: `eva-daisyui`.

## When to use it

Use it to let the user choose files.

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

### Choose a file



```gts
<template>
  <input type="file" class="file-input w-full" aria-label="Mission file" />
</template>
```

## API

### Classes

- `file-input`: Required.

## Accessibility and keyboard

- A native control: Tab reaches it, Enter or Space opens the chooser. Name it with `aria-label` or a `<label>`.

## Themes

- Original: framed field with a caps button.
- Modern: underline field, grey button.
- Mono: as Modern in greys.

## Related

- Input: Text fields.
