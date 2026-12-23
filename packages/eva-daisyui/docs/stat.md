# Stat

daisyUI's `stats`: large figures with a title and a note. Package: `eva-daisyui`.

## When to use it

Use stats for a few headline numbers. For a value with tones use `EvaStatTile`; for a value in a range use the meter.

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

### Two figures



```gts
<template>
  <div class="stats max-w-full">
    <div class="stat">
      <div class="stat-title">Sync ratio</div>
      <div class="stat-value">41.3%</div>
      <div class="stat-desc">Above activation threshold</div>
    </div>
    <div class="stat">
      <div class="stat-title">Internal battery</div>
      <div class="stat-value">04:53</div>
      <div class="stat-desc">Cable disconnected</div>
    </div>
  </div>
</template>
```

## API

### Classes

- `stats`: The container.
- `stat`: One figure.
- `stat-title / stat-value / stat-desc`: Title, figure, note.

## Accessibility and keyboard

- Plain text: the title is read before the value.
- Changes are not announced.

## Themes

- Original: framed, soft dividers, display numerals.
- Modern: a flat card with a small title in the muted accent.
- Mono: as Modern in greys.

## Related

- Meter: A value in a known range.
- [Card](card.md): Free content.
