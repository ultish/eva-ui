# eva-ember

Ember v2 addon for the Eva port. Pair it with the `eva-daisyui` themes.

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
