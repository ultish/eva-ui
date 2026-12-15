# eva-ember-topo

Topology components for the Eva port. Pair with `eva-daisyui` (the `.eu-sysmap` skin lives in `eva-daisyui/src/system-map.css`).

- `EvaSystemMap`: after the show's three-computer decision screen. `@nodes`, `@links`, `@groups`, `@center`, `@plate`, `@layout` (`auto`, `triad`, `clusters`, `ring`), `@selected` / `@defaultSelected` / `@onSelect`, `@compact`, `@animate`, `@minScale`, `@ariaLabel`. Nodes are `role="button"`; Enter and Space select.
- `systemMapTriad(alert, failed)`, `systemMapKubernetes(failed)`, `systemMapFleet(failed, size)`, `systemMapFail(data, ids)`: sample data and the fail helper.
- `new SystemMapCascade(() => data, opts)`: a failure that spreads link by link. Pass `.data` to `EvaSystemMap`; `start()`, `reset()`, `running`, `done`.

No sound cue (Eva calls `playSfx("click")` on select; the port has no sfx).
