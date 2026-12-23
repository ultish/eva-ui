# Tooltip and popover (floating-ember)

floating-ember tooltips and popovers in Eva's floating surface. Package: `eva-daisyui`.

## When to use it

Use the tooltip for a hint and the popover for a panel with content or controls. Both are positioned by Floating UI and drawn into `<body>`.

This page covers the Eva theme. For every argument see [floating-ember](https://github.com/ultish/floating-ember#readme).

## Install and setup

Install `floating-ember`. Import the Eva theme and the addon's structural stylesheet below the utilities:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

@import "floating-ember/styles/floating.css" layer(components);
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

## Examples

### Tooltip

As a modifier, or as a component for rich content.

```gts
import Tooltip from 'floating-ember/components/tooltip';
import tooltip from 'floating-ember/modifiers/tooltip';

<template>
  <div class="flex flex-wrap gap-3">
    <button
      type="button"
      class="btn"
      data-example-tooltip
      {{tooltip "Sync ratio 41.3%" placement="top" delay=0}}
    >Modifier</button>
    <Tooltip @placement="bottom" @arrow={{true}}>
      <:trigger as |trigger|>
        <button type="button" class="btn" {{trigger}}>With arrow</button>
      </:trigger>
      <:content>Umbilical cable connected.</:content>
    </Tooltip>
  </div>
</template>
```

### Popover

`eva-popover` content classes give the kanji, title and description.

```gts
import Popover from 'floating-ember/components/popover';
import { modifier } from 'ember-modifier';

// the addon takes no attributes for its panel: name it from the title
const namesDialog = modifier((title: Element) => {
  title.closest('[role="dialog"]')?.setAttribute('aria-labelledby', title.id);
});

<template>
  <Popover @placement="bottom" @contentClass="eva-popover">
    <:trigger as |trigger|>
      <button type="button" class="btn" {{trigger}}>Inspect sector</button>
    </:trigger>
    <:content>
      <div class="eva-pop-jp" aria-hidden="true">胸部核隔壁</div>
      <h3 class="eva-pop-title" id="doc-sector" {{namesDialog}}>Bio-core</h3>
      <p class="eva-pop-desc">Containment integrity at 41%.</p>
    </:content>
  </Popover>
</template>
```

## API

### Classes

- `eva-popover`: Pass as `@contentClass` for a popover.
- `eva-pop-jp`: Kanji inside a popover.
- `eva-pop-title`: The popover’s title.
- `eva-pop-desc`: The popover’s description.

### Required markup

- Required: `data-theme` on `<html>`, because the panels are moved to `<body>`.

### Data and ARIA attributes

- `data-state`: The addon sets `open`; the theme styles `[role="tooltip"]` and `[role="dialog"]` in that state.

## Accessibility and keyboard

- The tooltip opens on focus as well as hover.
- The popover trigger opens with Enter or Space and Escape closes it. Name its `dialog` as in the example.

## Themes

- Original: 2px accent frame and glow.
- Modern: hairline and a large shadow.
- Mono: as Modern in greys.

## Related

- [Tooltip](tooltip.md): CSS only.
- [Dropdown](dropdown.md): CSS only menu.
- [Modal](dialog.md): For blocking tasks.
