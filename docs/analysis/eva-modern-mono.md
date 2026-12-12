# EVA-UI "Modern" and "Mono" themes: design-token reference

Ground truth extracted from `/Users/jxhui/Developer/eva/reference/evangelion-react/` (MIT, React; React ignored, styling only).

Sources read:
- `styles/evangelion-themes.css` (984 lines) is the theme file. Abbreviated below as **T:line**.
- `styles/evangelion.css` (833 lines) is the Original base. Abbreviated as **O:line**.
- `theme.tsx` (canvas skins), `shell.tsx`, `fonts.ts`.
- The per-component files, only for their `[data-fui]` / `[data-theme="modern"|"mono"]` rules: connectors, meter, waveform, hex-field, area-chart, charts, alert-flash, emergency, sync, flow, system-map, topo-map.

Conventions used in this document:
- "Modern" means `.eu-shell[data-theme="modern"][data-fui]`. "Mono" means `.eu-shell[data-theme="mono"][data-fui]`.
- Mono is Modern plus a second token block (T:91-117 and T:790-795). Anything Mono does not redefine is Modern's value.
- Values are copied from source. Anything I derived is marked "(computed)".

---

## 0. How the theme is switched on

- `shell.tsx`: `EvaShell theme="original|modern|mono"` renders `<div class="eu-shell" data-theme={original ? "amber" : theme} data-fui={original ? undefined : ""} data-halation={(!postProcessing || theme==="mono") ? "off" : "on"}>`.
- So the `data-fui` attribute is present only for Modern and Mono. Everything in `evangelion-themes.css` is scoped to `.eu-shell[data-fui]`.
- Mono's overrides use `.eu-shell[data-theme="mono"]`, which has the same specificity (0,2,0) as `.eu-shell[data-fui]` and comes later in the file. That is how it wins.
- Mono turns halation off (`data-halation="off"` sets `--eu-glow:none; --eu-alert-glow:none`). Modern sets both to `none` itself anyway (T:87-88).
- Components, markup and geometry are identical in all three themes. A theme only restyles (T:11-12). The two canvases take their colours from `theme.tsx` instead of CSS.
- Specificity trick: the type rules repeat the attribute (`[data-fui][data-fui]`, `[data-fui][data-fui][data-fui]`) to beat per-component rules that load later. They do not change meaning.
- The theme switch rule (T:19-22) is NOT scoped to `data-fui`. It applies in every theme, Original included: `.eu-theme-seg .eu-seg-item { padding: 5px 9px; font-size: 11px; }`.

---

## 1. Token inventory

### 1.1 Fonts (fonts.ts and T:70-77)

| Variable | Original | Modern and Mono |
|---|---|---|
| `--eva-telop` | Barlow Condensed 500/700 | `var(--eva-geist), ui-sans-serif, system-ui` |
| `--eva-wide` | Archivo (wdth axis) | Geist (same stack) |
| `--eva-display` | League Gothic | Geist |
| `--eva-serif` | Newsreader 600/700 | Geist |
| `--eva-mono` | Share Tech Mono 400 | `var(--eva-geist-mono), ui-monospace` |
| `--eva-type` | Courier Prime 400/700 | Geist Mono (same stack) |
| `--eva-mincho` | Shippori Mincho B1 800 | **not overridden, stays Mincho** (kanji; Geist has none) |
| `--eva-geist` | defined, unused | Geist (variable font, `latin`, `display: swap`) |
| `--eva-geist-mono` | defined, unused | Geist Mono |
| `.eu-shell[data-fui]` `font-family` | (inherits `.eva-root`: `var(--eva-telop), "Barlow Condensed", sans-serif`) | `var(--eva-geist), ui-sans-serif, system-ui, sans-serif` |

Consequence: every Original rule that says `font: ... var(--eva-mono)` becomes Geist Mono in Modern/Mono with no extra rule. That covers body copy, tooltips, table cells, inputs, tabpanels and kv-rows. Every `var(--eva-telop|serif|display|wide)` becomes Geist.

### 1.2 `--fx-*` (T:31-89, mono T:91-117)

| Token | Modern | Mono | Comment in source |
|---|---|---|---|
| `--fx-ink` | `#09090b` | `#0a0a0a` | background `oklch(0.141 0.005 285.823)` |
| `--fx-white` | `#fafafa` | `#ffffff` | foreground `oklch(0.985 0 0)` |
| `--fx-grey` | `#9f9fa9` | `#9c9c9c` | muted-foreground `oklch(0.705 0.015 286.067)` |
| `--fx-grey-mid` | `#71717b` | `#5f5f5f` | ring `oklch(0.552 0.016 285.938)` |
| `--fx-grey-dim` | `#27272a` | `#262626` | (none) |
| `--fx-off` | `#1f1f23` | `#1a1a1a` | (none) |
| `--fx-plate` | `#09090b` | `#0a0a0a` | (none) |
| `--fx-yellow` (amber, live/data/accent) | `#d5b465` | `#e9e9e9` | "amber for live values" |
| `--fx-yellow-mid` | `#8a733f` | `#8a8a8a` | (none) |
| `--fx-yellow-dim` | `#372d17` | `#333333` | (none) |
| `--fx-red` (alarm) | `#e0361c` | `#ffffff` | "vermilion for alarm" |
| `--fx-red-fill` | `#7e1f10` | `#8c8c8c` | (none) |
| `--fx-frame` | `#e8441f` | `#6a6a6a` | (none) |
| `--fx-frame-mid` | `#8c2810` | `#444444` | (none) |
| `--fx-frame-dim` | `#331007` | `#232323` | (none) |
| `--fx-blue` | `#5a69c4` | `#7a7a7a` | "blue for the second series" |
| `--fx-blue-lit` | `#8f9bdc` | `#b4b4b4` | (none) |
| `--fx-card` | `#18181b` | `#171717` | card and popover `oklch(0.21 0.006 285.885)` |
| `--fx-card-2` | `#27272a` | `#212121` | muted/secondary/accent `oklch(0.274 0.006 286.033)` |
| `--fx-card-border` | `transparent` | (inherits) `transparent` | "Sera cards carry no border, no radius and no shadow" |
| `--fx-card-blur` | `none` | (inherits) `none` | |
| `--fx-line` | `rgba(255,255,255,0.10)` | `rgba(255,255,255,0.10)` | border white 10% |
| `--fx-line-2` | `rgba(255,255,255,0.15)` | `rgba(255,255,255,0.16)` | input white 15% |
| `--fx-overlay` | `#18181b` | `#171717` | popover/dialog/toast/select surface |
| `--fx-radius` | `0px` | (inherits) `0px` | radius none |
| `--fx-radius-card` | `0px` | (inherits) `0px` | |
| `--fx-shadow` | `none` | (inherits) `none` | |

Preset cited: "shadcn preset **beXRUM4I** (style **Sera**, base **Zinc**, Geist, radius **none**), dark" (T:6-7, T:27-29; also theme.tsx:11). The preset is all zinc, so the data colours (amber, vermilion, blue) are EVA-UI's own, laid on top (T:29-30).

### 1.3 `--eu-*` (T:51-88, mono T:114-116 and T:792-794)

| Token | Modern | Mono | Original (for contrast) |
|---|---|---|---|
| `--eu-bg` | `var(--fx-ink)` = `#09090b` | `#0a0a0a` | `#060405` |
| `--eu-surface` | `#0f0f12` | `#0e0e0e` | `#0b0607` |
| `--eu-surface-2` | `#18181b` | `#171717` | `#12090a` |
| `--eu-accent` | `var(--fx-yellow)` `#d5b465` | `#e9e9e9` | `#f08724` |
| `--eu-accent-ink` | `var(--fx-ink)` | `#0a0a0a` | `#060405` |
| `--eu-border` | `var(--fx-line-2)` | `rgba(255,255,255,0.16)` | `rgba(240,135,36,0.5)` |
| `--eu-border-soft` | `var(--fx-line)` | `rgba(255,255,255,0.10)` | `rgba(240,135,36,0.24)` |
| `--eu-ink` | `var(--fx-white)` | `#ffffff` | `#f4e8dc` |
| `--eu-muted` | `#9f9fa9` | `#a1a1a1` | `rgba(244,232,220,0.62)` |
| `--eu-mint` ("nominal") | `var(--fx-grey)` `#9f9fa9` | `#9c9c9c` | `#5ee39b` |
| `--eu-alert` | `var(--fx-red)` `#e0361c` | `#ffffff` | `#e31c18` |
| `--eu-alert-lift` | `var(--fx-ink)` `#09090b` | `#0a0a0a` | `#4a0700` |
| `--eu-blue` | `var(--fx-blue)` `#5a69c4` | `#b4b4b4` (T:792) | `#4c96ff` |
| `--eu-glow` | `none` | `none` | `0 0 12px rgba(240,135,36,.42)` |
| `--eu-alert-glow` | `none` | `none` | `0 0 14px rgba(227,28,24,.55)` |
| `--eu-ease-out`, `--eu-beat` | inherited unchanged (`cubic-bezier(0.23,1,0.32,1)`, `500ms`) | same | O:113-117 |

Note on cascade: `--eu-border` and the other `var()` aliases are resolved on the same element. Mono's re-declared `--fx-line-2` (0.16) therefore flows through to `--eu-border`.

### 1.4 Other tokens set by these themes

