# Emergency hex

One hexagonal warning tile, drawn in SVG. Package: `eva-ember`.

## When to use it

Use it as an emblem beside a message or to build your own wall of tiles.

For the whole-screen wall use `EvaEmergency`.

## Install and setup

From `eva-ember`, styled by `eva-daisyui`. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

/* relative to this CSS file */
@source "../../node_modules/eva-ember/dist";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

Import it in a template:

```
import { EvaEmergencyHex } from 'eva-ember';
```

## Examples

### Words, tones and lit tiles

`@size` is the width in pixels; the height follows.

```gts
import { EvaEmergencyHex } from 'eva-ember';

<template>
  <div class="flex flex-wrap items-center justify-center gap-4">
    <EvaEmergencyHex @size={{120}} />
    <EvaEmergencyHex @size={{120}} @word="EVACUATE" @tone="amber" />
    <EvaEmergencyHex @size={{120}} @word="STANDBY" @tone="grey" />
    <EvaEmergencyHex @size={{120}} @lit={{true}} @grain={{false}} />
  </div>
</template>
```

## API

### `<EvaEmergencyHex>` arguments

- `@word` (`string`, optional, default `'EMERGENCY'`): The word across the middle; also the tile's accessible name.
- `@size` (`number`, optional, default `200`): Width in px; the height follows.
- `@tone` (`'red' | 'amber' | 'grey'`, optional, default `'red'`): Plate colour in Original; Modern and Mono draw every tone alike.
- `@lit` (`boolean`, optional, default `false`): Modern and Mono fill a lit tile instead of drawing it in outline.
- `@ignite` (`boolean`, optional, default `false`): Flash hot once on mount and settle.
- `@grain` (`boolean | number`, optional, default `true (0.26)`): Film grain: true, false, or an amount from 0 to 1.
- `@decorative` (`boolean`, optional, default `false`): Hide from assistive technology (one tile of a wall).

Blocks: none.

`...attributes` goes to an `SVGSVGElement`: The tile, an image named by the word unless `@decorative`.

## Accessibility and keyboard

- The tile is an image named by `@word`. In a wall set `@decorative={{true}}` and name the group once.
- Flashing: `@ignite` flashes the plate hot once, on mount. Nothing repeats.
- With reduced motion the ignite flash is off.

## Themes

- Original: red, amber and grey plates by `@tone`.
- Modern: tiles are outlined, filled only when `@lit`; every tone looks alike.
- Mono: greys and white.

## Related

- [Emergency](emergency.md): `EvaEmergency`: a takeover that waits for ACKNOWLEDGE.
- [Alert flash](alert-flash.md): `EvaAlertFlash`: a full-screen alarm card.
