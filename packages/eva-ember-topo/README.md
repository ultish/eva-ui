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

## What is in it

- `EvaSystemMap`: after the show's three-computer decision screen. `@nodes`, `@links`, `@groups`, `@center`, `@plate`, `@layout` (`auto`, `triad`, `clusters`, `ring`), `@selected` / `@defaultSelected` / `@onSelect`, `@compact`, `@animate`, `@minScale`, `@ariaLabel`. Nodes are `role="button"`; Enter and Space select.
- `systemMapTriad(alert, failed)`, `systemMapKubernetes(failed)`, `systemMapFleet(failed, size)`, `systemMapFail(data, ids)`: sample data and the fail helper.
- `new SystemMapCascade(() => data, opts)`: a failure that spreads link by link. Pass `.data` to `EvaSystemMap`; `start()`, `reset()`, `running`, `done`.
- `EvaTopoMap`: contoured terrain in three.js. `@zones` drapes up to eight zones on it, in plane space from -1 to 1. A zone is a polygon (`points`, any simple outline), a circle, or a stepped radial (`shape: 'radial'`, `sectors`), with `x`, `z`, `radius`, `tone`, `opacity` and `label`. `radiusKm` works on `custom` and `geo` surfaces. `@showZones={{false}}` hides zones and labels; `@showLabels={{false}}` hides only the labels. On a `geo` surface, markers, spikes, zone centres and polygon points can be given as `lat` and `lng`; `geoProjection(surface)` and `geoTiles(surface)` are exported for placing and for checking which DEM tiles a patch needs. `@surface` also takes `heightmap`, `geo` and `tiles` elevation, loaded from images, with `@onSurfaceLoad` and `@onSurfaceError`; `geo` and slippy tiles need a `tileUrl` (there is no default host).

No sound cue (Eva calls `playSfx("click")` on select; the port has no sfx).

MIT. See `LICENSE`.