| Where | Token | Modern | Mono |
|---|---|---|---|
| `body:has(.eu-shell[data-fui])` | background-color | `#09090b` | `#0a0a0a` (T:122) |
| `::selection` (T:125-128) | background / color | `var(--fx-yellow,#d5b465)` / `#09090b` | background `#e9e9e9`, color `#09090b` (hard-coded, not mono-ised) |
| `.eu-shell[data-fui]` | `background` | `var(--fx-plate)` | `var(--fx-plate)` |
| `.eu-af` (alert flash) | `--af-ground/red/red-deep/word/rule/field/field-alert/ink` | `#09090b / #e0361c / #7a2213 / #d5b465 / #d5b465 / #e0361c / #d5b465 / #09090b` | `#0a0a0a / #d4d4d4 / #525252 / #fafafa / #a3a3a3 / #e5e5e5 / #d4d4d4 / #0a0a0a` |
| `.eu-af[data-variant=alert]` (both) | `--af-field-alert`, `--af-ink` | `var(--af-ground)`, `var(--af-word)` | same |
| `.eu-ac` (area chart) | `--ac-amber/red/blue/mint/grey` | `#d5b465 / #e0361c / #5a69c4 / #6fcf97 / #71717b` | `#f2f2f2 / #9c9c9c / #6a6a6a / #c4c4c4 / #5f5f5f` |
| `.eu-ac` | `--ac-fill`, `--ac-line-w`, `--ac-glow` | `0.4`, `2px`, `none` | `0.3`, `2px`, `none` |
| `.eu-ac` | `--ac-card/border/grid/tick/ink/muted/tip` | `#18181b / rgba(255,255,255,.1) / rgba(255,255,255,.08) / #9f9fa9 / #fafafa / #9f9fa9 / #09090b` | `#171717 / rgba(255,255,255,.1) / rgba(255,255,255,.08) / #9c9c9c / #ffffff / #9c9c9c / #0a0a0a` |
| `.eu-ac` | padding, gap | `24px`, `14px` | `24px`, `14px` |
| `.eu-wf` (waveform) | `--wf-card/border/ink/muted/accent/alert` | `#18181b / rgba(255,255,255,.1) / #fafafa / #9f9fa9 / #d5b465 / #e0361c` | `#171717 / rgba(255,255,255,.1) / #ffffff / #9c9c9c / #f2f2f2 / #ffffff` |
| `.eu-mtr` (meter) | `--mtr-mint/amber/red/grey` | `var(--fx-yellow)` / `color-mix(in srgb, var(--fx-yellow) 50%, var(--fx-red))` / `var(--fx-red)` / `var(--fx-grey-mid)` | `#9c9c9c / #c8c8c8 / #ffffff / #4a4a4a` |
| `.eu-tm` (topo map) | `--tm-bg/border/border-soft/accent/ink/muted/mint/blue/yellow/red` | `#121215 / rgba(255,255,255,.14) / rgba(255,255,255,.08) / #d5b465 / #f4f4f5 / rgba(244,244,245,.56) / #98a6f0 / #6e7ee0 / #e8c44a / #e84125` | `#121212 / rgba(255,255,255,.18) / rgba(255,255,255,.1) / #f4f4f5 / #f4f4f5 / rgba(244,244,245,.56) / #d4d4d4 / #e5e5e5 / #dcdcdc / #ffffff` |
| `.eu-sync`, `.eu-sync-part` | `--sy-frame/frame-soft/grid/ink/muted/bg/ref/lock/drift/out/out-ink/mint/band/band-edge/label/num/mono` | `fx-grey / fx-line-2 / fx-line / fx-white / fx-grey / fx-card / fx-blue-lit / fx-yellow-mid / fx-yellow / fx-red / fx-ink / fx-grey / fx-off / fx-grey-mid / wide / geist / geist-mono` | adds `--sy-ref:#8a8a8a; --sy-lock:#5f5f5f; --sy-drift:#b4b4b4; --sy-out:#ffffff; --sy-out-ink:#0a0a0a` |
| `.eu-cb` (connector board) | `--cb-on/on-edge/on-core/off/off-edge/off-core/tab/trace/trace-red/text/plate` | `color-mix(in srgb, fx-grey-mid 62%, fx-ink)` / `fx-grey` / `transparent` / `fx-red-fill` / `fx-red` / `fx-yellow` / `fx-grey` / `fx-yellow-mid` / `fx-red` / `fx-yellow-mid` / `fx-ink` | same vars, so on = about `#3f3f3f` (computed); off-edge `#fff`; off-core `#e9e9e9` |
| `.eu-flow` | `--eu-flow-face`, `--eu-flow-strike` | `var(--eva-wide),"Archivo",sans-serif`, `var(--fx-white)` | same |
| `.eu-countdown-chassis` | `--cd-col/dim/beam` | `fx-red / fx-grey-dim / linear-gradient(90deg, fx-red, transparent)`; `[data-power=external]` col `fx-yellow`, beam yellow to transparent | red becomes `#fff`, external `#e9e9e9` |
| `.eu-sysmap` | `--sm-select` | `var(--fx-white)` | same |

---

## 2. Design philosophy, in the source's own words

Quotes are verbatim.

- "the shadcn preset beXRUM4I (style Sera, zinc, Geist, radius none), dark, for surfaces and type. Data keeps its colour: amber live values, red alarm, a blue second series." (T:6-8)
- "mono: the same in pure greys, no hue, no glow." (T:9) / "Mono carries no hue at all: the second series and the alarm are told apart by weight" (T:790) / "Mono has no red: a column past a threshold gets brighter instead" (charts.css). Sync: "Escalation reads as brightness and weight: dim lock, light drift, white out; the reference a mid-grey heavy line."
- "A theme only restyles. Every component keeps its markup, geometry and drawing." (T:11)
- "Sera cards: a solid surface one step up from the page, square, with no border and no shadow. Instruments inside a card sit straight on it." (T:251-253)
- "a card inside a card is one step lighter, never a second frame" (T:287)
- "the dashboard has no frame, and an instrument inside a card carries no box of its own" (T:295)
- "head strips: no slab and no rule, just a tracked title" (T:302)
- "**Nothing is a solid slab.** The live state is yellow type over a hairline; danger is a red outline on dark red glass." (T:352-354). Note the contradiction: the same section then makes secondary buttons and the primary button solid slabs. See section 9.
- "Sera's 40px uppercase blocks. Default is secondary, primary is the light block, nominal is the outline, emergency is destructive." (T:388-389)
- "badges: Sera's are bare uppercase text, coloured by state" (T:421)
- "the selected item is type over a hairline" (T:442)
- "Sera fields are a single underline" (T:565)
- "Geist throughout, set the way the Sera style sets it: uppercase tracked labels, buttons and card titles, 14px names, semibold readouts. Kanji stays in Mincho, since Geist has no kanji." (T:131-134)
- "show-specific cards keep their composition, drawn thin" (T:600)
- Instruments: "countdown: black glass, the numerals, hairline lamps"; "meters: the same cells in outline, and hairline bars"; "triad: the same notched plate as dark glass, outlined in the vote's colour".
- "hazard bands keep their diagonal stripes, drawn as a thin hatch" (T:574)
- "Geist needs more room than the condensed face it replaces" (T:759). Fit-and-finish adjusts for the wider face.
- "selected and lit states: an outline at half strength, never a full-strength frame" (T:884)
- Breath: "The original packs its panels edge to edge. These themes open the gaps and the padding so each card stands alone on the black." (T:808-810)
- Connectors: "every slab becomes a slim outlined link with a round node at its middle, seated links are grey, severed links are red with a yellow core, traces are faint hairlines and the labels are small wide caps. Geometry, positions and the sweep are the original's; only paint, line weight and radius change." (connectors.css:408-415)
- Emergency wall: "the same wall, drawn thin. Mostly black, every tile a hairline with a faint wash, a few tiles filled deeper, wide thin type, almost no glow. Only --fx-* tokens, so mono comes for free."
- Slider thumb comment: "a solid tab with a dark core line: an outlined box at this size read as a missing-glyph box" (T:551-552).

Distilled rules:
1. Surfaces are flat zinc/neutral steps (page, then card, then card-2). Elevation is a tone step, never a border or a shadow.
2. Square corners everywhere (`--fx-radius: 0`). The only radii are chart chips (6px), 2px legend swatches, 999px connector capsules, and round connector nodes.
3. Hairlines are white at 10% (structure) and 15% (controls). No coloured frames, no 2px frames.
4. Selected or live means yellow type (or white type) plus a hairline or inset underline. It never means a filled accent slab, except the primary button, the switch-on state and the slider.
5. Type is Geist, 11-12px uppercase with 0.05-0.1em tracking for labels, 14px sentence case for names, 18px semibold uppercase for titles, 30px semibold tabular for readouts.
6. Hue appears only as data (amber, vermilion, blue). Mono removes even that.
7. No glow, no text-shadow, no `box-shadow` except the overlay shadow on floating surfaces.
8. Instruments are drawn in outline or hairline (1px strokes, hatched stripes at 1px/7px).
9. Whitespace opens up: 24-56px gaps, 28-32px card padding.

---

## 3. Section by section

### 3.0 Chrome, docs shell (T:258-274, T:338-349)

| Selector | Modern | Mono differs |
|---|---|---|
| `.eu-shell[data-fui]` | `background: var(--fx-plate)` | `#0a0a0a` |
| `.eu-topbar` | `border-bottom: 1px solid var(--fx-line); box-shadow: none` | same |
| `.eu-sidebar` | `border-right: 1px solid var(--fx-line); background: transparent`; at `max-width:1023px` `background: var(--fx-plate)` | same |
| `.eu-layout` | `border-inline-color: transparent` | same |
| `.eu-side-item[data-active=true]` | border/bg transparent, `color: var(--fx-yellow)`, `box-shadow: inset 2px 0 0 var(--fx-yellow)` | yellow = `#e9e9e9` |
| `.eu-top-nav-btn[data-active=true]` | transparent, yellow text, `inset 0 -1px 0 var(--fx-yellow)` | same |
| `.eu-mode-opt[data-active=true]` | transparent, yellow text, `inset 0 -1px 0 var(--fx-yellow)` | same |
| `.eu-preview-stage` | `background: transparent`, padding `56px 32px` | same |
| `.eu-code-stage`, `.eu-variant-code` | `background: var(--fx-ink)` | `#0a0a0a` |
| `.eu-showcase-dot` | `5px x 5px`, `background: var(--fx-yellow)`, no shadow | same |
| `.eu-dash-harmonics` | `border-bottom-width: 1px` | same |
| `.eu-crumb-btn` | `font: 600 9px/1 var(--eva-wide)` (Geist), `letter-spacing: .03em`, uppercase, `color: var(--fx-yellow-mid)`; hover `color: var(--fx-yellow)` | same |
| `.eu-kpi-top > span:first-child` | `white-space: nowrap` | same |
| `.eu-kpi-top .eu-badge` | `letter-spacing: .03em; padding-inline: 6px` | same |

### 3.1 Palette (T:24-128)

See tables 1.2 to 1.4. Summary:
- Page `#09090b`, card `#18181b`, card-2 `#27272a`, overlay `#18181b`.
- Text `#fafafa`, muted `#9f9fa9`.
- Amber `#d5b465` is the single accent. Vermilion `#e0361c` is the alarm. Blue `#5a69c4` is the second series.
- **Mono delta:** every colour is neutral and red is white. Surfaces are `#0a0a0a / #171717 / #212121`, ink is pure `#fff`, accent is `#e9e9e9`.

### 3.2 Type (T:130-248)

Group A, "label" class (T:136-151). Applies `font-family: Geist; font-size: 11px; font-weight: 500; font-stretch: normal; letter-spacing: 0.05em; text-transform: uppercase`. Members: `.eu-top-nav-btn, .eu-mobile-menu-btn, .eu-showcase-chrome, .eu-kpi-top, .eu-dash-card-title, .eu-inline-switch, .eu-side-section, .eu-panel-head, .eu-doc-tab, .eu-alert-title, .eu-badge, .eu-btn, .eu-ep-sub, .eu-cd-en, .eu-cd-lamp, .eu-cd-power-box small, .eu-cd-mid-plate small, .eu-ctrl-lbl, .eu-field-label, .eu-life-head, .eu-life-lbl, .eu-seg-item, .eu-tab, .eu-table th, .eu-toggle, .eu-search-title, .eu-atf-headline, .eu-atf-subline, .eu-pop-title, .eu-mono-label, .eu-theme-trigger, .eu-install-head, .eu-section-h, .eu-toc-head, .eu-toast-msg, .eu-chamber-verdict`. Specificity is low (`:where`), so later rules refine it.

