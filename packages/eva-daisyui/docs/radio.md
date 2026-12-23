# Radio

A square radio button: one choice of several. Package: `eva-daisyui`.

## When to use it

Use radios when every choice should be readable at once, one per row.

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

### A group

Radios with one `name` form a group.

```gts
<template>
  <fieldset class="fieldset">
    <legend class="fieldset-legend">Sync mode</legend>
    <label class="eva-row">
      <input type="radio" name="doc-radio" class="radio" checked />
      <span class="eva-row-label">Manual</span>
      <span class="eva-jp">手動</span>
    </label>
    <label class="eva-row">
      <input type="radio" name="doc-radio" class="radio" />
      <span class="eva-row-label">Automatic</span>
      <span class="eva-jp">自動</span>
    </label>
  </fieldset>
</template>
```

## API

### Classes

- `radio`: Required.
- `eva-row`: The strip.
- `eva-row-label`: The label.
- `eva-jp`: The caption.

## Accessibility and keyboard

- One Tab stop per group; arrows move and select.
- Put the group in a `fieldset` with a `legend`.

## Themes

- Original: square box, square accent dot.
- Modern: hairline box.
- Mono: as Modern in greys.

## Related

- Segmented control: Compact single choice.
- [Checkbox](checkbox.md): Independent options.
