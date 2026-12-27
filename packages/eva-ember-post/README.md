# eva-ember-post

Optional. Eva's post layer for the Modern and Mono themes: WebGPU bloom, film grain and vignette, ported from EVA-UI (MIT). No other package depends on it.

## Install

```sh
pnpm add eva-ember-post eva-daisyui
pnpm add -D tailwindcss daisyui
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
