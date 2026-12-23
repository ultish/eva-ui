# Emergency and its trigger

A full-viewport alarm dialog: a wall of hex tiles with a message and ACKNOWLEDGE. Package: `eva-ember`.

## When to use it

Use it for the one event nothing else may cover. `EvaEmergency` is controlled by `@open`; `EvaEmergencyTrigger` is a button that owns that state for you.

For a question with two answers use `EvaAlertDialog`.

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
import { EvaEmergency, EvaEmergencyTrigger } from 'eva-ember';
```

## Examples

### Controlled

Keep the state and close it from `@onOpenChange`.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { EvaEmergency } from 'eva-ember';

export default class extends Component {
  @tracked open = false;

  raise = () => (this.open = true);
  change = (open: boolean) => (this.open = open);

  <template>
    <button type="button" class="btn btn-emergency" {{on "click" this.raise}}>
      Raise emergency
    </button>
    <EvaEmergency
      @open={{this.open}}
      @onOpenChange={{this.change}}
      @code="K4-ALM-0712"
      @message="Containment pressure lost in the lower cage."
      @pulse="breathe"
    />
  </template>
}
```

### Trigger

`@emergency` carries the takeover options. The button takes your classes.

```gts
import { EvaEmergencyTrigger, type EmergencyOptions } from 'eva-ember';

const evacuation: EmergencyOptions = {
  label: 'EVACUATE',
  message: 'Clear decks 7 through 9.',
  from: 'left',
  pulse: 'steady',
};

<template>
  <EvaEmergencyTrigger class="btn" @emergency={{evacuation}}>
    Raise evacuation
  </EvaEmergencyTrigger>
</template>
```

## API

### `<EvaEmergency>` arguments

- `@label` (`string`, optional, default `'EMERGENCY'`): Word printed on every tile, and the dialog's accessible name.
- `@message` (`string`, optional): Short operator message in the dock; the dialog description.
- `@code` (`string`, optional): Incident code in the dock.
- `@dismissible` (`boolean`, optional, default `true`): Allow Escape and show ACKNOWLEDGE. When false, only the parent closes it.
- `@onAcknowledge` (`() => void`, optional): Called when ACKNOWLEDGE is pressed, before `onOpenChange`.
- `@seed` (`number`, optional, default `1995`): Seed for the tile ignition jitter.
- `@from` (`EmergencyFrom`, optional, default `'scatter'`): How the wall fills.
- `@igniteMs` (`number`, optional, default `2800`): How long the wall takes to fill, ms.
- `@pulse` (`EmergencyPulse`, optional, default `'strobe'`): What the full wall does.
- `@open` (`boolean`, required): The takeover is raised while true.
- `@onOpenChange` (`(open: boolean) => void`, optional): Called with false on Escape and ACKNOWLEDGE.

Blocks: none.

`...attributes` goes to an `HTMLDialogElement`: The dialog, `role="alertdialog"`, rendered while open or fading out.

### `<EvaEmergencyTrigger>` arguments

- `@emergency` (`EmergencyOptions`, optional): Passed to the takeover: label, message, code, pulse and the rest.

Blocks: 

- `default`: The button's text; "RAISE EMERGENCY" without it.

`...attributes` goes to an `HTMLButtonElement`: The trigger button; give it a class such as `btn btn-emergency`.

### Exported types

#### `EmergencyOptions`

What the takeover takes besides being open or closed.

- `label` (`string`, optional, default `'EMERGENCY'`): Word printed on every tile, and the dialog's accessible name.
- `message` (`string`, optional): Short operator message in the dock; the dialog description.
- `code` (`string`, optional): Incident code in the dock.
- `dismissible` (`boolean`, optional, default `true`): Allow Escape and show ACKNOWLEDGE. When false, only the parent closes it.
- `onAcknowledge` (`() => void`, optional): Called when ACKNOWLEDGE is pressed, before `onOpenChange`.
- `seed` (`number`, optional, default `1995`): Seed for the tile ignition jitter.
- `from` (`EmergencyFrom`, optional, default `'scatter'`): How the wall fills.
- `igniteMs` (`number`, optional, default `2800`): How long the wall takes to fill, ms.
- `pulse` (`EmergencyPulse`, optional, default `'strobe'`): What the full wall does.

#### `EmergencyPulse`

What the full wall does: flash, hold, dim slowly or blink.

```ts
type EmergencyPulse = 'strobe' | 'steady' | 'breathe' | 'blink';
```

#### `EmergencyFrom`

How the wall fills: scattered clusters, or a sweep from a side or the centre.

```ts
type EmergencyFrom = 'scatter' | 'right' | 'left' | 'center';
```

## Accessibility and keyboard

- A modal `<dialog role="alertdialog">`, labelled by `@label` and described by `@message`.
- ACKNOWLEDGE is the only control: Tab keeps focus on it, Enter presses it, Escape closes. Focus returns to what had it before.
- With `@dismissible={{false}}` there is no button and Escape does nothing: your code must close it.
- Flashing: after the wall has filled, `@pulse` sets what it does. `strobe` (default) darkens twice a second, `blink` once a second, `breathe` dims slowly over four seconds, `steady` holds. The rates come from `--eu-beat` (500ms). Nothing clamps a shorter value, so keep it at 333ms or more to stay within three flashes a second.
- With reduced motion the wall and dock appear at once, nothing pulses and the dialog does not fade.

## Themes

- Original: red and amber plates with a CRT overlay.
- Modern: outlined tiles, some filled.
- Mono: greys, with the alarm in white.

## Related

- [Alert flash](alert-flash.md): `EvaAlertFlash`: a full-screen alarm card.
- [Emergency hex](emergency-hex.md): `EvaEmergencyHex`: one tile of the takeover wall.
