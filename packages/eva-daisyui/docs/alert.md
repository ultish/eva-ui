# Alert

A message that stays in the page, with a rail or hazard stripe. Package: `eva-daisyui`.

## When to use it

Use an alert for a condition that belongs to the page. For something that happened just now use a toast.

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

### Nominal, warning, emergency



```gts
<template>
  <div class="grid max-w-xl gap-4">
    <div class="alert alert-success" role="status">
      <div>
        <div class="eva-alert-head">
          <span class="eva-jp">通常待機</span>
          <span class="eva-alert-title">Umbilical nominal</span>
        </div>
        <p>Main supply synchronized.</p>
      </div>
    </div>
    <div class="alert alert-warning" role="alert">
      <div>
        <div class="eva-alert-head"><span class="eva-alert-title">Pattern blue
            detected</span></div>
        <p>Entity approaching Sector 07.</p>
      </div>
    </div>
    <div class="alert alert-error" role="alert">
      <div>
        <div class="eva-alert-head"><span class="eva-alert-title">Internal
            battery only</span></div>
        <p>Umbilical conduit severed.</p>
      </div>
    </div>
  </div>
</template>
```

## API

### Classes

- `alert`: Required. Alone it is the accent.
- `alert-info / alert-success / alert-warning / alert-error`: Blue, mint, accent, emergency.
- `eva-alert-head`: Heading row.
- `eva-alert-title`: Title.
- `eva-jp`: Kanji before the title.

### Required markup

- `.alert > div > .eva-alert-head` followed by a `p`.

## Accessibility and keyboard

- Use `role="alert"` to interrupt and `role="status"` to announce politely. Both only announce content added or changed after render.

## Themes

- Original: 2px frame and rail; emergency has a hazard rail and glow.
- Modern: card with a thin rail; emergency has a fine hatch.
- Mono: white rail and hatch for emergency; say so in the title.

## Related

- Toast: Passing notices.
- Alert dialog: When an answer is needed.
- [Hazard bar](hazard.md): The stripe alone.
