# Collapsible

One section that opens and closes under a header with a Reveal button. Package: `eva-daisyui`.

## When to use it

Use a collapsible to keep detail out of the way until asked for.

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

### Bio-metrics

A checkbox holds the open state.

```gts
<template>
  <div class="collapse eva-collapsible max-w-md">
    <input type="checkbox" aria-label="Plug bio-metrics" />
    <div class="collapse-title">
      <div>
        <div class="eva-coll-jp">機密記録</div>
        <div>PLUG BIO-METRICS</div>
      </div>
      <span class="btn" aria-hidden="true">
        <span class="eva-when-open">Conceal</span>
        <span class="eva-when-closed">Reveal</span>
      </span>
    </div>
    <div class="collapse-content">
      <div class="eva-kv-row"><span>PLUG DEPTH</span><strong
          class="text-error"
        >−14.6</strong></div>
      <div class="eva-kv-row"><span>EGO BOUNDARY</span><strong
        >STABLE</strong></div>
    </div>
  </div>
</template>
```

## API

### Classes

- `collapse`: Required.
- `eva-collapsible`: Eva's header layout.
- `collapse-title / collapse-content`: Header and body.
- `eva-coll-jp`: Kanji above the title.
- `eva-when-open`: A label shown only while open.
- `eva-when-closed`: A label shown only while closed.
- `eva-kv-row`: A label and value row.
- `btn`: The look of the header's label.

## Accessibility and keyboard

- The checkbox is the control: give it an `aria-label`; Space opens and closes it.
- The button-like label is `aria-hidden`; it only shows the state.

## Themes

- Original: 2px frame.
- Modern: a flat surface.
- Mono: as Modern in greys.

## Related

- [Accordion](accordion.md): Several sections.
