# Hazard bar and caption

The diagonal hazard stripe (`eva-hazard`) and the squashed Japanese caption (`eva-jp`). Package: `eva-daisyui`.

## When to use it

Use the bar to mark something dangerous and the caption as a second-language label. Both are decoration: the words next to them must carry the meaning.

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

### Bar and caption



```gts
<template>
  <div class="max-w-xl space-y-3">
    <div class="eva-hazard" aria-hidden="true"></div>
    <div class="eva-jp" lang="ja">非常事態</div>
  </div>
</template>
```

## API

### Classes

- `eva-hazard`: The stripe.
- `eva-jp`: The caption, in the mincho face.

## Accessibility and keyboard

- Hide the bar with `aria-hidden="true"`.
- Set `lang="ja"` on captions so they are read in Japanese, or hide them if they only repeat the title.

## Themes

- Original: a 14px red stripe.
- Modern: a finer red hatch.
- Mono: a white hatch.

## Related

- [Alert](alert.md): Uses the stripe for emergencies.
- Alert dialog: Has the bar built in.