Refinements:
- `.eu-btn, .eu-seg-item, .eu-tab, .eu-doc-tab, .eu-toggle`: `12px / 600 / .05em`.
- `.eu-btn`: `letter-spacing: .1em`.
- `.eu-badge`: `10px / 600 / .1em`.
- `.eu-cd-lamp, .eu-cd-mid-plate small`: `8px`.

Group B, "name" class (T:168-178). Applies `Geist 14px / 400 / letter-spacing 0 / text-transform none`. Members: `.eu-side-item, .eu-acc-trigger, .eu-check-label, .eu-coll-title, .eu-select-trigger, .eu-select-item, .eu-search-row, .eu-dir-name, .eu-dialog-title, .eu-chamber-name`. `.eu-dir-name` is repeated at 14px.
- `.eu-dialog-title, .eu-chamber-name`: `18px / 600 / .05em / uppercase`.

Readouts (T:189-196): `.eu-kpi-val, .eu-doc-title, .eu-atf-unit, .eu-sample-sans` are `Geist, 600, letter-spacing 0, tabular-nums, no text-shadow`.
- `.eu-doc-title`: `.05em` uppercase.
- `.eu-kpi-val`: `30px`.
- `.eu-kpi-val[data-tone=blue]`: `color: var(--fx-blue-lit)`.

Other type rules:
- `.eu-brand-name`: `600 14px/1 Geist; .05em; text-shadow none`.
- `.eu-brand-jp`: `16px` (Mincho).
- `.eu-hero-ep`: `500 12px/1 Geist; .02em; color muted`.
- `.eu-hero-jp`: `color var(--fx-red)`, no shadow (Mono: `#fff`).
- `.eu-hero-en`: `600 clamp(24px,3vw,36px)/1 Geist; .05em; color white`.
- `.eu-dash-jp, .eu-kpi-jp, .eu-doc-jp, .eu-dir-jp`: `color muted`, no shadow.
- `.eu-sample-mincho`: `color var(--fx-red)`.
- `.eu-sample-sans`: `color white`.
- `.eu-sample-serif`: `500 14px/1 Geist; letter-spacing 0; transform none; white`.
- `.eu-sample-outline`: `600 48px/.9 Geist Mono; letter-spacing -.02em; white; -webkit-text-stroke: 0` (the outline numeral is solid in these themes).

Everything else keeps its original `font:` shorthand but with remapped families. Examples: `.eu-acc-panel 400 12.5px/1.55`, `.eu-input 400 13px/1.4`, `.eu-tooltip 400 11.5px/1.4`, `.eu-table 400 12.5px/1.4`, `.eu-alert-desc 400 12px/1.45`, `.eu-dialog-desc 400 12.5px/1.55`. All of these are Geist Mono.

Mono delta: none structurally (fonts identical). Only colours differ.

### 3.3 Cards (T:250-349)

- Card set (T:275-286): `.eu-dash-bar, .eu-kpi-card, .eu-dash-card, .eu-hero-card, .eu-panel, .eu-doc-header, .eu-doc-tabs, .eu-install-box, .eu-accordion, .eu-collapsible, .eu-tabs, .eu-countdown-chassis, .eu-life-box, .eu-harmonics-frame, .eu-table-wrap` get `border: 1px solid transparent; border-radius: 0; background: var(--fx-card); box-shadow: none; backdrop-filter: none`. Modern fill is `#18181b`. **Mono fill is `#171717`.**
- Nested (T:288-294): `.eu-panel, .eu-doc-tabs, .eu-dash-card` containing `.eu-install-box, .eu-accordion, .eu-collapsible, .eu-tabs` get `background: var(--fx-card-2)` and `border-radius: max(0px, calc(var(--fx-radius-card) - 4px))`, which is 0. Modern `#27272a`, **Mono `#212121`**.
- Frameless (T:296-301): `.eu-showcase-frame, .eu-dash`, and `.eu-harmonics-frame, .eu-life-box, .eu-table-wrap` inside `.eu-dash-card`, get transparent border and background and no shadow.
- Head strips (T:303-312): `.eu-showcase-chrome, .eu-dash-card-head, .eu-panel-head, .eu-doc-tabs-bar, .eu-tablist` get `background: transparent; border-bottom: 1px solid transparent`. `.eu-doc-tabs-bar, .eu-tablist` get `border-bottom-color: var(--fx-line)`. The first three get `color: var(--fx-white)`.
- `.eu-dash-card-title, .eu-panel-head`: `18px / 600 / line-height 28px / .05em / color white`.
- `.eu-showcase-chrome-right`: `color: var(--eu-muted)`.

### 3.4 Controls (T:351-608)

Generic frame (T:356-367). Members: `.eu-copy-btn, .eu-alert, .eu-badge, .eu-btn, .eu-check-row, .eu-radio-row, .eu-check-box, .eu-radio-btn, .eu-cd-power-box, .eu-input-group, .eu-input, .eu-textarea, .eu-prog-track, .eu-popover, .eu-tooltip, .eu-seg, .eu-select-trigger, .eu-select-content, .eu-switch-row, .eu-switch, .eu-toast, .eu-toggle, .eu-dialog, .eu-search-trigger, .eu-kbd, .eu-count-pill, .eu-mobile-menu-btn, .eu-episode-card, .eu-monolith-card`. They all get `border-width: 1px; border-color: var(--fx-line-2); border-radius: 0; box-shadow: none`.
- Original border widths of 1.5 to 2.5px all become 1px.
- Individual rules then reset the colours.

Overlays (T:368-373). `.eu-popover, .eu-tooltip, .eu-select-content, .eu-dialog, .eu-toast`:
- `border-color: var(--fx-line)`.
- `border-radius: max(0px, calc(var(--fx-radius-card) - 4px))` (0).
- `background: var(--fx-overlay)`.
- `box-shadow: 0 16px 48px rgba(0,0,0,0.75)`. This is the only shadow in the theme.

Emergency tint (T:374-379), on `dialog / toast / alert [data-variant=emergency]`:
- `border-color: color-mix(in srgb, var(--fx-red) 32%, transparent)`.
- `background: color-mix(in srgb, var(--fx-red-fill) 16%, var(--fx-overlay))`.
- Mono result: white at 32% border, `#8c8c8c` at 16% over `#171717`.

Alert (T:380-386): `border-color: transparent; background: var(--fx-card)`. `.eu-alert-rail { width: 2px }` (the rail was filling the 10px grid column in Original).

Buttons (T:388-419), detailed in section 4.

Badges (T:421-440), Seg/Tabs/Toggle (T:442-491), Select (T:493-505), Check/Radio/Switch (T:507-538), Slider (T:540-559), Inputs (T:561-572), Hazard (T:574-581), Table (T:583-591), Accordion (T:593-598), Show cards (T:600-608). All detailed in section 4.

### 3.5 Instruments (T:610-754)

