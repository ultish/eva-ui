# eva-ember-post

Optional. Eva's post layer for the Modern and Mono themes: WebGPU bloom, film grain and vignette, ported from EVA-UI (MIT). No other package depends on it.

```gts
import { EvaPostLayer } from 'eva-ember-post';

<template><EvaPostLayer @theme={{this.theme.current}} /></template>
```

Put it directly inside the element it should cover. It draws nothing in Original, without WebGPU, or when switched off. The `eva-post` service has `enabled`, `setEnabled`, `toggle` and `unavailable`; the `P` key and `?post=0` also turn it off.

Mark what glows with `data-bloom` (`"text"`, `"::before"`, `"::after"`); `data-bloom-cover` lifts the layer into a fullscreen overlay, `data-bloom-occlude` and `data-bloom-skip` hold light back. Mono has no halation: grey bloom, no colour fringe.
