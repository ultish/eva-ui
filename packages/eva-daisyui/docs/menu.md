# Menu

daisyUI's `menu`: a list of places or commands. Package: `eva-daisyui`.

## When to use it

Use a menu for a side list of pages or views. For commands behind a button use a dropdown.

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

### Vertical menu

Mark the current item.

```gts
<template>
  <ul class="menu w-56">
    <li><a
        href="#menu"
        class="menu-active"
        aria-current="page"
      >Dashboard</a></li>
    <li><a href="#menu">Telemetry</a></li>
    <li><a href="#menu">Archive</a></li>
  </ul>
</template>
```

## API

### Classes

- `menu`: The list.
- `menu-active`: Draws the current item.
- `menu-horizontal`: In a row.

### Data and ARIA attributes

- `aria-current`: `page` also draws the current item.

## Accessibility and keyboard

- Items are ordinary links or buttons reached with Tab; no arrow-key menu behaviour.
- Set `aria-current="page"` on the current item.

## Themes

- Original: the current or focused item is solid accent.
- Modern: accent type on a faint tint.
- Mono: as Modern in greys.

## Related

- [Navbar](navbar.md): A horizontal bar.
- [Dropdown](dropdown.md): A menu behind a button.
