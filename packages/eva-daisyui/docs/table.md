# Table

daisyUI's `table` in Eva's frame and type. Package: `eva-daisyui`.

## When to use it

Use a table for rows of records with the same fields. For a large or scrolling data set use the data grid.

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

### Units

Wrap it so that it can scroll sideways.

```gts
<template>
  <div class="overflow-x-auto">
    <table class="table">
      <thead><tr><th>Unit</th><th>Pilot</th><th>Status</th></tr></thead>
      <tbody>
        <tr><td>EVA-00</td><td>Ayanami</td><td><span
              class="badge badge-success"
            >Nominal</span></td></tr>
        <tr><td>EVA-01</td><td>Ikari</td><td><span
              class="badge badge-error"
            >Critical</span></td></tr>
      </tbody>
    </table>
  </div>
</template>
```

## API

### Classes

- `table`: Required. Under 600px the cells tighten.

### Required markup

- `<table class="table">` with `thead` and `tbody`.

## Accessibility and keyboard

- Use `<th>` for headings so cells are announced with their column.
- Say what a status is in words, not only colour.

## Themes

- Original: 1.5px frame, filled accent caps header.
- Modern: no frame, muted header, 1px row lines.
- Mono: as Modern in greys.

## Related

- [Data grid](data-grid.md): Canvas grid for large data.
- [Badge](badge.md): Status in a cell.
