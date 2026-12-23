# Dropdown

daisyUI's `dropdown`: a list that opens under a button while it has focus. Package: `eva-daisyui`.

## When to use it

Use a dropdown for a short list of commands. To pick a form value use a select.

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

### Unit options



```gts
<template>
  <div class="dropdown">
    <div tabindex="0" role="button" class="btn">Unit options</div>
    <ul tabindex="-1" class="dropdown-content menu mt-1 w-56">
      <li><button type="button">Recalibrate</button></li>
      <li><button type="button">Eject plug</button></li>
    </ul>
  </div>
</template>
```

## API

### Classes

- `dropdown`: The wrapper.
- `dropdown-content`: The panel.
- `menu`: Draws the panel as Eva's select list.

### Required markup

- A focusable trigger followed by the `dropdown-content`.

## Accessibility and keyboard

- It is open while focus is inside: Tab reaches the trigger and the items.
- It is CSS only: Escape does not close it and arrow keys do not move. Use floating-ember's `Popover` when you need that.

## Themes

- Original: 2px accent frame and glow.
- Modern: hairline and a large shadow.
- Mono: as Modern in greys.

## Related

- [Select](select.md): To pick a value.
- [Popover (floating-ember)](floating-tooltip.md): A panel that closes on Escape.
