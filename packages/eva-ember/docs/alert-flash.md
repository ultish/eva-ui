# Alert flash

A flashing alarm card: emergency, danger or alert. Package: `eva-ember`.

## When to use it

Use it to interrupt with a single word when something has gone wrong, over the whole screen or inside one panel (`@contained`).

If the user has to acknowledge it, use `EvaEmergency`. For a notice that needs no interruption use a toast.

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
import { EvaAlertFlash } from 'eva-ember';
```

## Examples

### Inside a panel

The parent must be positioned and have a height: the card fills it.

```gts
import { EvaAlertFlash } from 'eva-ember';

<template>
  <div class="relative h-56">
    <EvaAlertFlash
      @contained={{true}}
      @variant="alert"
      @word="LOCKDOWN"
      @tag="SECTOR 7"
      @align="center"
      @rate={{1}}
    />
  </div>
</template>
```

### Full screen for a while

The card is moved to `<body>`. `@duration` calls `@onDone`, which you use to close it.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { EvaAlertFlash } from 'eva-ember';

export default class extends Component {
  @tracked open = false;

  fire = () => (this.open = true);
  done = () => (this.open = false);

  <template>
    <button type="button" class="btn btn-error" {{on "click" this.fire}}>
      Flash for 3 seconds
    </button>
    <EvaAlertFlash
      @open={{this.open}}
      @variant="danger"
      @duration={{3000}}
      @onDone={{this.done}}
    />
  </template>
}
```

## API

### `<EvaAlertFlash>` arguments

- `@variant` (`AlertFlashVariant`, optional, default `'emergency'`): Which alarm card: the hex-plate emergency, the red danger or the amber alert.
- `@open` (`boolean`, optional, default `true`): Shown or not; a change to true restarts the card.
- `@word` (`string`, optional, default `'EMERGENCY', 'DANGER' or 'ALERT', by variant`): The big word; defaults to the variant name in capitals.
- `@jp` (`string`, optional, default `'非常事態', '危険' or '警報', by variant`): The kanji on the plates.
- `@tag` (`string`, optional, default `'EMERGENCY', 'ALERT' or 'CAUTION', by variant`): The danger corner tags and the alert caution bar.
- `@speed` (`number`, optional, default `0.55, 0.18 or 0.3, by variant`): Word lengths scrolled per second; 0 holds the word still.
- `@align` (`'marquee' | 'center'`, optional, default `'marquee'`): One still word in the middle, or the word scrolling across the band.
- `@rate` (`number`, optional, default `2, 2 or 1, by variant`): Blinks per second, held between 0.2 and 3.
- `@duration` (`number`, optional): `onDone` is called after this many ms. 0 or omitted: the card stays.
- `@onDone` (`() => void`, optional): Called when `@duration` ends, and on Escape when the card is full screen. Set `@open` to false in it.
- `@contained` (`boolean`, optional, default `false`): Draw inside the parent box instead of over the whole screen.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The card, `role="alert"`, named by the word and the kanji.

### Exported types

#### `AlertFlashVariant`

Which of the three alarm cards.

```ts
type AlertFlashVariant = 'emergency' | 'danger' | 'alert';
```

## Accessibility and keyboard

- The card has `role="alert"` and is named by `@word` and `@jp`.
- Full screen, the page stops scrolling and Escape calls `@onDone`. It does not trap or move focus and has no close button, so give it `@duration` or another way out.
- Flashing: `@rate` is blinks per second and is held between 0.2 and 3, so it never passes three flashes a second. The defaults are 2 (emergency, danger) and 1 (alert). The alert card fades instead of blinking, one cycle every two blinks of `@rate`.
- The word scrolls `@speed` word lengths per second; `@speed={{0}}` or `@align="center"` holds it still.
- With reduced motion nothing blinks, scrolls or fades, and the alert caution bar is hidden.

## Themes

- Original: the three variants as heavy plates and bands.
- Modern: the same cards in the flatter Modern palette with hairline frames.
- Mono: greys, with alarm in white.

## Related

- [Emergency](emergency.md): `EvaEmergency`: a takeover that waits for ACKNOWLEDGE.
- [Status plate](status-plate.md): `EvaStatusPlate`: a state in words.
