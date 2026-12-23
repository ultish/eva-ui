# Status plate

A bordered state word: standby, nominal, warning or alert. Package: `eva-ember`.

## When to use it

Use it for the one state of a panel. It is a live region by default.

For a count or number use `EvaStatTile`.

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
import { EvaStatusPlate } from 'eva-ember';
```

## Examples

### Tones

Set `@live={{false}}` on plates that never change. To feed it live state, bind `@tone` and `@label` to tracked values.

```gts
import { EvaStatusPlate } from 'eva-ember';

<template>
  <div class="flex flex-wrap items-center gap-3">
    <EvaStatusPlate @live={{false}} />
    <EvaStatusPlate @tone="ok" @live={{false}} />
    <EvaStatusPlate @tone="warn" @live={{false}} />
    <EvaStatusPlate @tone="alert" @label="OUT OF PHASE" @labelJp="逸脱" />
  </div>
</template>
```

## API

### `<EvaStatusPlate>` arguments

- `@tone` (`StatusTone`, optional, default `'neutral'`): Colour and default word.
- `@label` (`string | null`, optional, default `a word for the tone`): Main text; defaults to a word for the tone. null hides it.
- `@labelJp` (`string`, optional): Secondary text after the label, e.g. "同期".
- `@live` (`boolean`, optional, default `true`): role="status" with aria-live="polite"; false for a static badge.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The plate.

### Exported types

#### `StatusTone`

The state a plate shows.

```ts
type StatusTone = 'neutral' | 'ok' | 'warn' | 'alert';
```

## Accessibility and keyboard

- By default `role="status"` with `aria-live="polite"`: a change of label is announced. Use one live plate per panel.
- The label says the state, so colour is not the only signal. `@label={{null}}` hides it; only do that if other text says the same.
- It does not animate, so there is nothing to change under reduced motion.

## Themes

- Original: a framed plate by tone.
- Modern: a hairline frame with small upper-case text.
- Mono: greys, with alert in white.

## Related

- [Stat tile](stat-tile.md): `EvaStatTile`: one labelled readout.
- [Sync block](sync-block.md): `EvaSyncBlock`: the whole dashboard.
