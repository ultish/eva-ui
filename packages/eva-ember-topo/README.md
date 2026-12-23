# eva-ember-topo

Topology components for the Eva port: System Map (a status graph of nodes and links) and Topo Map (contoured 3D terrain in three.js). Ported from EVA-UI (MIT).

## Install

Not published to a registry yet. Build a tarball in a checkout of this repo, then add it to your app:

```sh
pnpm install
cd packages/eva-ember-topo && pnpm pack --pack-destination /tmp
cd /path/to/your-app && pnpm add /tmp/eva-ember-topo-0.0.1.tgz
```

## Setup

Needs Ember 6 or later. Styled by `eva-daisyui`: install it and import it after Tailwind and daisyUI. Topo Map needs WebGL.

```css
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";
```

```gts
import { EvaSystemMap, systemMapTriad } from 'eva-ember-topo';

const TRIAD = systemMapTriad('standby');

<template><EvaSystemMap @nodes={{TRIAD.nodes}} @links={{TRIAD.links}} @center={{TRIAD.center}} /></template>
```

## Docs

[System Map](docs/system-map.md) and [Topo Map](docs/topo-map.md) give every argument, model and preset. Topo Map has no default tile URL: for `geo`, `tiles` and `heightmap` surfaces your app serves the images itself, as that page says.

No sound cue (Eva calls `playSfx("click")` on select; the port has no sfx).

MIT. See `LICENSE`.
