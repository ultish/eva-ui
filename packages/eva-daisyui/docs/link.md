# Link

daisyUI's `link` in the accent. Package: `eva-daisyui`.

## When to use it

Use a link to go to another place. For an action use a button.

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

### In a sentence



```gts
<template>
  <p>MAGI requires confirmation.
    <a class="link" href="#link">Read the protocol</a></p>
</template>
```

## API

### Classes

- `link`: The accent underline.

## Accessibility and keyboard

- A native anchor: Tab reaches it, Enter follows it. Its text should say where it goes.

## Themes

- Original: accent, underlined.
- Modern: accent, underlined.
- Mono: as Modern in greys.

## Related

- [Button](button.md): For actions.
