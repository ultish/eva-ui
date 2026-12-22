# eva-ember-post

Optional. Eva's post layer for the Modern and Mono themes: WebGPU bloom, film grain and vignette, ported from EVA-UI (MIT). No other package depends on it.

## Install

Not published to a registry yet. Build a tarball in a checkout of this repo, then add it to your app:

```sh
pnpm install
cd packages/eva-ember-post && pnpm pack --pack-destination /tmp
cd /path/to/your-app && pnpm add /tmp/eva-ember-post-0.0.1.tgz
```

## Setup

Needs Ember 6 or later, and a browser with WebGPU for the effect to show. It is made to draw over pages themed by `eva-daisyui`: install it and import it after Tailwind and daisyUI. The layer's own CSS is imported by the component.

```css
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";
```

## Use

```gts
import { EvaPostLayer } from 'eva-ember-post';

<template><EvaPostLayer @theme={{this.theme.current}} /></template>
```

Put it directly inside the element it should cover. It draws nothing in Original, without WebGPU, or when switched off. The `eva-post` service has `enabled`, `setEnabled`, `toggle` and `unavailable`; the `P` key and `?post=0` also turn it off.

Mark what glows with `data-bloom` (`"text"`, `"::before"`, `"::after"`); `data-bloom-cover` lifts the layer into a fullscreen overlay, `data-bloom-occlude` and `data-bloom-skip` hold light back. Mono has no halation: grey bloom, no colour fringe.

MIT. See `LICENSE`.
