# Progress

daisyUI's `progress` with Eva's gauge tones and two sizes. Package: `eva-daisyui`.

## When to use it

Use progress for how far a task has got. For a measured value use the meter.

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

### Tones and sizes



```gts
<template>
  <div class="grid gap-2">
    <progress
      class="progress w-full"
      value="60"
      max="100"
      aria-label="Charge"
    ></progress>
    <progress
      class="progress progress-success w-full"
      value="30"
      max="100"
      aria-label="Nominal"
    ></progress>
    <progress
      class="progress progress-error w-full"
      value="85"
      max="100"
      aria-label="Critical"
    ></progress>
    <progress
      class="progress progress-grey progress-sm w-full"
      value="45"
      max="100"
      aria-label="Small"
    ></progress>
    <progress
      class="progress progress-lg w-full"
      value="62"
      max="100"
      aria-label="Large"
    ></progress>
  </div>
</template>
```

## API

### Classes

- `progress`: Required; amber by default.
- `progress-success / progress-error`: Mint, red.
- `progress-grey`: A grey bar, for a reading with no state.
- `progress-sm`: A thinner bar, half the height of the plain one in Original.
- `progress-lg`: A taller bar, one and a half times the height of the plain one in Original.

### Data and ARIA attributes

- `value`: How far, out of `max`.

## Accessibility and keyboard

- Native `progress`: give it an `aria-label`.
- Tone is not announced.

## Themes

- Original: bordered 12px track.
- Modern: hatched thin track; mint draws as the accent.
- Mono: grey ramp; red draws white.

## Related

- Meter: A measured value.
