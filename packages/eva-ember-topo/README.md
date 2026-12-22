# eva-ember-topo

Topology components for the Eva port. Pair with `eva-daisyui` (the `.eu-sysmap` skin lives in `eva-daisyui/src/system-map.css`).

- `EvaSystemMap`: after the show's three-computer decision screen. `@nodes`, `@links`, `@groups`, `@center`, `@plate`, `@layout` (`auto`, `triad`, `clusters`, `ring`), `@selected` / `@defaultSelected` / `@onSelect`, `@compact`, `@animate`, `@minScale`, `@ariaLabel`. Nodes are `role="button"`; Enter and Space select.
- `systemMapTriad(alert, failed)`, `systemMapKubernetes(failed)`, `systemMapFleet(failed, size)`, `systemMapFail(data, ids)`: sample data and the fail helper.
- `new SystemMapCascade(() => data, opts)`: a failure that spreads link by link. Pass `.data` to `EvaSystemMap`; `start()`, `reset()`, `running`, `done`.
- `EvaTopoMap`: contoured terrain in three.js. `@zones` drapes up to eight zones on it, in plane space from -1 to 1. A zone is a polygon (`points`, any simple outline), a circle, or a stepped radial (`shape: 'radial'`, `sectors`), with `x`, `z`, `radius`, `tone`, `opacity` and `label`. `radiusKm` works on `custom` and `geo` surfaces. `@showZones={{false}}` hides zones and labels; `@showLabels={{false}}` hides only the labels. On a `geo` surface, markers, spikes, zone centres and polygon points can be given as `lat` and `lng`; `geoProjection(surface)` and `geoTiles(surface)` are exported for placing and for checking which DEM tiles a patch needs. `@surface` also takes `heightmap`, `geo` and `tiles` elevation, loaded from images, with `@onSurfaceLoad` and `@onSurfaceError`; `geo` and slippy tiles need a `tileUrl` (there is no default host).

No sound cue (Eva calls `playSfx("click")` on select; the port has no sfx).
