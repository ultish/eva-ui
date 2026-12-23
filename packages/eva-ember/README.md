# eva-ember

Ember v2 addon for the Eva port: EVA-UI's components (alarms, instruments, charts, form helpers), the theme service and two modifiers. Pair it with the `eva-daisyui` themes.

## Install

Not published to a registry yet. Build a tarball in a checkout of this repo, then add it to your app:

```sh
pnpm install
cd packages/eva-ember && pnpm pack --pack-destination /tmp
cd /path/to/your-app && pnpm add /tmp/eva-ember-0.0.1.tgz
```

## Setup

Needs Ember 6 or later, and `eva-daisyui` with Tailwind CSS v4 and daisyUI v5. The components use daisyUI classes, and Tailwind does not scan `node_modules` by itself, so point it at this package:

```css
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

/* relative to this CSS file */
@source "../../node_modules/eva-ember/dist";
```

## Components

`docs/` in this package has one markdown file per documented component, with its arguments, types and examples. The list is partial so far.

Styled by `eva-daisyui`; colours follow `data-theme`.

```gts
import { EvaAlertFlash, EvaCountdown, EvaCountdownDigits, EvaEmergencyHex } from 'eva-ember';

<template>
  <EvaAlertFlash @variant="danger" @open={{this.tripped}} @duration={{2400}} @onDone={{this.reset}} />
  <EvaEmergencyHex @word="LOCKDOWN" @tone="amber" @size={{160}} />
  <EvaCountdown @seconds={{294.08}} @tempo="racing" @power="internal" />
  <EvaCountdownDigits @mins="4" @secs="54" @centis="08" />
</template>
```

- `EvaAlertFlash`: `@variant` (`emergency`, `danger`, `alert`), `@open`, `@word`, `@jp`, `@tag`, `@speed`, `@align` (`marquee`, `center`), `@rate` (at most 3 per second), `@duration`, `@onDone`, `@contained`. Full screen unless `@contained`; `onDone` also fires on Escape.
- `EvaEmergencyHex`: `@word`, `@size`, `@tone` (`red`, `amber`, `grey`), `@lit`, `@ignite`, `@grain`, `@decorative`.
- `EvaEmergency`: full-viewport alarm takeover, a modal you control with `@open` and `@onOpenChange` (false on Escape and ACKNOWLEDGE). `@label`, `@message`, `@code`, `@dismissible`, `@onAcknowledge`, `@from` (`scatter`, `right`, `left`, `center`), `@igniteMs`, `@pulse` (`strobe`, `steady`, `breathe`, `blink`), `@seed`. No sound.
- `EvaEmergencyTrigger`: a button that owns that state; pass the options above as `@emergency`.
- `EvaCountdown`: the chassis with its tempo lamps and power switches. `@seconds`, `@tempo` and `@power` set the starting state.
- `EvaCountdownDigits`: the 7-segment numerals alone. Wrap them in `<div class="eu-countdown-chassis" data-power="internal">` for the frame and colour.

## `theme` service

Sets `data-theme` on `<html>` to `eva-original`, `eva-modern` or `eva-mono`.

```ts
@service declare theme: ThemeService;

this.theme.current;               // the active theme
this.theme.select('eva-mono');    // apply and remember it
```

A `?theme=` query param wins over the remembered theme and is not itself remembered.

The app must declare the query param on its application controller, so that Ember keeps it across links and lets `select` rewrite it:

```ts
export default class ApplicationController extends Controller {
  queryParams = ['theme'];
  @tracked theme: string | null = null;
}
```

The attribute is set when the service is first looked up, so use it in the application template or route.

## `range-fill` modifier

Keeps `--eva-pct` in sync with an `<input type="range">` so the track fill draws.

```gts
import { rangeFill } from 'eva-ember';

<template><input type="range" class="range" {{rangeFill}} /></template>
```

It follows `input` events. Setting `value` from code does not redraw the fill.

MIT. A port of EVA-UI; see `LICENSE`.
