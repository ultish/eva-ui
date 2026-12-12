# Evangelion for Ember + daisyUI v5

Port of EVA-UI (https://www.ff.bio/ui/evangelion/, MIT, React 19 / shadcn registry) to Ember.
Reference React source (MIT, read-only): `reference/evangelion-react/` (~21k lines).

## Constraints
- Ember + Tailwind v4 + daisyUI v5. No CDN anywhere (air-gapped): fonts via @fontsource npm packages, every dep from npm.
- Full conversion of all 42 components + Sync block. Each custom component = Ember addon (v2, same shape as floating-ember / choices-ember).
- Your existing addons (choices-ember, glide-data-grid-ember, floating-ember, milkdown-ember) appear in the demo, themed Evangelion.

## What the source tells us
- Styling is plain CSS on `--eu-*` vars scoped to `.eu-shell`; three themes (original/amber, modern, mono) + original sub-variants (red, episode-bw). Not Tailwind.
- The 21 "standard" widgets (Button, Card, Dialog, Tabs, Table, Select, Switch...) ship NO source: markup lives in the docs, styling is `eu-*` classes in evangelion.css (833 lines) + evangelion-themes.css (984 lines). These map onto daisyUI classes (btn, card, modal, tabs, table, select, toggle...) — theme-only, no new addon.
- Canvas components read colours from FIELD_SKIN / HARMONICS_SKIN in theme.tsx (JS), not CSS.
- Heavy deps: Logic Flow = @xyflow/react; Topo Map = three@0.170 (4.3k lines); post-processing = vgpu + WGSL shaders (WebGPU).

## Layout (pnpm workspace, ~/Developer/eva)
| package | contents |
|---|---|
| `eva-daisyui` | CSS only: 3+ daisyUI v5 themes (`eva-original`, `eva-modern`, `eva-mono`, + red/episode-bw), extra `--eva-*` vars daisy lacks (glow, alert-lift, mint, blue, halation, telop fonts), daisyUI component overrides (btn/card/modal/tabs/table/...), bundled @fontsource fonts, integration CSS for choices/glide/floating/milkdown |
| `eva-ember` | Light custom components: AlertFlash, HexField, Emergency(+Hex), Countdown(7-seg), Meter, LevelBars, Progress variants, StatTile, StatusPlate, SegmentedControl, Waveform, Scope, PhasePlot, OffsetStrips, SyncBlock, Connectors, Area/Bar/Line charts, + theme service, sfx |
| `eva-ember-flow` | Logic Flow (port on framework-agnostic @xyflow/system) |
| `eva-ember-topo` | Topo Map + System Map (three.js isolated so apps without it don't pay) |
| `eva-ember-post` | optional WebGPU bloom/grain/vignette layer |
| `demo-app` | Vite Ember app: every component, every theme, theme switcher, plus the 4 existing addons |

## Phases (each ends verified in browser with screenshots)
1. Theme: token map -> daisyUI v5 themes, extra vars, fonts, daisyUI component restyle. Demo page of stock daisyUI components in all themes. **This decides the look; review before more.**
2. Standard widgets gaps (Accordion/Collapsible/Alert/Toast/Slider/SegmentedControl... whichever daisyUI lacks) + existing-addon theming.
3. Light custom components (list above, `eva-ember`), simplest first.
4. Charts + Sync block.
5. Flow, System Map, Topo Map.
6. Post-processing layer, sound, polish, full demo page.

## Status
- Phase 1 done 2026-12-12: eva-daisyui (3 themes, vars, bundled fonts, daisyUI overrides) + demo-app gallery of stock daisyUI components. Run: `cd demo-app && pnpm start`.
- 2026-12-13: Theme analysis done. Read docs/THEME-GUIDE.md first (rules per theme, palette, component map, fix list, open decisions D1-D6); raw analyses in docs/analysis/.