**Countdown (`.eu-countdown-chassis`):**
- Tokens: see 1.4.
- `.eu-cd-beam-top`: `height: 1px; opacity: .7`, later overridden to `opacity: .5` (T:888-890).
- `.eu-7seg-off { fill: var(--fx-off) }` (Modern `#1f1f23`, Mono `#1a1a1a`).
- `.eu-7seg-on { fill: var(--cd-col, var(--fx-red)) }`.
- `.eu-cd-lamps`: `padding: 6px 0 0; background: none; border-top: 1px solid var(--fx-line)`.
- `.eu-cd-lamp`: `background: transparent; color: var(--fx-yellow-mid)`; `8px` (group A override).
- `.eu-cd-lamp-bar`: `height: 2px; background: var(--fx-grey-dim)`.
- Selected lamp: `color: var(--cd-col)`, bar `background: var(--cd-col)`.
- `.eu-cd-power-box`: `background: transparent; border-color: var(--fx-grey-dim); color: var(--fx-grey-mid)`; `strong { font-size: 22px; line-height: 1 }` (Mincho); `> span { gap: 7px }`.
- `[data-lit=true]`: `border-color: color-mix(in srgb, var(--cd-col) 45%, transparent)` (T:885, the later rule wins over T:664's full-strength colour); `color: var(--cd-col)`.
- `.eu-cd-stripes`: `repeating-linear-gradient(-48deg, var(--cd-col) 0 1px, transparent 1px 7px); opacity: 0`, lit `0.6`.
- `.eu-cd-mid-plate`: `border-color: var(--fx-line); color: var(--fx-yellow-mid); gap: 5px; padding: 7px 8px`; `strong { font-size: 12px }`.
- `.eu-cd-grid`: `gap: 20px; padding: 28px 32px`.
- Mono delta: `--cd-col` is `#fff` (power-box lit, 7seg on, lamp selected). External power is `#e9e9e9`.

**Meters:**
- `.eu-life-seg`: `border: 1px solid var(--fx-grey-dim); background: transparent`.
- Lit: `border-color: var(--fx-blue); background: color-mix(in srgb, var(--fx-blue) 42%, transparent)`. Odd children use `--fx-blue-lit` at 38%.
- Bad-lit: `border-color: var(--fx-red); background: linear-gradient(var(--fx-yellow),var(--fx-yellow)) center/60% 1px no-repeat, var(--fx-red-fill)`.
- `.eu-safety-line`: `height: 0; background: none; border-top: 1px dashed var(--fx-white); box-shadow: none; opacity: .7`.
- `.eu-prog-track`: `height: 5px; border: 0; background: repeating-linear-gradient(90deg, var(--fx-yellow-dim) 0 1px, transparent 1px 10px) bottom / 100% 2px no-repeat; overflow: visible`.
- `.eu-prog-fill { height: 3px }`.
- `.eu-prog-mint { background: var(--fx-yellow) }`; `.eu-prog-alert { background: var(--fx-red) }`.
- `.eu-mtr` (meter.css): sm track `4px` (fill `2px`), lg track `10px` (fill `8px`); marks `1px` white at `.55`; ticks `var(--fx-grey-mid)`; cells height `8px` (sm `4px`, lg `14px`); cell `border: 1px solid var(--fx-grey-dim); background: transparent`; lit cell `border-color: var(--mtr-c); background: color-mix(in srgb, var(--mtr-c) 45%, transparent)`; box padding `16px 20px 18px`.
- Mono delta: the lit-cell blue is a grey (`#7a7a7a` / `#b4b4b4`), the bad cell is `#fff` border on `#8c8c8c`, and `--mtr-*` are explicit greys.

**Triad (`.eu-triad-mini, .eu-chamber-card`)**, notched plate drawn as glass inside a line-coloured plate:
- `position: relative; isolation: isolate; border-color: transparent; background: color-mix(in srgb, var(--fx-yellow) 34%, var(--fx-ink)); color: var(--fx-yellow)`.
- `::before`: `inset: -1px; z-index: -1; background: var(--fx-ink)` (later `var(--fx-overlay)` at T:891-893); `clip-path: polygon(0 0,100% 0,100% 78%,84% 100%,16% 100%,0 78%)`. Chamber card: `inset: -1.5px` with an `80%` notch.
- Because the original border (2.5px) is only recoloured, the visible outline is roughly 1.5px (triad-mini: border width as original, minus the 1px inset) (computed).
- `[data-vote=rejected]`: `background: color-mix(in srgb, var(--fx-red) 50%, var(--fx-ink)); color: var(--fx-red)`; `::before { background: color-mix(in srgb, var(--fx-red-fill) 30%, var(--fx-ink)) }`. Note: the later rule at T:891 sets `::before` to overlay with equal specificity. The rejected `::before` has higher specificity (extra attribute), so the rejected tint wins.
- `[data-vote=deliberating]`: `background: color-mix(in srgb, var(--fx-blue) 50%, var(--fx-ink)); color: var(--fx-blue-lit)`.
- Mono delta: yellow `#e9e9e9`, rejected `#fff`, deliberating `#b4b4b4`/`#7a7a7a`.

**A.T. Field / hex-field (`.eu-atf-*`, hex-field.css:205-268):**
- `.eu-atf`: `border: 0; background: transparent`.
- `.eu-atf-band`: `border-block: 1px solid var(--fx-line-2); background: repeating-linear-gradient(-62deg, var(--fx-yellow-mid) 0 1px, transparent 1px 10px)`.
- `.eu-atf-nameplate`: `background: var(--fx-card); border-inline: 1px solid var(--fx-line-2)`; span `14px`, `color var(--fx-yellow)`.
- `.eu-atf-plate-outer`: `border: 1px solid var(--fx-line-2); background: color-mix(in srgb, var(--fx-card-2) 92%, transparent)`.
- `.eu-atf-plate-inner`: `border: 1px solid transparent; color: var(--fx-yellow-mid)`.
- `.eu-atf-unit`: `clamp(22px,3vw,30px)`, yellow.
- `.eu-atf-headline`: `9px`, white, `margin-top: 6px`.
- `.eu-atf-subline`: `8px`, `white-space: normal`.
- `.eu-atf-rule`: `height: 1px; background: var(--fx-line-2)`.
- `.eu-atf-spread`: yellow.
- `.eu-atf-tag, .eu-atf-alarm`: `border-color/outline-color: var(--fx-yellow-mid); background: color-mix(in srgb, var(--fx-card) 78%, transparent)`.
- All text-shadows and box-shadows are none.

**Other instruments with fui rules:** waveform (`.eu-wf`), area chart (`.eu-ac`), bar and line charts (`.eu-bc, .eu-lc`), alert-flash (`.eu-af`), emergency wall (`.eu-emg`), sync (`.eu-sync`), flow (`.eu-flow`), system-map (`.eu-sysmap`), topo-map (`.eu-tm`). Their token values are in 1.4. Highlights:
- **Charts:** chips are `border: 1px solid var(--ac-border); border-radius: 6px; padding: 3px 8px; font: 500 11.5px/1.2 Geist`. Titles `600 18px/1.2 .05em`. Description `400 13px/1.35`. Bars animate `eu-bc-grow 600ms cubic-bezier(.23,1,.32,1)`. Lines are `stroke-width: 2` with `2px` dots ringed in the card colour. Limit line dashed `4 4`, `1px`, red at `.9`. Y-labels `500 10.5px Geist Mono`. Alarm chips: `border: 1px solid color-mix(var(--ac-red) 45%, transparent); background: color-mix(var(--ac-red) 14%, var(--ac-card))`.
  - Mono bar tones: mint `#6f6f6f`, blue `#474747`, warn `#c8c8c8`, alert `#ffffff`.
- **Waveform:** `padding: 20px 24px 16px; gap: 14px; border-width: 1px; radius 0`; title `600 18px/1.2 .05em`; readout radius `max(0, card-radius - 6px)`; legend swatch radius `2px`. Mono alert readout `border-width: 2px`.
- **Emergency wall (T-independent, emergency.css:275-389):**
  - Backdrop `#000`; wall `var(--fx-ink)`; glow `radial-gradient(ellipse 65% 70% at 50% 48%, color-mix(var(--fx-red-fill) 22%, transparent), transparent 75%)`.
  - Hex plate: `fill: color-mix(var(--fx-red-fill) 18%, transparent); stroke: var(--fx-red); stroke-width: 1px; stroke-opacity: .7`. Lit plate: fill 72%, stroke opacity 1.
  - Hex word: `24px`, weight 400, red (lit: white).
  - Title `600 13px/1 Geist; .03em; red`. Code `300 11px; grey`. Message `300 12px; white`. JP `18px; red`. CRT vignette `rgba(0,0,0,.5)`.
- **Sync:** see 1.4. Title `600 13px/1 .12em`; plate `500 10px/1 .12em`; readout number `600 30px/1.05 .-02em`; strokes `1px` (ref `2px`; drift `1.2`; out `1.4`). Mono: ref `2.6`, out `1.8`, hist-out `2`, out strip stroke `#8a8a8a`.
- **Flow:** Geist at 5.5 to 10px; edges `0.8 / 1 / 1.3` (breach `1.2` / `1.8`) in `--fx-grey-mid`/`--fx-red`; packets `2` or `3`; cells `--fx-off` with `inset 0 0 0 1px --fx-grey-dim`; breach cell `--fx-red-fill` with `inset 0 0 0 1px --fx-red, inset 3px 0 0 --fx-yellow`; controls buttons `border 1px --fx-line-2; background --fx-card-2; color --fx-grey`, hover `--fx-grey-dim` / white.
- **System map:** text at `calc(var(--fs,12) * .84px)`; groups dashed `3 4` in `--fx-line-2`; slab `fill --fx-card-2; stroke --fx-line-2; 1px`; warn `--fx-yellow-dim`/`--fx-yellow`; fail `--fx-red-fill`/`--fx-red`; idle `--fx-card`/`--fx-blue`; offline `--fx-ink`/`--fx-grey-dim` dashed `4 3`; selected `stroke --fx-white; 2px`.
  - Mono: failed slab, severed bar and reject verdict are `fill #cfcfcf; stroke #ffffff` with `#0a0a0a` text (inverted plate); breach overlay `#0a0a0a` at `.55`.
- **Topo map:** Modern is a dark zinc CAD surface (hairlines, Geist/Geist Mono). Mono has inverted white tag: `.eu-tm-callout-tag { background:#fff; color:#121212 }`; pressed view button `#f4f4f5` on `#121212`; badge `border rgba(255,255,255,.32); bg rgba(255,255,255,.08)`.

### 3.6 Fit and finish (T:756-805)

- Geist needs more room: see countdown spacing above.
- `.eu-kpi-top` nowrap and badge padding (section 3.0).
- `.eu-crumb-btn` face (3.0).
- Mono token block T:790-795: `--eu-blue: #b4b4b4; --eu-glow: none; --eu-alert-glow: none; .eu-hero-jp text-shadow none`.
- `.eu-kpi-val[data-tone=blue]` colour (3.2).
- Focus ring, all themes with `data-fui`: `:is(button, a, input, textarea):focus-visible { outline: 1px solid var(--fx-yellow); outline-offset: 2px }`. Original is `2px solid var(--eu-ink)`, offset `2px`. Connector bar: `outline: 1px solid var(--fx-yellow); outline-offset: 1px`.
- Mono neutralisations: `.eu-ep-sub { color: rgba(242,242,242,.7); border-top-color: rgba(242,242,242,.35) }`, `.eu-mono-top { color: rgba(228,228,228,.6) }` (T:961-968). Modern keeps the Original's `rgba(244,241,234,.7/.35)` and `rgba(230,228,222,.6)`.

### 3.7 Breath, spacing (T:807-984)

| Selector | Modern and Mono |
|---|---|
| `.eu-home-main` | `gap: 56px; padding-block: 56px 80px` |
| `.eu-overview` | `gap: 48px` |
| `.eu-main` | `gap: 32px; padding: 40px 44px 72px` |
| `.eu-doc-view` | `gap: 28px` |
| `.eu-showcase-chrome` | `padding: 0 4px 22px` |
| `.eu-dash` | `--dash-gap: 24px; padding: 0` |
| `.eu-dash-card-body.eu-stack-md` | `gap: 28px` |
| `.eu-kpi-card` | `gap: 14px; padding: 28px 32px` |
| `.eu-dash-bar` | `padding: 20px 32px` |
| `.eu-dash-card-head, .eu-panel-head` | `padding: 32px 32px 6px` |
| `.eu-dash-card-body, .eu-dash-controls, .eu-dash-atf-wrap` | `padding: 20px 32px 32px` |
| `.eu-dash-controls` | `gap: 18px` |
| `.eu-dash-card .eu-life-box` | `padding: 20px 32px 32px` |
| `.eu-dash-card .eu-table th/td:first-child` | `padding-left: 32px` |
| `.eu-dash-card .eu-table th/td:last-child` | `padding-right: 32px` |
| `.eu-cd-grid` | `gap: 20px; padding: 28px 32px` |
| `.eu-doc-header` | `padding: 28px 32px` |
| `.eu-preview-stage` | `padding: 56px 32px` |
| `.eu-install-box` | `padding: 20px 32px 32px` |
| `.eu-type-cell` | `padding: 26px 28px` |
| `.eu-dir-card` | `padding: 20px 24px` |
| `.eu-hero-actions` | `gap: 14px` |
| `.eu-dash-sysmap` | `padding: 12px 32px 24px` |
| `.eu-mtr-box.eu-life-box` | `padding: 16px 20px 18px` |
| `.eu-ac` | `padding: 24px; gap: 14px` |

At `max-width: 600px`:
- `.eu-main`: `gap 20px; padding 16px 12px 48px`.
- `.eu-home-main`: `gap 32px; padding-block 24px 48px`.
- `.eu-doc-header, .eu-cd-grid, .eu-kpi-card`: `padding 20px 18px`.
- `.eu-preview-stage`: `28px 14px`.
- `.eu-dash-bar`: `16px 18px`.
- Head: `20px 18px 4px`.
- Body etc.: `16px 18px 20px`.
- Table edge padding: `18px`.
- `.eu-type-cell, .eu-dir-card`: `16px 18px`.

Mono: identical spacing.

### 3.8 Connector board (connectors.css:408-552)

This is "section 8" named in the themes.css header. It lives in `evangelion-connectors.css`, not in `evangelion-themes.css`.
- Tokens: see 1.4. Seated links are grey, severed links are red fill/edge with a yellow core.
- `.eu-cb-wrap`: `background: transparent; scrollbar-color: var(--fx-line-2) transparent`.
- `.eu-cb-trace`: `stroke-width: 1px; opacity: .45`. Red: `1px; opacity .8`.
- `.eu-cb-node`: `fill: var(--fx-yellow); opacity: .7`.
- `.eu-cb-tx`: `600 0.72cqw/1 var(--eva-wide)` (Geist), `letter-spacing: .03em`. Note/vert kinds: `0.6cqw`, opacity `.75`. Num kind: `1.15cqw`, weight 500, colour white.
- `.eu-cb-bar`: transparent. `::before` is the capsule: `inset: 34% 0.1cqw; border: 1px solid var(--cb-edge); border-radius: 999px; background: var(--cb-fill)`. `::after` is the core: `inset: 45% 24%; border-radius: 999px; background: var(--cb-core)`.
- `.eu-cb-tab` is a round node: `1.1cqw` square at the centre, `border: 1px solid var(--cb-edge); border-radius: 50%; background: radial-gradient(circle, var(--cb-edge) 0 24%, var(--fx-ink) 30%)`.
- Coupling variant: `::before/::after` removed. `.eu-cb-half { top: 34%; bottom: 34%; border: 1px solid var(--cb-edge) }`. Plug `border-right: 0; radius 999px 0 0 999px`, with a `::after` tip `0.6cqw` wide, `top 30%`, `height 40%`. Socket `border-left: 0; radius 0 999px 999px 0`. The tab is at `left: calc(100% - 0.55cqw)`. `.eu-cb-latch`: `top 10%; height 80%; width 1px`.
- `.eu-cb-plate`: `height: 1.5cqw; margin-top: .55cqw; border: 1px solid var(--fx-white); border-radius: 999px; overflow: hidden`. Text `600 .72cqw/1`, `.03em`, white.
- `.eu-cb-hz`: `flex-basis: .9cqw; background: repeating-linear-gradient(-45deg, var(--fx-grey-mid) 0 1px, transparent 1px .25cqw)`.
- Mono delta: no rules of its own. The `--cb-*` vars follow the fx tokens. Seated about `#3f3f3f` fill with `#9c9c9c` edge; severed `#8c8c8c` fill with `#fff` edge and `#e9e9e9` core.

---

## 4. Per-component table (standard widgets)

Reading guide: "Modern" lists the value. "Mono" only lists what differs from Modern, otherwise "same" (all fx tokens swap to Mono's values per 1.2). Selectors are `.eu-shell[data-fui] ...`, abbreviated.

### Accordion (`.eu-accordion`)

| Property | Original | Modern | Mono |
|---|---|---|---|
| Container | `border 2px solid --eu-border; bg --eu-surface; max-width 540px` | `border 1px solid transparent; bg #18181b; radius 0` (T:275-286). Nested in panel/dash-card/doc-tabs: bg `#27272a` | bg `#171717`; nested `#212121` |
| Item divider | `1px solid --eu-border-soft` | same (soft = `rgba(255,255,255,.1)`) | same |
| Trigger | `700 16px/1.1 telop; .05em; uppercase; padding 12px 14px` | `Geist 400 14px; no tracking; no uppercase`; padding unchanged | same |
| Trigger number `.eu-acc-num` | accent | `var(--eu-accent)` = `#d5b465` | `#e9e9e9` |
| Expanded `[aria-expanded=true]` | `bg --eu-surface-2; color accent` | `bg transparent; color var(--fx-yellow); box-shadow inset 2px 0 0 var(--fx-yellow)` (T:594-598) | yellow `#e9e9e9` |
| Panel | `400 12.5px/1.55 mono; muted; border-top soft; padding 12px 14px 14px 52px` | font Geist Mono; rest unchanged | same |
| Pressed | `scale .97 / .99` for trigger (`.99`) | same (not overridden) | same |

### Alert (`.eu-alert`)

| Property | Original | Modern | Mono |
|---|---|---|---|
| Frame | `border 2px solid --eu-accent; bg --eu-surface` | `border 1px solid transparent; bg var(--fx-card)` (T:380-383) | bg `#171717` |
| Nominal | border `--eu-mint` | border stays transparent (specificity), rail `--eu-mint` = `#9f9fa9` | rail `#9c9c9c` |
| Emergency | `border --eu-alert; glow; grid 22px 1fr` | `border-color red 32%; bg red-fill 16% over overlay` | border white 32%; bg `#8c8c8c` 16% over `#171717` |
| Rail | `grid col 10px; bg accent` | `width: 2px` (T:384-386), `bg yellow` | `#e9e9e9` |
| Hazard strip | `repeating -45deg red 0 8px, #060405 8px 16px` | `repeating-linear-gradient(-45deg, var(--fx-red) 0 1px, transparent 1px 7px); opacity .85` | white hatch |
| Title | `700 15px/1 telop; .06em; accent` | 11px / 500 / `.05em` / uppercase Geist (group A). Colour: accent (default), mint grey (nominal), red (emergency) | accent `#e9e9e9`; mint `#9c9c9c`; emergency `#fff` |
| Description | `400 12px/1.45 mono; muted` | Geist Mono 12px/1.45, muted `#9f9fa9` | `#a1a1a1` |
| Kanji `.eu-alert-jp` | `800 18px Mincho; scaleX(.76)` | unchanged | same |

### Badge (`.eu-badge`)

| Property | Original | Modern | Mono |
|---|---|---|---|
| Box | `padding 4px 8px; border 1.5px solid accent; bg surface; 700 12px/1 telop; .08em` | `padding 0; border transparent; bg transparent` (bare text) | same |
| Type | | Geist `10px / 600 / .1em` uppercase | same |
| default | accent border/text | `color var(--fx-yellow)` = `#d5b465` | `#e9e9e9` |
| `blue` | `border --eu-blue; color #7cc0ff; bg rgba(58,114,216,.16)` | `color var(--fx-blue-lit)` = `#8f9bdc` | `#b4b4b4` |
| `mint` | mint border/text | `color var(--eu-muted)` = `#9f9fa9` | `#a1a1a1` |
| `emergency` | red border/text + glow | `color var(--fx-red)` = `#e0361c` | `#fff` |
| `red-plate` | solid red bg, `--eu-alert-lift` text | text red only (bg transparent) | `#fff` |
| `monolith` | `#050505` bg, `#e6e4de` border/text | `color var(--fx-white)` | `#fff` |
| In `.eu-kpi-top` | n/a | `letter-spacing .03em; padding-inline 6px` | same |

### Button (`.eu-btn`)

Common: `display: inline-flex; center; gap 6px; white-space: nowrap`.

| Property | Original | Modern | Mono |
|---|---|---|---|
| Size | `padding 8px 14px` (about 29px high) | `min-height: 40px; padding: 0 24px` | same |
| Border | `2px solid accent` | `1px`; colour set per variant (default transparent) | same |
| Type | `700 13px/1 telop; .08em; uppercase` | Geist `12px / 600 / .1em` uppercase | same |
| Radius / shadow | 0 / none | `0 / none` | same |
| default (secondary) | `bg surface; border/text accent` | `bg var(--fx-card-2)` `#27272a`; `color var(--fx-white)`; border transparent. This is a grey slab | bg `#212121`; text `#fff` |
| `primary` | `bg accent; color accent-ink; glow` | `bg var(--fx-yellow)` `#d5b465`; `color var(--fx-card)` `#18181b`; border transparent; no shadow | bg `#e9e9e9`; text `#171717` |
| `nominal` | `border/text --eu-mint` | `border var(--fx-line-2); bg transparent; color white` (outline) | same (line-2 = .16) |
| `emergency` | `bg --eu-alert; color alert-lift; glow` | `border transparent; bg color-mix(var(--fx-red) 20%, transparent); color var(--fx-red)` (destructive) | bg white at 20%, text `#fff` |
| `monolith` | `#050505 bg, #f4f1ea border/text, serif` | `border var(--fx-line-2); bg transparent; color white; font-family var(--eva-wide)` (Geist) | same |
| Hover | `filter: brightness(1.12)` under `(hover:hover) and (pointer:fine)`, enabled only (O:763-765) | unchanged (no fui rule) | same |
| Active | `scale .97` | unchanged (`transform: scale(.97)` base, plus `scale` micro-interaction) | same |
| Disabled | `opacity .36; cursor not-allowed` | unchanged | same |
| Focus | `2px solid --eu-ink; offset 2px` | `1px solid var(--fx-yellow); offset 2px` | `#e9e9e9` |

### Card variants

| Variant | Original | Modern | Mono |
|---|---|---|---|
| Panel/KPI/dash cards | (docs chrome) | `bg #18181b; border 1px transparent; radius 0; no shadow` | `#171717` |
| Nested card | n/a | `bg #27272a` | `#212121` |
| `.eu-episode-card` | `bg #050505; border 2px #f4f1ea; color #f4f1ea; min-height 196px; padding 20px 18px` | `bg var(--fx-ink); border 1px var(--fx-line-2); color var(--fx-white); radius 0`; layout unchanged | bg `#0a0a0a`; `.eu-ep-sub` colour and rule go neutral (`rgba(242,242,242,.7/.35)`) |
| `.eu-ep-kicker` | `700 16px serif; scaleX(.84)` | Geist 700 16px, same transform | same |
| `.eu-ep-jp` | `800 40px/.95 Mincho; scaleX(.76)` | unchanged | same |
| `.eu-ep-sub` | `700 11px telop; .1em; rgba(244,241,234,.7); border-top 1px rgba(244,241,234,.35)` | `11px / 500 / .05em` uppercase Geist | neutral greys as above |
| `.eu-monolith-card` | `bg #060608; border 2px rgba(230,228,222,.55)` | `bg var(--fx-ink); border 1px var(--fx-line-2)` | `#0a0a0a`; `.eu-mono-top` `rgba(228,228,228,.6)` |
| `.eu-mono-num` | `400 84px/.85 display; transparent fill; -webkit-text-stroke 2px #f4f1ea` | Geist 400 84px; stroke still `2px #f4f1ea` (not overridden) | same warm stroke (not neutralised) |
| `.eu-mono-label` | `700 17px telop; .18em; border-top 1.5px #e31c18; #f4f1ea` | `11px/500/.05em` uppercase Geist; `border-top 1px solid var(--fx-red)`; `color white` | border-top white |
| `.eu-chamber-card` (triad) | `border 2.5px #f08724; bg #5ee993; clip-path notch; min-height 196px` | notched glass plate in vote colour (3.5) | greys |
| `.eu-chamber-name` | `700 32px telop; .04em` | `18px / 600 / .05em` uppercase | same |
| `.eu-chamber-verdict` | `700 13px mono` | `11px / 500 / .05em` uppercase Geist | same |

### Checkbox (`.eu-check-row`, `.eu-check-box`)

| Property | Original | Modern | Mono |
|---|---|---|---|
| Row | `border 1.5px soft; bg surface; padding 10px 12px` | `bg var(--fx-card-2); border transparent` (1px) | bg `#212121` |
| Box | `18x18; border 1.5px accent; bg --eu-bg; color --eu-mint` | `border var(--fx-line-2); bg transparent; color var(--fx-yellow)`, radius 0 | indicator `#e9e9e9` |
| Label | `700 14px/1.1 telop; .04em` | `Geist 14px/1.1 400; normal case; no tracking` | same |
| Kanji `.eu-check-jp` | `muted` | `var(--fx-yellow-mid)` (`#8a733f`) | `#8a8a8a` |
| Pressed | `scale .97` on box | unchanged | same |

### Radio (`.eu-radio-row`, `.eu-radio-btn`)

Same as checkbox. The dot is `8x8`, `background: var(--fx-yellow)` (`#d5b465`, Mono `#e9e9e9`). The button is square (radius 0), as in Original.

### Collapsible (`.eu-collapsible`)

- Container is a card (`#18181b` / Mono `#171717`; nested `#27272a` / `#212121`).
- `.eu-coll-title`: `Geist 14px/1 400` (was `700 17px telop .06em`).
- `.eu-coll-jp`: accent Mincho `12px`.
- Panel `border-top: 1px soft`; `.eu-kv-row`: Geist Mono 12px muted; `strong` ink.

### Countdown (`.eu-countdown-chassis`)

See 3.5. Original `border 2px solid var(--cd-col); bg #030203; beam 12px gradient; cd-dim #4c1412 / yellow #4c420c`.
- Modern: card `bg #18181b; border 1px transparent`; beam `1px` at `.5`; `--cd-col #e0361c`.
- Mono: `--cd-col #fff`; card `#171717`.

### Input and Textarea

| Property | Original | Modern | Mono |
|---|---|---|---|
| Frame | `border 1.5px solid --eu-border; bg --eu-bg` | `bg transparent; border 1px transparent; border-bottom-color var(--fx-line-2)` (single underline), radius 0 | line-2 `.16` |
| Type | `400 13px/1.4 mono; ink` | Geist Mono 13px/1.4, `var(--eu-ink)` | same |
| Padding | `8px 10px` | unchanged | same |
| Group `.eu-input-group` | border 1.5px | same underline treatment; `.eu-input-clear` transparent bg, `border-left 1px soft`, accent text | same |
| Label `.eu-field-label` | `700 12px telop .08em accent uppercase` | `11px/500/.05em` uppercase Geist, colour accent (not overridden) | `#e9e9e9` |
| Search trigger | n/a | `bg transparent`, full 1px `--fx-line-2` frame (not underline) | same |
| Focus | outline `2px --eu-ink` | `1px solid var(--fx-yellow); offset 2px` | `#e9e9e9` |

### Progress (`.eu-prog-track`)

| Property | Original | Modern | Mono |
|---|---|---|---|
| Track | `height 12px; border 1.5px solid --eu-border; bg --eu-bg; overflow hidden` | `height 5px; border 0; bg 1px ticks every 10px in --fx-yellow-dim, 2px tall, bottom-aligned; overflow visible` | ticks `#333` |
| Fill | `height 100%; mint / alert` | `height 3px`; mint = `var(--fx-yellow)` `#d5b465`, alert = `var(--fx-red)` `#e0361c` | `#e9e9e9` / `#fff` |
| Meter `.eu-mtr` | sizes 6 / 12 / 18 | sm `4` (fill `2`), default `5` (fill `3`), lg `10` (fill `8`) | meter colours greys (1.4) |

### Popover and Tooltip

| Property | Original | Modern | Mono |
|---|---|---|---|
| Frame | `border 2px solid accent; bg surface; glow` | `border 1px solid var(--fx-line); bg var(--fx-overlay); radius 0; shadow 0 16px 48px rgba(0,0,0,.75)` | bg `#171717` |
| Padding | popover `12px 14px`, tooltip `7px 10px` | unchanged | same |
| Tooltip text | `400 11.5px/1.4 mono` | Geist Mono, same size | same |
| `.eu-pop-title` | `700 15px telop .06em accent` | `11px/500/.05em` uppercase, colour accent | `#e9e9e9` |
| `.eu-pop-jp` | `--eu-alert` | red (`#e0361c`) | `#fff` |
| Enter/exit | `opacity 0; scale .95` over 130ms | unchanged | same |

### Segmented control (`.eu-seg`)

| Property | Original | Modern | Mono |
|---|---|---|---|
| Track | `border 1.5px accent; bg --eu-bg` | `padding 3px; border transparent; bg var(--fx-card-2)` | `#212121` |
| Item | `padding 6px 12px; border-right 1px soft; 700 12px telop; .06em; accent` | `border: 1px solid transparent` (dividers removed); `12px/600/.05em` uppercase; colour `var(--eu-muted)`. `.eu-theme-seg` overrides to `padding 5px 9px; 11px` | muted `#a1a1a1` |
| Selected | `bg accent; color accent-ink` | `border-color var(--fx-line-2); bg color-mix(var(--fx-white) 4.5%, transparent); color white; no shadow` | same |
| tone `mint` selected | `bg mint; #050a07` | `bg color-mix(var(--fx-grey) 8%, transparent); color white; inset 0 -1px 0 var(--fx-grey)` | grey `#9c9c9c` |
| tone `alert` selected | `bg alert; alert-lift` | `bg color-mix(var(--fx-red-fill) 26%, transparent); color var(--fx-red); inset 0 -1px 0 var(--fx-red)` | `#8c8c8c` tint, white text, white underline |
| Pressed | `scale .97` | unchanged | same |

### Select

| Property | Original | Modern | Mono |
|---|---|---|---|
| Trigger | `border 1.5px accent; bg surface; 700 14px/1 telop; .06em; padding 8px 12px` | `bg transparent; color white; border transparent + bottom var(--fx-line-2)`; `Geist 14px/400`, no tracking, normal case | same |
| Content | `border 2px accent; bg surface; glow; min-width max(230px, anchor)` | `border 1px var(--fx-line); bg var(--fx-overlay); shadow 0 16px 48px rgba(0,0,0,.75); radius 0` | bg `#171717` |
| Item | `700 13px/1.1 telop; .05em; padding 8px 10px` | `Geist 14px/400`, normal case | same |
| Selected | `bg surface-2; color accent` | `bg transparent; color var(--fx-yellow)` | `#e9e9e9` |
| Highlighted | `bg accent; color accent-ink` | `bg color-mix(var(--fx-yellow) 10%, transparent); color var(--fx-yellow)` | `#e9e9e9` at 10% |

### Slider

| Property | Original | Modern | Mono |
|---|---|---|---|
| Track | `height 5px; bg --eu-border-soft` | `height 1px; bg var(--fx-yellow-dim)` `#372d17` | `#333333` |
| Fill | `bg accent; glow` | `top:-1px; bottom:-1px` (3px band); `bg var(--fx-yellow)`; no shadow | `#e9e9e9` |
| Thumb | `11x18; bg ink; border 2px accent` | `6x18; border 0; bg var(--fx-yellow); box-shadow 0 0 0 2px var(--fx-ink)` | `#e9e9e9`; ring `#0a0a0a` |

### Switch

| Property | Original | Modern | Mono |
|---|---|---|---|
| Row | `border 1.5px soft; bg surface` | `bg var(--fx-card-2); border transparent` | `#212121` |
| Track | `44x22; padding 2px; border 1.5px accent; bg --eu-bg` | `border var(--fx-line-2); bg transparent` | same |
| Thumb | `16x16 square; bg accent` | `bg var(--fx-grey-mid)` `#71717b` | `#5f5f5f` |
| On | `border mint; bg rgba(94,227,155,.22); thumb mint; translateX(21px)` | `border-color/bg var(--fx-yellow)` (solid slab); thumb `var(--fx-card)` | `#e9e9e9` slab, thumb `#171717` |

### Tabs

| Property | Original | Modern | Mono |
|---|---|---|---|
| Container | `border 1.5px --eu-border; bg surface` | card: `bg #18181b; border 1px transparent` | `#171717` |
| Tablist | `border-bottom 1.5px --eu-border; bg surface-2` | `bg transparent; border-bottom 1px solid var(--fx-line)` | same |
| Tab | `padding 8px 12px; border-right 1px soft; 700 13px telop; .06em; muted` | `12px/600/.05em` uppercase; colour `var(--eu-muted)`. The original `border-right: 1px soft` is NOT reset | same |
| Selected | `bg accent; color accent-ink` | `border-color var(--fx-line-2)` (so only the 1px right edge shows, since other sides have no width); `bg color-mix(var(--fx-white) 4.5%, transparent); color white` | same |
| Panel | `400 12.5px/1.6 mono; ink; padding 16px` | Geist Mono | same |
| `.eu-doc-tab` | n/a | same treatment as `.eu-tab` | same |

### Table

| Property | Original | Modern | Mono |
|---|---|---|---|
| Wrap | `border 1.5px --eu-border` | card (`#18181b`), border transparent; inside `.eu-dash-card` fully transparent | `#171717` |
| `th` | `bg surface-2; border-bottom 1.5px; 700 12px telop; .08em; accent; padding 9px 12px` | `bg transparent; border-bottom 1px var(--fx-line); color var(--fx-yellow-mid)`; `11px/500/.05em` uppercase | `#8a8a8a` |
| `td` | `400 12.5px/1.4 mono; border-bottom 1px soft` | Geist Mono 12.5px; `border-bottom-color var(--fx-line)` | same |
| First/last col in dash card | n/a | padding `32px` (18px on phones) | same |

### Toast

| Property | Original | Modern | Mono |
|---|---|---|---|
| Frame | `border 2px accent; bg surface; padding 10px 12px` | `border 1px var(--fx-line); bg var(--fx-overlay); radius 0; shadow 0 16px 48px rgba(0,0,0,.75)` | `#171717` |
| `mint` variant | `border mint` | no coloured border (generic overlay rule wins); `.eu-toast-jp` colour mint grey | `#9c9c9c` |
| `emergency` | `border alert; glow` | `border red 32%; bg red-fill 16% over overlay` | white 32%; `#8c8c8c` 16% |
| Message | `400 12px/1.3 mono; ink` | `11px/500/.05em` uppercase Geist | same |
| Close `.eu-toast-x` | `min 28x28; border 1px soft; muted` | not overridden | same |
| Entry | `translateY(-8px)` + fade, 200ms | unchanged | same |

### Toggle (`.eu-toggle`)

| Property | Original | Modern | Mono |
|---|---|---|---|
| Idle | `border 1.5px --eu-border; bg surface; accent text; padding 7px 11px; 700 12px telop; .06em` | `bg transparent; color var(--fx-yellow-mid)`; `border 1px var(--fx-line-2)`; `12px/600/.05em` uppercase | `#8a8a8a` |
| Pressed | `border/bg mint; color #050a07` | `border-color color-mix(var(--fx-yellow) 38%, transparent); bg color-mix(var(--fx-yellow) 8%, transparent); color var(--fx-yellow)` | `#e9e9e9` |

### Dialog (`.eu-dialog`)

| Property | Original | Modern | Mono |
|---|---|---|---|
| Frame | `border 2.5px accent; bg surface; glow; width min(480px, 100vw-32px)` | `border 1px var(--fx-line); bg var(--fx-overlay); radius 0; shadow 0 16px 48px rgba(0,0,0,.75)` | `#171717` |
| Emergency | `border alert; glow` | `border red 32%; bg red-fill 16% over overlay` | greys |
| Hazard bar | `height 14px; red/#060405 stripes 12px/24px` | `repeating-linear-gradient(-45deg, var(--fx-red) 0 1px, transparent 1px 7px); opacity .85; border-bottom 1px var(--fx-line)` | white hatch |
| Title | `700 22px/1.1 telop; .05em; accent` | `18px / 600 / .05em` uppercase Geist; colour accent | `#e9e9e9` |
| Description | `400 12.5px/1.55 mono; muted` | Geist Mono | same |
| Kanji `.eu-dialog-jp` | `800 28px Mincho; alert` | unchanged (alert colour red/white) | white |
| Backdrop | `rgba(4,2,3,.84)` | unchanged | same |
| Inner padding / actions | `20px 22px` / `gap 10px` | unchanged | same |

### State summary

| State | Original | Modern and Mono |
|---|---|---|
| Hover | only `.eu-btn` brightness 1.12 on fine pointers; 120ms colour ease on list of pressables; no hover rule on most fui controls. Flow control buttons hover `--fx-grey-dim` bg and white text. `.eu-crumb-btn` hover to yellow | same (no fui hover for standard widgets) |
| Selected/active | solid accent slab | yellow type plus inset hairline (nav/accordion/mode), or white type on 4.5% white tint (seg, tab), or yellow-tinted outline (toggle) |
| Pressed | `scale .97` (rows `.99`) | unchanged |
| Disabled | button `opacity .36`; `[data-disabled]` skips the press scale | unchanged |
| Focus-visible | `2px solid --eu-ink; offset 2px` | `1px solid var(--fx-yellow); offset 2px` |
| Selection (text) | accent bg | yellow (`#d5b465`) bg, `#09090b` text; Mono `#e9e9e9` |

---

## 5. Colour semantics

| Name | Original | Modern | Mono |
|---|---|---|---|
| "mint" / nominal (`--eu-mint`) | `#5ee39b` green | `var(--fx-grey)` `#9f9fa9`, a grey (so nominal states are grey) | `#9c9c9c` |
| "alert" / emergency (`--eu-alert`, `--fx-red`) | `#e31c18` | `#e0361c` vermilion (`--fx-red`); frame `#e8441f` | `#ffffff` (white) |
| red fill / lift | `--eu-alert-lift #4a0700` | `--fx-red-fill #7e1f10`; `--eu-alert-lift #09090b` | `--fx-red-fill #8c8c8c`; lift `#0a0a0a` |
| "blue" | `--eu-blue #4c96ff` | `--eu-blue`/`--fx-blue #5a69c4`; lit `#8f9bdc` | `--fx-blue #7a7a7a`, lit `#b4b4b4`; `--eu-blue #b4b4b4` |
| "accent" / amber / live | `#f08724` | `#d5b465` (`--fx-yellow`); mid `#8a733f`; dim `#372d17` | `#e9e9e9`; mid `#8a8a8a`; dim `#333333` |
| muted text | `rgba(244,232,220,.62)` | `#9f9fa9` | `#a1a1a1` (`--eu-muted`) vs `--fx-grey #9c9c9c` |
| frame / escalated edge | n/a | `--fx-frame #e8441f`; mid `#8c2810`; dim `#331007` | `#6a6a6a / #444 / #232323` |

Utility classes: `.eu-txt-alert` is `var(--eu-alert)` (red in Modern, white in Mono). `.eu-txt-mint` is `var(--eu-mint)` (grey in both).

Hardcoded colours that remain (not tokenised or not mono-ised):
- `body:has(.eu-shell[data-fui])` bg `#09090b` (Mono `#0a0a0a` override exists). `::selection` text `#09090b`, also used in Mono.
- Overlay shadow `rgba(0,0,0,.75)`; dialog backdrop `rgba(4,2,3,.84)`; emergency backdrop `#000`; CRT vignette `rgba(0,0,0,.5)`.
- `.eu-mono-num` `-webkit-text-stroke: 2px #f4f1ea` and `.eu-ep-kicker` etc. inherit warm paper whites in Modern. In Mono only `.eu-ep-sub` and `.eu-mono-top` are neutralised. The numeral stroke stays warm `#f4f1ea` (not overridden).
- Charts: Modern `--ac-mint #6fcf97` is a green hue (the only green in Modern). Topo `#98a6f0`, `#6e7ee0`, `#e8c44a`, `#e84125` are separate hex values, not `--fx-*`.
- Alert-flash palette is hard-coded hex per theme (1.4). Mono bar tones `#6f6f6f #474747 #c8c8c8 #ffffff`. System-map Mono `#cfcfcf`.
- Post layer vignette and grain (below).

Post layer (`.eu-post`, Modern and Mono only, T:896-959). WebGPU bloom `mix-blend-mode: screen`, `z-index: 60`.
- Vignette: `radial-gradient(circle farthest-corner at 50% 50%, rgba(0,0,0,0) 35%, .026 50%, .091 65%, .171 80%, .223 92%, .24 100%)`.
- Grain: `inset: -128px; background-size: 256px 256px`. Hidden in print.
- Bloom is disabled in Mono by `data-halation="off"`. See ambiguity A4.

---

## 6. Canvas skins (theme.tsx)

### 6.1 `FIELD_SKIN` (A.T. field)

| Key | Original | Modern | Mono |
|---|---|---|---|
| `spreadBg` | `#050506` | `#18181b` | `#171717` |
| `spreadWire` | `rgba(132,138,150,0.5)` | `rgba(161,161,170,0.32)` | `rgba(150,150,150,0.4)` |
| `bg[3]` | `#08051a, #04080b, #051408` | `#18181b` x3 | `#171717` x3 |
| `wire[4]` | `#2f3ac2, #1f6192, #1e8e62, #2ac448` | `#5a69c4, #4b58a8, #3f4a8f, #353f7a` | `#6a6a6a, #5c5c5c, #505050, #464646` |
| `wireWidth` | 1.05 | 1 | 1 |
| `wireAlpha` | 0.72 | 0.55 | 0.7 |
| `operation` (hot/mid/low) | `rgba(244,102,42,.94) / rgba(186,58,30,.72) / rgba(96,28,18,.44)` | `rgba(213,180,101,.96) / rgba(224,54,28,.78) / rgba(126,31,16,.55)` | `rgba(240,240,240,.96) / rgba(150,150,150,.78) / rgba(78,78,78,.6)` |
| `breach` | `rgba(242,50,44,.95) / rgba(164,30,26,.76) / rgba(76,17,17,.5)` | `rgba(224,54,28,.96) / rgba(150,38,19,.82) / rgba(84,24,12,.7)` | `rgba(255,255,255,.98) / rgba(170,170,170,.84) / rgba(88,88,88,.7)` |
| `bloomOperation` | `"244, 108, 42"`, 0.22 | `"213, 180, 101"`, 0.08 | `"255, 255, 255"`, 0.05 |
| `bloomBreach` | `"235, 42, 34"`, 0.24 | `"224, 54, 28"`, 0.12 | `"255, 255, 255"`, 0.08 |
| `rulerWidth` / `rulerAlpha` | 1.5 / 0.92 | 1 / 0.9 | 1 / 0.9 |
| `grille` | `[0.2, 0.1]` | `[0, 0]` | `[0, 0]` |

Comment in source: "the field sits on the card (no black well): zinc card behind, the grid in EVA-UI blue, amber live cells cooling to vermilion, vermilion on breach".

### 6.2 `HARMONICS_SKIN`

| Key | Original | Modern | Mono |
|---|---|---|---|
| `bg` | `#060405` | `transparent` | `transparent` |
| `cross` / `crossWidth` | `rgba(244,232,220,.72)` / 1.2 | `rgba(159,159,169,.5)` / 1 | `rgba(156,156,156,.5)` / 1 |
| `back` | `rgba(175,22,16,.42)` | `rgba(126,31,16,.5)` | `rgba(70,70,70,.6)` |
| `main[3]` | `rgba(72,124,255,.9), rgba(216,78,180,.9), rgba(248,96,36,.92)` | `rgba(90,105,196,.85), rgba(232,68,31,.8), rgba(213,180,101,.9)` | `rgba(110,110,110,.9), rgba(170,170,170,.85), rgba(240,240,240,.92)` |
| `dummy[2]` | `rgba(94,227,155,.92), rgba(50,232,216,.85)` | `rgba(158,156,150,.85), rgba(216,212,204,.8)` | `rgba(140,140,140,.85), rgba(220,220,220,.8)` |
| `trim[2]` (in/out of tolerance) | `rgba(240,110,52,.65), rgba(227,28,24,.92)` | `rgba(130,107,58,.8), rgba(224,54,28,.95)` | `rgba(138,138,138,.8), rgba(255,255,255,.95)` |
| `strand` | 1 | 0.6 | 0.6 |
| `rail` / `railHeight` | `#f4e8dc` / 3 | `#8c2810` / 1 | `#6a6a6a` / 1 |
| `scale` | `#f4e8dc` | `#9f9fa9` | `#9c9c9c` |
| `font` | `700 11px "Barlow Condensed", sans-serif` | `500 9px {wide}, sans-serif` | `500 9px {wide}, sans-serif` |

`{wide}` is replaced with the theme's label face (Geist in both).

Note: Modern's `dummy` colours are warm greys (`rgba(158,156,150)`, `rgba(216,212,204)`) with a slight warm cast (R>B). They are not pure zinc.

---

## 7. Rules

### Rules of Modern
1. Page is `#09090b`; cards are one step up `#18181b`; nested cards another step `#27272a`. Depth is tone, not lines.
2. Every radius is 0. The only exceptions are chart chips (6px), 2px legend swatches, 999px connector capsules and round connector nodes.
3. Cards have no border, no shadow, no blur. `border: 1px solid transparent` only holds the box size.
4. Floating surfaces (popover, tooltip, select, dialog, toast) are `#18181b` with a `1px rgba(255,255,255,.10)` border and `0 16px 48px rgba(0,0,0,.75)`. This is the only shadow.
5. Controls use `1px rgba(255,255,255,.15)` hairlines. Never 1.5 or 2px, never coloured frames, never glow.
6. Buttons are 40px high, `padding 0 24px`, `12px / 600 / .1em` uppercase. Secondary is a grey slab (`#27272a`, white text), no border.
7. Primary is the one light block: `#d5b465` with `#18181b` text. Nominal is an outline. Emergency is `20%` vermilion tint with vermilion text. Monolith is an outline.
8. Badges are bare uppercase text, `10px / 600 / .1em`. State is colour only, no box.
9. Selected state is type colour, not a filled slab. Yellow type plus an inset 2px (side) or 1px (bottom) hairline for nav, accordion and mode. White type on a 4.5% white tint for seg and tab. Yellow-tinted outline for toggle.
10. Inputs, textareas and selects are a single underline (`border-bottom: 1px rgba(255,255,255,.15)`), transparent background.
11. Labels are Geist `11px / 500 / .05em` uppercase. Names are `14px / 400` sentence case. Titles are `18px / 600 / .05em` uppercase. Readouts are `600`, tabular, `30px`.
12. Body, data and tooltip text is Geist Mono (all former Share Tech Mono). Kanji stays Shippori Mincho.
13. Amber `#d5b465` means live, selected, accent. Vermilion `#e0361c` means alarm. Blue `#5a69c4` means the second series. Nominal is grey `#9f9fa9`, not green.
14. No text-shadow, no glow (`--eu-glow` and `--eu-alert-glow` are `none`). Hazard bands become a 1px red hatch (`-45deg`, 1px / 7px) at `.85` opacity.
15. Slider is a 1px track, a 3px yellow run and a 6x18 solid yellow tab with a 2px ink ring. Progress is a 5px hatched track with a 3px fill.
16. Switch-on is a solid yellow slab with a dark thumb. This is a deliberate exception to "no slabs".
17. Focus is `1px solid #d5b465`, offset 2px.
18. Space generously: 24 to 56px gaps, 28 to 32px card padding.
19. Instruments are outline and hairline (1px strokes, cells outlined and tinted at 42 to 45%). Charts keep EVA data colours on a zinc card.
20. Canvases sit on the card (`#18181b`, transparent harmonics bg) with 1px strokes, 0 grille and soft bloom (0.08 / 0.12).

### Rules of Mono
1. Everything in Modern, with no hue anywhere. There is no green, blue or red.
2. Page `#0a0a0a`, card `#171717`, nested `#212121`, overlay `#171717`. Text `#fff`, muted `#a1a1a1` (`#9c9c9c` for grey tokens).
3. Alarm is white. `--fx-red = #ffffff`; `--eu-alert = #fff`; `--eu-alert-lift = #0a0a0a`.
4. Accent / "amber" is `#e9e9e9`. Primary button is `#e9e9e9` with `#171717` text.
5. Nominal is `#9c9c9c`. The second series (blue) is `#7a7a7a`, lit `#b4b4b4`.
6. Escalation is brightness and weight, not hue. Examples: dim lock, light drift, white out; bars `#6f6f6f` (mint), `#c8c8c8` (warn), `#fff` (alert).
7. Failed or severed system-map slabs invert: `fill #cfcfcf; stroke #fff; text #0a0a0a`. Topo lock tags invert: `#fff` bg, `#121212` text.
8. Emergency fills are `#8c8c8c` tints, not red tints: emergency button, alert, toast and dialog use white at 20/32% and `#8c8c8c` at 16/26%.
9. No glow at all (`data-halation="off"` is forced; the post layer's bloom is off).
10. Line weights carry what hue carried: sync ref `2.6`, out `1.8`, hist-out `2`; waveform alert readout `border 2px`.
11. Hairlines are `rgba(255,255,255,.10)` (`.16` on controls).
12. Paper whites go neutral where overridden: `.eu-ep-sub` `rgba(242,242,242,.7/.35)`, `.eu-mono-top` `rgba(228,228,228,.6)`.
13. Meters use explicit greys `#9c9c9c / #c8c8c8 / #fff / #4a4a4a`. Charts use `#f2f2f2, #9c9c9c, #6a6a6a, #c4c4c4, #5f5f5f` with `--ac-fill: .3`.
14. Canvases use `#171717` ground, wires `#6a6a6a` to `#464646`, cells from `rgba(240,240,240,.96)` down to `rgba(78,78,78,.6)`, breach in pure white, bloom `255,255,255` at 0.05 / 0.08.
15. Layout, spacing, type, radii and component geometry are identical to Modern.

---

## 8. Delta table: Original vs Modern vs Mono (one line each)

| Component | Original | Modern | Mono |
|---|---|---|---|
| Shell/page | `#060405`, warm cream text `#f4e8dc`, Barlow Condensed | `#09090b`, `#fafafa`, Geist | `#0a0a0a`, `#fff` |
| Card | 2px accent-edged slab on `#0b0607` | `#18181b`, no border/shadow/radius | `#171717` |
| Accordion | 2px frame, solid-accent open row, 16px telop caps | card; open row yellow text + 2px left bar; 14px sentence case | same with `#e9e9e9` |
| Alert | 2px accent frame, 10px rail, red/black hazard | card, 2px rail, 1px red hatch, 11px caps title | white hatch/rail grey |
| Badge | boxed 1.5px, 12px caps | bare 10px caps text, state colour | grey/white text |
| Button | 2px accent outline, 29px high; primary solid orange w/ glow | 40px; secondary grey slab, primary yellow block, nominal outline, emergency 20% red tint | primary `#e9e9e9`, emergency white tint |
| Card variants | episode 2px `#f4f1ea`; chamber green clipped slab | 1px hairline, ink bg; chamber = notched glass in vote colour | greys; neutral paper whites on ep-sub |
| Checkbox | 1.5px accent box on surface row | hairline box, yellow glyph, card-2 row | `#e9e9e9` glyph |
| Collapsible | 2px frame, 17px caps title | card, 14px sentence title | same |
| Countdown | 2px red frame, `#030203`, 12px beam | card, 1px frame, 1px beam at .5, hairline lamps, hatch stripes | `--cd-col #fff` |
| Input/Textarea | 1.5px accent-ish full frame, `--eu-bg` | transparent, underline only | line `.16` |
| Progress | 12px bordered track, 100% fill | 5px hatched track, 3px fill | `#e9e9e9` / `#fff` |
| Popover/Tooltip | 2px accent, glow | 1px hairline, `#18181b`, big shadow | `#171717` |
| Radio | 1.5px accent circle-less box, accent dot | hairline box, yellow dot | `#e9e9e9` dot |
| Segmented | accent frame, solid-accent selected | `#27272a` track, selected = white type on 4.5% tint + hairline | `#212121` track |
| Select | accent frame, solid-accent highlight | underline trigger; highlight 10% yellow | `#e9e9e9` tint |
| Slider | 5px track, 11x18 thumb with accent border, glow | 1px track, 6x18 solid yellow tab, ink ring | `#e9e9e9` |
| Switch | accent frame; on = green | hairline; on = solid yellow slab, dark thumb | `#e9e9e9` slab |
| Tabs | accent selected slab, 1.5px frame | card, white type on 4.5% tint, right hairline artefact | same |
| Table | 1.5px frame, surface-2 header, 12px accent caps | frameless, header 11px caps in yellow-mid, 1px row lines | `#8a8a8a` header |
| Toast | 2px accent, 12px mono msg | 1px hairline, overlay, 11px caps msg, big shadow | `#171717` |
| Toggle | accent outline; pressed = solid mint | transparent, yellow-mid; pressed = yellow outline + 8% tint | `#e9e9e9` |
| Dialog | 2.5px accent, glow, 22px title | 1px hairline, overlay, 18px caps title, 1px red hatch | white hatch |
| Charts | glow, thick, flat saturated | shadcn chart card on `#18181b`, 2px lines | greys, brighter = more severe |
| Connector board | slabs with thick frames | hairline capsules with round node | greys via tokens |

---

## 9. Ambiguities and unresolved points

- **A1. "Nothing is a solid slab".** The source states the rule (T:352) but its own implementation contradicts it in four places: the secondary button (`#27272a` slab), the primary button (solid `#d5b465`), the switch-on state (solid yellow) and the slider thumb. I record the code as truth and the phrase as intent, not as an absolute rule.
- **A2. Section 8.** The `themes.css` header lists "8 connector board", but the file has no section 8. The connector rules are in `evangelion-connectors.css:408-552`. The Original connector values were not read in detail, so the delta for that component is described only from its header comment.
- **A3. Tab hairline artefact.** `.eu-tab` keeps Original's `border-right: 1px soft`, and `.eu-tab[selected]` sets `border-color` only. I derive that a selected tab shows a right-edge hairline in `--fx-line-2` and no full outline (unlike `.eu-seg-item`, which sets `border: 1px solid transparent`). Not verified in a browser.
- **A4. Post layer in Mono.** `data-halation="off"` sets glow vars to none, but the `.eu-post-*` layer (bloom, vignette, grain) is driven by `postProcessing`, not by the theme. The CSS does not say whether Mono gets bloom. The canvas skins have their own mono bloom values (0.05 / 0.08). Whether the post layer is used in Mono depends on the `postProcessing` prop (default true).
- **A5. Triad outline width.** The visible ring depends on the Original's border widths (`.eu-chamber-card` is 2.5px, `.eu-triad-mini` not read) and the `::before` inset. My "about 1.5px / 1px" is computed, not measured.
- **A6. Hover.** Only `.eu-btn` has a hover state (brightness filter) and flow controls / crumb buttons have fui hovers. Other standard widgets (seg, tab, select item hover beyond `data-highlighted`) have no hover styles in either file. "No hover" may be intentional or an omission.
- **A7. Line-height of label/name classes.** Groups A/B set size, weight, tracking, case, but not line-height. It stays as each component's Original `font:` shorthand set it (for example `.eu-acc-trigger` `/1.1`, `.eu-select-trigger` `/1`), so effective line-heights vary per component and I did not enumerate them all.
- **A8. Where Mono's `--fx-card-border/radius/shadow` come from.** Mono does not redeclare them; I assume they inherit from the same element's `[data-fui]` rule, which is correct under CSS cascade given both selectors match the same element.
- **A9. Colour details not re-derived.** Hex values for `color-mix` results (for example `--cb-on`, meter amber, 4.5% tints) are computed, not rendered. The exact preset oklch-to-hex conversions are the source's own; I did not recompute them.
- **A10. Remaining warm greys.** Modern harmonics `dummy` colours and the `.eu-mono-num` text stroke (`#f4f1ea`) are slightly warm and not zinc. I cannot tell from the source whether that is intentional.
- **A11. Files not read in full.** `evangelion-flow.css`, `evangelion-topo-map.css`, `evangelion-system-map.css`, `evangelion-sync.css`, `evangelion-hex-field.css`, `evangelion-charts.css` and `evangelion-area-chart.css` were read only for their theme-specific blocks (grep plus targeted reads). Sections 3.5 and 1.4 summarise them and do not list every selector. Docs-site chrome classes (`.eu-topbar`, `.eu-sidebar`, `.eu-dash-*`, `.eu-kpi-*`) have no Original definition in `evangelion.css`, so their "before" state is not in the provided source.
- **A12. Preset name.** `beXRUM4I` is cited only by name in comments. No preset JSON is in the source, so I cannot verify the oklch comments against the preset.
