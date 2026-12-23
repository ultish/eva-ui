# Kbd

daisyUI's `kbd`: a key cap. Package: `eva-daisyui`.

## When to use it

Use `<kbd>` to name a key or shortcut in text.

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

### A shortcut



```gts
<template>
  <p>Press
    <kbd class="kbd">Ctrl</kbd>
    +
    <kbd class="kbd">K</kbd>
    to search the archive.</p>
</template>
```

## API

### Classes

- `kbd`: The key cap.

## Accessibility and keyboard

- Use the `<kbd>` element; the styling does not add meaning.

## Themes

- Original: a 1.5px box in the mono face.
- Modern: a hairline box.
- Mono: as Modern in greys.

## Related

- Input: Where the typing goes.
