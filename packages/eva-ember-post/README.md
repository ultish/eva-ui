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

It draws nothing in Original, without WebGPU, or when switched off. [Post layer](docs/post-layer.md) covers the argument, the `eva-post` service and the `data-bloom` attributes.

MIT. See `LICENSE`.
