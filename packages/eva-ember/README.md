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

## Components and services

`docs/` in this package has one markdown file per component, service and modifier: arguments, types, examples, keyboard and theme notes. The demo serves the same pages under `/components`, with a searchable index, a getting started page and `/llms.txt`.

```gts
import { EvaAlertFlash, EvaCountdown, rangeFill } from 'eva-ember';

<template>
  <EvaAlertFlash @variant="danger" @open={{this.tripped}} @onDone={{this.reset}} />
  <EvaCountdown @seconds={{294.08}} @tempo="racing" @power="internal" />
  <input type="range" class="range" {{rangeFill}} />
</template>
```

- [Theme service](docs/theme.md): the application controller must declare the `theme` query param.
- [Toast](docs/toast.md), [Meter](docs/meter.md), [Slider and `range-fill`](docs/slider.md)

MIT. A port of EVA-UI; see `LICENSE`.
