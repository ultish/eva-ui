# Tooltip

daisyUI's CSS tooltip in Eva's frame. Package: `eva-daisyui`.

## When to use it

Use it for a short hint on a control. If it must be read by screen readers or placed automatically use floating-ember's tooltip.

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

### Hint on a button



```gts
<template>
  <div class="pt-20 pl-24">
    <div class="tooltip" data-tip="Neural pathway linking pilot to unit.">
      <button type="button" class="btn">A10 nerve</button>
    </div>
  </div>
</template>
```

## API

### Classes

- `tooltip`: The wrapper.

### Data and ARIA attributes

- `data-tip`: The text.

## Accessibility and keyboard

- It shows on hover and on keyboard focus of the control inside.
- The text is CSS-generated and not reliably announced: do not put information only there.

## Themes

- Original: 2px accent frame and glow, no tail.
- Modern: hairline and shadow.
- Mono: as Modern in greys.

## Related

- [Tooltip (floating-ember)](floating-tooltip.md): Positioned and announced.
