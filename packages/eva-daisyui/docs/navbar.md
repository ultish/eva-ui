# Navbar

daisyUI's `navbar`: the bar across the top of an app. Package: `eva-daisyui`.

## When to use it

Use a navbar for the product name and the main destinations.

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

### Brand and links



```gts
<template>
  <nav class="navbar" aria-label="Example">
    <div class="navbar-start"><a
        class="btn btn-ghost"
        href="#navbar"
      >NERV</a></div>
    <div class="navbar-end">
      <ul class="menu menu-horizontal">
        <li><a href="#navbar">Operations</a></li>
        <li><a href="#navbar">Personnel</a></li>
      </ul>
    </div>
  </nav>
</template>
```

## API

### Classes

- `navbar`: The bar.
- `navbar-start / navbar-end`: Its ends.
- `menu / menu-horizontal`: The links.

## Accessibility and keyboard

- Use a `<nav>` with a label so it is a landmark.
- Links are reached with Tab.

## Themes

- Original: surface with a soft rule under it.
- Modern: the same, with accent type on the highlighted link.
- Mono: as Modern in greys.

## Related

- [Menu](menu.md): The links inside.
- [Link](link.md): A link in text.
