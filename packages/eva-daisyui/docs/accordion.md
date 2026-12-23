# Accordion

A numbered list of sections, one open at a time. Package: `eva-daisyui`.

## When to use it

Use an accordion for several sections of which one is read at a time. For a single section use the collapsible.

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

### Numbered sections

Radios with one `name` keep one section open.

```gts
<template>
  <div class="eva-accordion max-w-xl">
    <div class="collapse">
      <input
        type="radio"
        name="doc-accordion"
        aria-label="A.T. field"
        checked
      />
      <div class="collapse-title">
        <span class="eva-acc-num">01</span><span>A.T. field</span><span
          class="eva-jp"
        >絶対恐怖領域</span>
      </div>
      <div class="collapse-content">Deploy the opposing phase barrier.</div>
    </div>
    <div class="collapse">
      <input type="radio" name="doc-accordion" aria-label="Plug depth" />
      <div class="collapse-title">
        <span class="eva-acc-num">02</span><span>Plug depth</span><span
          class="eva-jp"
        >プラグ深度</span>
      </div>
      <div class="collapse-content">Do not disable the safeties.</div>
    </div>
  </div>
</template>
```

## API

### Classes

- `eva-accordion`: The frame.
- `collapse`: One section.
- `collapse-title / collapse-content`: Header and body.
- `eva-acc-num`: The number column.
- `eva-jp`: The kanji column.

## Accessibility and keyboard

- The title is not the control: the radio laid over it is. Give each an `aria-label` with the title's words.
- It behaves as a radio group: one Tab stop, arrows move and open.

## Themes

- Original: one framed list; the open title takes a nested fill and accent text.
- Modern: accent type and a left bar on the open section.
- Mono: as Modern in greys.

## Related

- [Collapsible](collapsible.md): One section.
- [Tabs](tabs.md): Views side by side.
