# Divider

daisyUI's `divider`: a soft rule, with or without a word. Package: `eva-daisyui`.

## When to use it

Use a divider to separate blocks of content.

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

### With and without text



```gts
<template>
  <div class="divider">OR</div>
  <div class="divider"></div>
</template>
```

## API

### Classes

- `divider`: The rule.

### CSS variables

- `--divider-color`: The theme sets it to `--eu-border-soft`.

## Accessibility and keyboard

- Decorative. Use headings, not dividers, for structure a screen reader should hear.

## Themes

- Original: a soft accent rule.
- Modern: a hairline with a muted word.
- Mono: as Modern in greys.

## Related

- [Card](card.md): To group instead of separate.
