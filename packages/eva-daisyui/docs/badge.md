# Badge

A short status word, as CSS classes on a `<span>`. Package: `eva-daisyui`.

## When to use it

Use a badge to state what condition something is in. It is not interactive; for an action use a button.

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

### Variants

The variant says what kind of status it is.

```gts
<template>
  <div class="flex flex-wrap gap-2">
    <span class="badge">Default</span>
    <span class="badge badge-info">Blue</span>
    <span class="badge badge-nominal">Nominal</span>
    <span class="badge badge-emergency">Emergency</span>
    <span class="badge badge-monolith">Monolith</span>
    <span class="badge badge-plate">Red plate</span>
  </div>
</template>
```

## API

### Classes

- `badge`: Required. Alone it is the accent.
- `badge-info`: Blue, for information.
- `badge-nominal / badge-success`: Nominal or ok.
- `badge-emergency / badge-error`: Alarm.
- `badge-monolith / badge-neutral`: Ivory on black.
- `badge-plate`: A solid alarm plate in Original; bare alarm-coloured type in Modern and Mono.

### Required markup

- `<span class="badge">Label</span>`.

## Accessibility and keyboard

- A badge is plain text to a screen reader. The word must carry the meaning; colour alone does not.
- It is not focusable.

## Themes

- Original: a 1.5px box with caps text.
- Modern: bare coloured caps text, no box.
- Mono: greys; emergency is white.

## Related

- [Button](button.md): For something that can be pressed.
- [Alert](alert.md): For a message with an explanation.
