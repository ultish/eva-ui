# Coverage: daisyUI components and Eva components

Status snapshot as of 2026-12-13; the task list is `../PLAN.md`, which is the source of truth for what is left. "Verified" means seen in the demo pages in the browser; it does **not** mean pixel-compared with the live Eva page unless stated.

Legend: **O/M/Mo** = Original / Modern / Mono. ✅ done and seen · 🟡 styled in CSS, not yet seen in the demo · ⬜ not started · — not applicable.

## A. daisyUI v5 components (60 files in `daisyui/components`)

| daisyUI | Eva counterpart | Status | Notes |
|---|---|---|---|
| btn (+ join) | Button, Toggle Group | ✅ O M Mo | compared with live Eva in all 3 themes; Toggle Group = separate `btn[aria-pressed]`; a joined group is left for Segmented Control |
| badge | Badge | ✅ O M Mo | compared with live Eva; Eva names `badge-nominal`, `badge-emergency`, `badge-monolith` alias success, error, neutral |
| card | Card | ✅ O M Mo | base card and the episode / monolith / chamber variants (`.eva-card-*`) compared with live Eva |
| alert | Alert | ✅ O M Mo | compared with live Eva; hazard-stripe emergency (Modern/Mono 1px hatch), kanji + title head |
| input, textarea | Input, Textarea | ✅ O M Mo | compared with live Eva; clear-button group ✅ (`EvaInputGroup`, `EvaField`) |
| select | Select | ✅ O M Mo | trigger and open list compared with live Eva; kanji column ⬜; Choices addon ✅ (`integrations/choices.css`) |
| file-input | — | ✅ O M Mo | field rule plus styled button (D7) |
| checkbox, radio | Checkbox, Radio Group | ✅ O M Mo | compared with live Eva |
| toggle | Switch | ✅ O M Mo | compared with live Eva |
| range | Slider | ✅ O M Mo | compared with live Eva; needs `range-fill` modifier for the fill; Original fill glow not reproduced |
| progress | Progress | ✅ O M Mo | compared with live Eva; default = amber tone, `-success` = mint, `-error` = red (`--mtr-*`); `-grey` and `progress-sm` / `-lg` added; label/value/box/indeterminate ⬜ |
| tab | Tabs | ✅ O M Mo | compared with live Eva; `.eva-tabs` panel |
| table | Table | ✅ O M Mo | compared with live Eva |
| tooltip | Tooltip | ✅ O M Mo | compared with live Eva; hover exercised by `scripts/popups.mjs`; floating-ember tooltips opened in the tests |
| collapse | Accordion, Collapsible | ✅ O M Mo | compared with live Eva; `.eva-accordion`, `.eva-collapsible` |
| menu | — (derived from select item) | ✅ O M Mo | |
| modal | Dialog, Alert Dialog | ✅ O M Mo | compared open with live Eva; alert dialog is `.eva-emergency` + `.eva-hazard` |
| dropdown | Popover | ✅ O M Mo | floating-ember `Popover` + `.eva-popover`; CSS-only `dropdown-content eva-popover` still styled |
| kbd, stat, navbar, divider, link, label, fieldset | — | ✅ O M Mo | styled from the guide's rules (D7) |
| toast | Toast | ✅ O M Mo | `.eva-toast-stack` + `EvaToastStack` / `toast` service (stack of 3, slide-in, amber / mint / emergency); compared with live Eva. daisyUI's `toast` classes only pin it to a corner |
| validator | — (Eva has no invalid state) | ⬜ | by D4 we add none |
| loading, skeleton, steps, timeline, breadcrumbs, pagination (join), avatar, indicator, status, rating, swap, filter, list, stack, text-rotate, countdown, otp, radial-progress, calendar, carousel, chat, diff, dock, drawer, fab, footer, hero, mask, mockup-*, megamenu, hover3d, hovergallery, aura | none | ⬜ | no Eva equivalent. They already pick up the theme colours (keys point at Eva tokens) and square corners; fonts, frames and label type are not Eva-styled. **Decided (THEME-GUIDE D7): themed by colour only** until an app needs one |

## B. Eva components (42) and where each lives

### Final audit (2026-12-23)

One row per component. **Style** is the local style check (`pnpm check:styles <oracle>`): ✅ means the theme's computed styles match the reference CSS at 1440px and 390px touch, apart from the differences explained in §F, §G and §H. It is not a comparison with the live page. **Demo** lists the open and hover states driven with a real mouse or keys in all three themes: P = `node scripts/popups.mjs`, S = `node scripts/states.mjs`, K = keyboard tests in `demo-app/tests`. Native controls (radios, checkboxes) keep the browser's own keys. A dash means the component has no open state and no hover rule or pointer handler to drive. The port's names come to 43: Segmented Control is listed without a number, as the shared control it is in Eva's stylesheet, and Textarea is part of Input.

| # | component | oracle | Original | Modern | Mono | open / hover in the demo |
|---|---|---|---|---|---|---|
| 1 | Accordion | `accordion` | ✅ | ✅ | ✅ | S open |
| 2 | Alert | `alert` | ✅ | ✅ | ✅ | — |
| 3 | Alert Dialog | `alert-dialog` | ✅ | ✅ | ✅ | P open, Escape |
| 4 | Alert Flash | `alert-flash` | ✅ | ✅ | ✅ | — |
| 5 | Area Chart | `area-chart` | ✅ | ✅ | ✅ | S tooltip on hover |
| 6 | Badge | `badge` | ✅ | ✅ | ✅ | — |
| 7 | Bar Chart | `bar-chart` | ✅ | ✅ | ✅ | S tooltip on hover |
| 8 | Button | `button` | ✅ | ✅ | ✅ | S hover brightens |
| 9 | Card | `card` | ✅ | ✅ | ✅ | — |
| 10 | Checkbox | `checkbox` | ✅ | ✅ | ✅ | — |
| 11 | Collapsible | `collapsible` | ✅ | ✅ | ✅ | S open |
| 12 | Connectors | `connectors` | ✅ | ✅ | ✅ | S bar hover brightens |
| 13 | Countdown | `countdown` | ✅ | ✅ | ✅ | — |
| 14 | Dialog | `dialog` | ✅ | ✅ | ✅ | P open by mouse and keys |
| 15 | Emergency | `emergency` | ✅ | ✅ | ✅ | S open and acknowledge |
| 16 | Emergency Hex | `emergency-hex` | ✅ | ✅ | ✅ | — |
| 17 | Hex Field | `hex-field` | ✅ | ✅ | ✅ | S pointer glow on hover |
| 18 | Input (and Textarea) | `input` | ✅ | ✅ | ✅ | P clear button by keys |
| 19 | Level Bars | `level-bars` | ✅ | ✅ | ✅ | — |
| 20 | Line Chart | `line-chart` | ✅ | ✅ | ✅ | S tooltip on hover |
| 21 | Logic Flow | `flow` | ✅ | ✅ | ✅ | S control hover, K |
| 22 | Meter | `meter` | ✅ | ✅ | ✅ | — |
| 23 | Offset Strips | `offset-strips` | ✅ | ✅ | ✅ | — |
| 24 | Phase Plot | `phase-plot` | ✅ | ✅ | ✅ | — |
| 25 | Popover | `popover` | ✅ | ✅ | ✅ | P open, Escape |
| 26 | Progress | `progress` | ✅ | ✅ | ✅ | — |
| 27 | Radio Group | `radio` | ✅ | ✅ | ✅ | — |
| 28 | Scope | `scope` | ✅ | ✅ | ✅ | — |
| 29 | Select | `select` | ✅ | ✅ | ✅ | P list open, option hover, keys |
| 30 | Slider | `slider` | ✅ | ✅ | ✅ | — |
| 31 | Stat Tile | `stat-tile` | ✅ | ✅ | ✅ | — |
| 32 | Status Plate | `status-plate` | ✅ | ✅ | ✅ | — |
| 33 | Switch | `switch` | ✅ | ✅ | ✅ | — |
| 34 | Sync Block | `sync-block` | ✅ | ✅ | ✅ | — |
| 35 | System Map | `system-map` | ✅ | ✅ | ✅ | S slab and core hover (stroke changes in Original only, as in the reference), K |
| 36 | Table | `table` | ✅ | ✅ | ✅ | — |
| 37 | Tabs | `tabs` | ✅ | ✅ | ✅ | S hover changes nothing |
| 38 | Toast | `toast` | ✅ | ✅ | ✅ | P add and dismiss |
| 39 | Toggle Group | `toggle-group` | ✅ | ✅ | ✅ | S hover changes nothing, P keys and press |
| 40 | Tooltip | `tooltip` | ✅ | ✅ | ✅ | P on hover |
| 41 | Topo Map | `topo-map` | ✅ | ✅ | ✅ | S view, fullscreen-button and marker hover, fullscreen, P region controls by keys |
| 42 | Waveform | `waveform` | ✅ | ✅ | ✅ | — |
| | Segmented Control | `join` | ✅ | ✅ | ✅ | S hover changes nothing, P keys and press |

**Built from daisyUI parts (CSS in `eva-daisyui`)**

| Eva component | Via | Status |
|---|---|---|
| Accordion, Collapsible | `collapse` | ✅ |
| Alert, Alert Dialog, Dialog | `alert`, `modal` | ✅ |
| Badge, Button, Card, Checkbox, Input, Textarea, Progress, Radio, Select, Slider, Switch, Table, Tabs, Tooltip | same-named daisyUI | ✅ (see A) |
| Card variants | `.card.eva-card-episode` / `-monolith` / `-chamber` | ✅ (chamber takes `data-vote`; the click-to-cycle is demo code) |
| Hazard bar, kanji caption | `.eva-hazard`, `.eva-jp` | ✅ (no live page of their own; the bar is compared with the alert dialog's) |
| Popover | `dropdown` / floating-ember | ✅ (`.eva-popover`; floating-ember surfaces O M Mo; base `dropdown` positioning is CSS only) |
| Toast | `.eva-toast`, `EvaToastStack` | ✅ |
| Toggle Group | `btn` + `aria-pressed`, `EvaToggleGroup` | ✅ (one Tab stop, arrows, Home, End) |
| Segmented Control | `.eva-seg`, `EvaSegmented` | ✅ |

**Not in daisyUI: need new Ember components (`eva-ember` unless noted)**

| Eva component | Package | Difficulty | Status |
|---|---|---|---|
| Alert Flash | eva-ember | low | ✅ O M Mo, compared with the live page |
| Emergency Hex | eva-ember | low | ✅ O M Mo, compared with the live page |
| Countdown (7-seg + chassis) | eva-ember | low | ✅ O M Mo, compared with the live page (not daisyUI's `countdown`, which is a number flipper) |
| Meter, Level Bars | eva-ember | low | ✅ O M Mo, compared with the live page |
| Stat Tile, Status Plate | eva-ember | low | ✅ O M Mo, compared with the live page |
| Area Chart | eva-ember | low-med | ✅ |
| Bar Chart, Line Chart | eva-ember | med | ✅ |
| Hex Field (A.T. field) | eva-ember | med | ✅ O M Mo, compared with the live page |
| Waveform (Harmonics) | eva-ember | med | ✅ O M Mo, compared with the live page |
| Emergency (full-viewport) | eva-ember | med | ✅ O M Mo, `EvaEmergency` / `EvaEmergencyTrigger`, compared open with the live page at 1440px and 390px touch (`node scripts/emergency.mjs`); no sound cue |
| Scope, Phase Plot, Offset Strips, Sync Block (+ sync model) | eva-ember | med | ✅ O M Mo, compared with the live pages |
| System Map | eva-ember-topo | med-high | ✅ O M Mo, compared with the live page (`pnpm screenshots system-map`); no sound cue |
| Connectors | eva-ember | med-high | ✅ O M Mo, `EvaConnectors` (slab + coupling), `connectorsPreset`, `ConnectorsAutoplay`, compared with the live page at 1440px and 390px touch (`pnpm screenshots connectors`); no sound cue |
| Topo Map | eva-ember-topo | high | ✅ O M Mo: terrain contours, spikes, markers, callout, views, orbit/pan/zoom, theme re-read, releases GL on leave. `pnpm screenshots topo-map` waits for the first painted frame (`data-painted` on the canvas); the one reduced-motion difference it sometimes shows is a CSS transition caught in flight on the live page, and it comes and goes between runs. Heightmap, geo and stitched tile surfaces load from images the app serves (`@onSurfaceLoad`, `@onSurfaceError`; gallery examples use generated assets in `demo-app/public/topo`, written by `scripts/make-dem-assets.mjs`). Differs from the reference: there is no default `tileUrl` (it defaults to an AWS host, and this project allows no CDN), so a geo or slippy tile without one is an error and requests nothing. The local elevation matrix, framed flat datum, header, badges, readouts, footer, fallback and fullscreen dialog have a local style oracle (§H). Hover rules are copied from the reference but the style check does not read hover. Up to eight polygon, circle and radial zones in local coordinates drape on the terrain with projected labels (`@zones`, `@showZones`, `@showLabels`). Heatmap, grid and contour layers (`@layers`, `@layerGap`) stack above the local surface; a STACK view appears and the camera frames the visible layers, and a themed legend names the labelled ones from the top down (`visible: false` hides a layer, `@showLabels={{false}}` the legend). The gallery's "Stacked layers" map shows all three kinds over local matrices and procedural terrain. On a `geo` surface, markers, spikes and zones (centres, polygon points, `radiusKm`) given by `lat` / `lng` are projected as the reference does, and a lat/lng marker's callout reads its coordinates and height. The gallery's "Region map" has a region selector, overlay and layer toggles and a coordinates form over the bundled DEM tiles; it refuses coordinates whose patch needs a tile it does not bundle, before any request. **The selector, toggles and form have no reference source** (they belong to Eva's live demo page, not the component), so they are built from the existing daisyUI/Eva select, checkbox, input, button and alert, and their styles are frozen in the oracle, not compared. Every map has a fullscreen button (`@fullscreen={{false}}` removes it) that moves it into a modal `<dialog>`; `<:fullscreenFooter>` adds controls under it there. The map is rebuilt on the way in and out, as in the reference, so the camera returns to its view preset and the engine left behind is destroyed. Escape closes it and focus returns to the button. Differs from the reference: a native `<dialog>` with `::backdrop` stands in for the `@ui-sdk` dialog, and while it is open the page behind does not scroll. The port has computed type compared with the live page in all three themes at 1440 and 390 (`pnpm screenshots topo-map`; only box widths and text differ, from page layout and example copy). Modern and Mono inherit the root type because the live page never defines `--font-geist-*`, so Eva's shorthand is invalid there. Body parts (callout, PINNED tag, readouts, ruler, telemetry, foot), which the live examples mostly do not render, are compared by putting the same markup in every tone into the map on both sides (`scripts/topo-fixture.mjs`). One known difference: the callout name is 0.44px wider in Modern and Mono, because the root weight 460 is drawn from variable Geist on the live page and from the static 500 face here (`fonts.css`, affects every component) |
| Logic Flow | eva-ember-flow | high | Instruments examples, controls and motion in all three themes. `phoneFit` frames the leftmost fitted stack at 600px and under. Node drag by mouse and touch, click, multi-select and Shift box, Backspace delete, keyboard focus and arrow moves, Space to pan and React Flow's accessibility attributes; complete. The React Flow attribution link is not ported. |
| Post layer (bloom, grain, vignette) | eva-ember-post | high | ✅ |

That is **21 components** with no daisyUI equivalent (plus the optional post layer, done), **11 more** that need new classes or markup on top of daisyUI (segmented control, toast, toggle group, card variants, popover, accordion columns, hazard bar, kanji caption, select list and alert/dialog hazard all done), and the rest map directly.

## C. Your addons in the demo

| Addon | Demo | Status | Notes |
|---|---|---|---|
| choices-ember 0.1.7 | Forms | ✅ O M Mo | single and multiple select; `@theme="default"` only (the `daisy` preset's utility classes override the Eva skin). Selected item draws Eva's ▶ in a 14px column; the per-item kanji column is demo content and is not drawn |
| floating-ember 0.2.0 | Feedback | ✅ O M Mo | tooltip (modifier, component with arrow) and popover; `@modal` and `TooltipGroup` not shown |
| milkdown-ember 0.2.2 | Forms | ✅ O M Mo | body, headings, code, selection (text and table cells). Opened and measured in all three themes: selection toolbar, slash menu, block handle, code language list, link preview and edit, table row/column handles and menus, LaTeX editor, image block (empty and loaded). Not in the demo, so never opened: mention, diff, top bar, AI (styled from addon variables or not at all). Code has no syntax colours (Eva defines none) |
| glide-data-grid-ember 0.6.0 | Data | ✅ O M Mo | header, cell type and fills read from the Eva `.table`; re-read on theme change; read-only cells, so overlay editors are not themed |

## D. Theme verification

| Theme | Gallery seen in browser | Compared against live Eva page | Not yet exercised |
|---|---|---|---|
| Original | ✅ | form controls and their focus rings, toast, segmented control, input group, accordion, alert, alert dialog, badge, card, collapsible, dialog, popover, select list, table, tabs, tooltip, alert flash, emergency hex, emergency takeover, countdown | instrument focus states |
| Modern | ✅ | form controls and their focus rings, toast, segmented control, input group, accordion, alert, alert dialog, badge, card, collapsible, dialog, popover, select list, table, tabs, tooltip, alert flash, emergency hex, emergency takeover, countdown | instrument focus states |
| Mono | ✅ | form controls and their focus rings, toast, segmented control, input group, accordion, alert, alert dialog, badge, card, collapsible, dialog, popover, select list, table, tabs, tooltip, alert flash, emergency hex, emergency takeover, countdown | instrument focus states |

Choices list, floating-ember tooltip and popover comparison (live pages with `?post=0`):

- Choices list: the ▶ indicator (9px, item colour, selected item only), 14px column, 8px gap, 32px text start, frame width and item type match.
- Tooltip and popover: frame width and colour, padding, and the Modern/Mono shadow match. Tooltip type (11.5px mono) matches.
- Surface fill: the Choices list, floating-ember tooltip and popover and the Milkdown menus are `#18181b` / `#171717` (`--fx-overlay`) in Modern and Mono, as the live popover, tooltip and select list are, and `base-200` in Original. Highlighted Milkdown menu items take the 10% accent tint there.
- Difference: in Original the live surfaces show no glow with `?post=0`; ours keep the glow that `THEME-GUIDE.md` section 8 specifies.

Instruments comparison (Alert Flash, Emergency Hex, Countdown):

- Eva's shell gives every `button`, `label` and button-like role `touch-action: manipulation` and no tap highlight. Under a `data-theme^="eva-"` root the theme gives the same to those, to native checkbox, radio, button, submit, reset and file inputs (the accordion and collapsible triggers among them), `summary`, the Choices trigger, `.collapse-title`, and links in `.menu`, `.navbar`, `.breadcrumbs` or classed `link`, `tab` or `btn` (`components.css`). Left to the browser on purpose: text fields (`auto`), select options (`option`, `role="option"`: not in Eva's list) and other links in running text. Drag surfaces such as the slider keep `none`. `demo-app/tests/acceptance/touch-test.ts` checks the elements on each demo page, plus anything else showing a pointer cursor, in all three themes. `pnpm screenshots` reports `touchAction`.
- Modern and Mono set type in the bundled `Geist Sans` (static `@fontsource/geist-sans`, 400 to 800). Before, the stack asked for `Geist`, which no bundled face declares, so every component fell back to a system sans. The fix applies to all components.
- The live page uses the variable `Geist` face. In the alert card the word is 1.071 of the card width against 1.054 live (Original: 0.700 against 0.701).
- Computed styles and box sizes were compared at 390px with touch, 800px and 1400px in all three themes, with the demo given the live shell's text styles and card widths. What still differs:
  - Modern and Mono: from the same static face, running text is up to 3px wider per label and up to 2% wider in the flash words, and the hex word's box is 1 to 4px shorter at the same width.
  - Font family lists differ by name only (the live site adds its own fallback faces and renames Shippori Mincho).
  - Emergency takeover: computed styles, tile layout and ignition delays match, apart from ACKNOWLEDGE, which is the gallery's button (a transparent noise layer and daisyUI's own transitions), and, in Modern and Mono, dock text boxes a few px wider (the bundled Geist). `useEvaEmergency` (a React hook) and the sound cues are not ported.
  - Demo shell, not the components: at 390px the 200px hex tile shrinks to its row (163px, live 144 to 154px). The header's theme switcher now scrolls in place, so Modern and Mono pages are 390px wide.
  - The live tempo lamps include a hidden `input`; ours are buttons with `role="radio"`.

Gauges and readouts (Meter, Level Bars, Stat Tile, Status Plate), `pnpm screenshots <name>`:

- Modern and Mono widths differ by up to a few px: the live page uses the variable `Geist` face, the demo the bundled static `Geist Sans`.
- Font family lists differ by the live site's fallback names only.
- The live Stat Tile's value row inherits the docs site's body type (14px, weight 460); the demo's inherits its own. The number and unit set their own type.
- The live specimens' controls (sliders, toggles, segmented control) are docs-site demo UI and are not ported; the demo shows fixed specimens and a plate tone switcher.

## E. Form controls against live Eva: differences left on purpose

Button, toggle group, badge, checkbox, radio, switch, slider, progress, input, textarea and select, in all three themes (2026-12-13). `scripts/controls.mjs` prints demo and live computed styles; `pnpm screenshots <name>` shows the pages.

- **Content and width.** The demo specimens use their own labels and fill a narrower column.
- **Docs-site page styles.** The live page sets `font-weight: 460`, `letter-spacing: -0.00563rem` and 14px type on `body`; controls without type of their own inherit them. Not part of the components, so not copied.
- **Script-only lines.** `scripts/controls.mjs` reads the element, so it also marks: text colour and type on controls that hold no text (checkbox, radio, switch, slider, progress), next/font's `… Fallback` family names, the live slider's thumb against the demo's whole range input, and the demo's transparent `box-shadow` layers.
- **Glow with effects off.** The script and `pnpm screenshots` open the live page with `?post=0`, which also removes its Original glows. With effects on, live Eva's primary and emergency buttons and emergency badge carry the same `box-shadow` as the demo.
- **Focus.** Rings match (Original 2px ink, Modern/Mono 1px accent, offset 2px). Live Eva's slider focuses a clipped, transparent input, so it shows no ring; the demo rings the range input. Toggle group and segmented control are one Tab stop with arrow keys, as live; the demo's radios are native.
- **Checkbox.** Eva's mark is a `■` glyph that sits about 1px low; ours is a centred 4px square.
- **Switch.** The live specimen puts each switch in a titled row; the demo uses a plain label.
- **Slider, thumb position (all themes).** The live thumb sits raised: its centre is 9px above the line and its bottom edge meets it. It is also left of the value (its right edge is at the value in Original, its centre 3px left in Modern and Mono). The demo centres the thumb on the line and on the value. Reason: Eva's stylesheet centres it (`top: 50%; transform: translate(-50%, -50%)`), and the live component adds an inline `translate: 0 -50%` and inline insets on top, so the offsets apply twice. We follow the stylesheet's intent.
- **Slider, fill height (Modern and Mono).** The live fill is 1px high, the same as the track; the demo draws a 3px run on the 1px track. Reason: Eva's theme stylesheet (`top: -1px; bottom: -1px`) and `THEME-GUIDE.md` section 4 give 3px, and the live component's inline `top: 0; bottom: 0` overrides it.
- **Slider, glow (Original).** The demo fill has no glow: it is a gradient on the track.
- **Progress.** The unmodified daisyUI bar is Eva's amber tone (Eva's component defaults to mint: use `progress-success`). `progress-grey`, `progress-sm` and `progress-lg` give Eva's fourth tone and its sizes. Eva's label, value, box and indeterminate sweep are not built.
- **Input.** The demo input sits in Eva's group with a CLR button, shown only while there is text, as live.
- **Select.** 16px more end padding for daisyUI's chevron, drawn as two triangles rather than `▾`. The open list has no kanji column.

Phase 2 widgets (2026-12-14): toast, segmented control, toggle group, input group, popover and alert dialog, compared in all three themes with `pnpm screenshots`. Left as they are: the live docs page's inherited body type (14px, weight 460) is not copied; the popover has no `aria-labelledby` (floating-ember's `Popover` takes no attributes for its panel); Tab on an open popover stays trapped on the panel, where live closes it and moves to the next control (floating-ember 0.2.0 always activates a focus trap, `@modal` only adds a scrim; Escape and outside click close it on both).

Sync parts (Scope, Phase Plot, Offset Strips, Sync Block; 2026-12-16), `pnpm screenshots <name>`, all three themes at 1440 and at 390px with touch:

- Every computed style matches live (colours, strokes, type sizes, weights, line-heights, letter-spacing, animation and reduced-motion) except the lines below.
- Font family lists differ by name only (live's fallback faces; `mincho` against `Shippori Mincho B1`; variable `Geist` against `Geist Sans`).
- Widths: the demo column is wider than the live card at 390px (342px against 302px in Original, 324px in Modern and Mono) and about 14px wider at 1440 in Modern and Mono. Drawing heights follow from the width, with the same aspect ratio. Sync Block's stacked height and its Modern/Mono header wrap at 390px follow from that width.
- The model is `SyncModel` (a class with a tracked `reading`) in place of React's `useSyncModel`; a part given `@model` shares its clock, otherwise it runs its own. The clock runs on `requestAnimationFrame` only while an observed drawing is on screen and the tab is visible; reduced motion and `@paused` draw still frames and a scenario change jumps to its end.
- The live "PLATES ON/OFF" switch is not documented; the demo's switch hides the header plate and the scope's alarm plate.


Button and dialog motion (`node scripts/motion.mjs`): both dialogs animate for 140ms like live, demo buttons press to 0.97 as live's do, and they drop their transition under reduced motion, where the press is instant. Without reduced motion the demo's buttons also ease colour, which live's button does not. Not compared: the reference also drops the transition under reduced motion on the accordion chevron, progress fill, popover and tooltip.

daisyUI's button styles on Eva's colours (`btn-outline`, `btn-soft`, `btn-dash`, `btn-ghost`, `btn-link`; Eva has none of them, so there is nothing to compare). `btn-primary`, `btn-error`, `btn-emergency`, `btn-neutral` and `btn-monolith` letter them in the plain button's ink (`scripts/class-names.mjs`), and they keep the plain button's fill and solid border, so `btn-dash` is not dashed and `btn-ghost` is not bare. A toggled `btn-link` (`btn-active`, `aria-pressed="true"` in a join, or a checked input) on `btn-primary`, `btn-error` or `btn-emergency` takes the same ink, at rest and hover. The lowest contrast measured on a toggled one is 3.36:1, `btn-error` and `btn-emergency` in Original, which is Eva's own pair for the plain button; in Modern it is 3.80:1 on the same two, and Mono does not go below 10:1. Disabled buttons, and toggled ones in the other four styles, were left as they were. A standalone Toggle (`aria-pressed` outside a join) with `btn-link` is readable on the three, pressed or not (4.26:1 at the lowest, at rest). `btn-success`, `btn-nominal` and `btn-info` stay readable with all five (measured at rest and hover): in Original their labels match the plain button's. In Modern and Mono the plain button is white, and at rest these five letter in the role colour instead (grey for success and nominal; blue for info in Modern, 4.03:1, the lowest; light grey for info in Mono); on hover some of them still differ from the plain button, mostly `btn-link`.

## F. Local style check: form controls and the button join (2026-12-17)

The rows for `button` and `badge` are here because this check's added properties print them too.

`pnpm check:styles join toggle-group input select checkbox radio switch slider file-input fieldset` compares the reference CSS with the theme in all three themes at 1440 and 390 touch.

**No counterpart in the reference styles.** Their readings are frozen or borrowed, not proof of parity:

- **File input.** Eva has none. The frame is compared with `.eu-input` (THEME-GUIDE D7). The file button is frozen only.
- **Fieldset hint** (`p.label`). Frozen only. The fieldset, legend and label are compared with `.eu-field` and `.eu-field-label`.
- **Button join** (`.join > .join-item`). Eva has no joined button group. Each item is compared with `.eu-btn`. Eva's own joined control, `.eu-seg`, is compared with `.eva-seg` in the same oracle.

The Flow fixture compares settled cells and listings, stack frames and tags,
weighted SVG edges, the packet and scan paint, the zoom button and the three
gallery controls. It lets the finite strike finish so the breached cell reads
as settled red in Original and Modern and grey with a white inset stripe in Mono. The built
browser check covers the transient strike separately.

**Fixed by this check:** the switch thumb now slides 120ms (none under reduced motion); checkbox, switch and select trigger ease colours over 120ms and scale to 0.97 while pressed; select options no longer transition; checkbox, radio, switch, row, label, clear button and segmented item take `touch-action: manipulation` and no tap highlight; text fields leave `touch-action` to the browser; the slider takes `ew-resize` and `touch-action: none` and is 21px high in Original; select options take Eva's 1.1 line-height in Original; the file input takes the field's 1.4 line-height and 36px height; the select trigger and options take `cursor: pointer`; the open list has 2px between rows and is at least 230px wide; options have a 14px marker column, an 8px gap and do not wrap; the switch row gap is 12px; buttons (join items with them) and badges do not wrap; a disabled button shows `not-allowed`; the field legend shows the default cursor and a field label wraps; `.label` is 12px in Original; `.fieldset` has no block padding.

**Gaps left, every line `--update` prints.** Quoted values read reference / demo. A property's row also covers its `reduced.` reading.

| component, part | property | reason |
|---|---|---|
| checkbox, radio, switch boxes, thumbs and marks | `color`, `borderTopColor`, `fontFamily`, `fontSize` | These elements hold no text and draw no border of that colour, so nothing is painted. The reference buttons show the UA's Arial and black. |
| checkbox, radio mark | `transitionProperty` (`all` / `none`) | Both have a duration of 0s. The check mark's size is not compared: Eva's is a `■` glyph, ours a 4px square (§E). |
| input group, grouped field (Modern, Mono) | `borderTopColor` | The border width is 0. |
| checkbox, radio, switch boxes, thumbs and marks; slider control, track, thumb | `lineHeight` `normal` / 24px (check mark 11px / 12px) | They hold no text. The demo inherits the page's 1.5; the reference fixture sets none. Sizes are fixed. |
| checkbox, radio, switch rows; segments; input group | `lineHeight` `normal` / 24px | Wrappers with no text of their own. Every text child sets its own line-height, and the row heights match. |
| fieldset frame | `lineHeight` `normal` / 18px | Neither side sets one. The demo's 18px is its own 12px font at the page's 1.5. |
| select content | `lineHeight` `normal` / 14px | Inherited from the trigger. Each option sets its own. |
| button, join item, switch and thumbs, file input field, select trigger, content, options and option marker | `userSelect` `auto` / `none` | daisyUI stops a press or drag from selecting a control's text. Kept. |
| badge, field legend and label, input fields, select trigger | `rowGap`, `columnGap` `normal` / 6px or 8px | daisyUI's gap for an icon or control beside the text. These hold one run of text or none, so nothing is spaced. A badge or label given an icon will space it; Eva's would not. |
| input fields, select trigger | `whiteSpace` `normal` / `nowrap` | A single-line field and a closed select never wrap. |
| file input field | `whiteSpace` `normal` / `pre`, `cursor` `text` / `pointer`, `touchAction` `auto` / `manipulation` | The field is a button that opens the file picker, not a place to type, so it takes what Eva gives buttons. The reference side is the text field. |
| select trigger | `paddingRight` 12px / 28px | Room for daisyUI's chevron (§E). |
| select trigger, option, content | `minHeight` | daisyUI's 24px floor; the trigger's rendered height matches. |
| select option marker | `minHeight` `auto` / 0 | Eva's marker is a `span`; ours is the option's `::checkmark`. Neither sets a minimum height. |
| select option | `transitionProperty` (`all` / `none`) | Both have a duration of 0s. |
| select content | `minWidth` 230px / 0 | `anchor-size()` has no value while the list is closed. `node scripts/popups.mjs` opens it under a 120px trigger and reads 230px. |
| select content | `fontSize`, `fontWeight`, `letterSpacing` | Inherited from the trigger; each option sets its own type. |
| slider control, track, thumb | `color`, `borderTopColor` | The range has no text or border; `color` is what daisyUI draws with. |
| slider control | `paddingTop`, `paddingBottom` 8px / 0 | Eva pads its control around the track. A native range centres the track in its own height, so the theme sets a height and no padding. |
| slider control (Modern, Mono) | `boxHeight` 17px / 18px | Eva's control, 8px padding around a 1px track, is shorter than its 18px thumb. A native range cannot let the thumb overflow, so it stays 18px. |
| slider track | `backgroundColor`, `backgroundImage`, `height` 1px / 3px (Modern, Mono), `minHeight` | The fill is a gradient on the track (§E); Modern and Mono draw a 3px run on a 1px line in one 3px box. |
| slider thumb (Modern, Mono) | `focus` 2px ink / 1px accent | The demo rings the range input, by the reference's `input` rule. The reference fixture's thumb is a `div`; live Eva shows no ring (§E). |
| switch on (Original) | `backgroundColor` | The same mint at 22%, written in `oklab`. |
| switch thumbs | `minHeight` 0 / `auto` | Both size the same 16px box. |
| file input field | `padding` | daisyUI draws the file button flush inside the frame. |
| fieldset frame | `display` flex / grid, `fontSize` | daisyUI's fieldset is a one-column grid; every child sets its own type. |
| fieldset legend | `minHeight` 0 / `auto` | Neither gives the legend a minimum height. |
| segmented item | `pressReduced` 0.97 / none | We drop the press movement under reduced motion, which the reference's comment intends and `demo-app` tests assert. Its computed style keeps 0.97, because the press rule outranks the reduced one. Checkbox, switch and select trigger follow the computed style. |
| toggle group (`toggle-group`) | `pressReduced` 0.97 / none; `userSelect` `auto` / `none` | As the segmented item and the button. |
| toggle group | `minHeight` `auto` / `0` (Modern, Mono at 1440px); the group's `lineHeight` `normal` / 24px and `border*Style` `none` / `solid` | Neither paints or moves anything: the buttons fill a one-line row, the group holds no text and its borders are 0 wide (preflight). |
| button, join item | `transitionProperty`, `transitionDuration` (without reduced motion; under it both read `0s`) | The button's own transition, recorded in `verify-eva-ui` (compare-with-live). |

The check does not open the select list or hover an option (`node scripts/popups.mjs` covers the highlight), and it does not read the slider's Firefox pseudo-elements.

## G. Local style check: feedback, data and navigation (2026-12-18)

`pnpm check:styles alert hazard progress tooltip toast dialog alert-dialog popover dropdown tabs accordion collapsible card table stat kbd navbar link divider`. Open and selected states are static markup.

**No counterpart in the reference styles.** Frozen only, not proof of parity: **stat**, **divider**, the plain **card** (`.card`, body, title; Eva's episode, monolith and chamber cards are compared). **Menu** has no counterpart and no oracle of its own. The **dropdown** is compared with Eva's select list. The floating-ember tooltip and popover panels are compared with `.eu-tooltip` and `.eu-popover`. The data grid is an addon and is left out.

**Partial counterpart, frozen.** The reference sets a few properties for **link**, **kbd** and **navbar** items, but has no element to hold the rest, so these parts are frozen and the properties below are not compared. The demo reads the same today (checked by hand against the reference rule):

| part | what the reference sets | where |
|---|---|---|
| link, navbar item | focus ring: 2px ink, offset 2px (Original); 1px yellow, offset 2px (Modern, Mono) | `.eu-shell a:focus-visible` (evangelion.css:768), `.eu-shell[data-fui]` (themes:802) |
| kbd | Modern and Mono: 1px border in `--fx-line-2`, radius `--fx-radius`, no shadow. Original: no rule | `.eu-kbd` in the themes frame list (themes:360) |
| navbar item | the site top bar's `.eu-top-nav-btn` takes the 120ms colour ease, the 0.97 press and `manipulation` touch action. It is the site's own bar, not a navbar component | evangelion.css:794-811 |

The reference pages have no box-sizing reset, so the progress track, hazard bars and show cards set `border-box` in the fixture, as Tailwind's reset does on the live page.

**Fixed by this check:** the accordion chevron turns with `transform` and takes no transition under reduced motion, as `.eu-acc-chevron` does (it kept a 120ms `rotate` ease; the closed and open chevrons are now parts); tabs ease 120ms and press to 0.97; table text takes 1.4 line-height and heads wrap; dropdown items take the select option's padding, type, cursor and no-wrap, with 4px list padding and no ease; accordion and collapse open at once; the accordion header eases 120ms, takes 1.1 line-height and presses to 0.99; the Modern and Mono accordion ring is 1px accent; collapsible key rows are muted with ink values; the collapsible title is tracked 0.06em; the tooltip eases 130ms and the progress fill 160ms; the Modern and Mono alert dialog casts the floating shadow.

**Gaps left, every line `--update` prints.** Values read reference / demo. A property's row also covers its `reduced.` reading.

| component, part | property | reason |
|---|---|---|
| wrappers: alert, popover popup, table frame | `fontFamily`, `fontSize`, `lineHeight` | These boxes hold no text of their own, or the demo sets on the box the type its only text child uses. Each text part is compared. The reference fixture sets no line-height, the demo page 1.5. |
| wrappers: accordion, alert-dialog, dialog, hazard, progress, tabs, toast, collapsible, episode and monolith cards | `lineHeight` | As above. |
| collapsible head and panel | `fontSize` | As above. |
| collapsible panel | `fontFamily` | As above. |
| Original: collapsible head | `fontWeight`, `letterSpacing` | As above: the header box carries no text; the title does. |
| Original: alert, popover, dialog and alert-dialog titles, tabs, table head, collapsible head and title | `textTransform` `none` / `uppercase` | Read from the live page (computed, Original theme, 2026-12-18): the alert, dialog, alert-dialog and popover titles, the tabs, the table heads and the collapsible head and title all compute `none`. Their text is written in capitals in the live markup (`EXTERNAL UMBILICAL…`, `ENTRY PLUG CONFIGURATION`). The demo's text is mixed case, so it capitalises with CSS and shows the same capitals. Deliberate; if the demo's strings become capitals, remove the rule. |
| alert | `boxShadow`, `paddingLeft`, `backgroundImage` | The rail and hazard column are an inset shadow and a background on the box, not an element (§E). |
| alert | `rowGap`, `columnGap` `normal` / 16px | daisyUI's grid gap. The alert has one child. |
| accordion, collapsible frames (Modern, Mono) | `backgroundColor` card / card-2 | The reference gives card-2 to a list nested in a panel, which is where the gallery's specimens sit. |
| accordion panel, collapsible | `minHeight`, `transitionProperty` (`all` / `none`) | Both have no duration. |
| collapsible head, title | `cursor`, `touchAction` | The whole header toggles; in Eva only its button does. |
| collapsible row | `rowGap`, `columnGap` `normal` / 12px | A floor between key and value. `space-between` sets the real gap. |
| dialog, alert-dialog frame | `transitionProperty` (`transform` / `scale`), `minHeight` | The same 96% ease, on the `scale` property. |
| dialog backdrop | `transitionProperty`, `transitionDuration` | The `.modal` holds the top layer until the box has eased out. |
| popover, floating tooltip, tooltip | `transitionProperty` | The same 130ms fade and scale under other property names; the CSS tooltip is daisyUI's pseudo-element. |
| tooltip | `transitionDuration` `0.13s, 0.13s` / `0.13s` | The same 130ms; Chrome prints one value where the pseudo-element's properties share it. |
| chamber cards | `fontFamily`, `fontSize`, `lineHeight` | The reference button shows the UA's Arial; every text child sets its own type. |
| chamber cards | `focus` | The clip would cut an outset ring off, so the ring is inset in the card's ink. |
| chamber, episode, monolith cards | `transitionProperty` (`all` / `none`) | Both have no duration. |
| dropdown list | `fontSize`, `lineHeight` | The list holds only items, which are compared. |
| dropdown items | `minHeight`, `userSelect`, `touchAction` | Items are buttons and links in a menu: daisyUI stops text selection, and they take the shared press behaviour. |
| dropdown list and items | `transitionProperty` (`all` / `none`) | Both have no duration. |
| progress track and fill | `color`, `borderTopColor` | `color` is what `<progress>` draws its fill with. No text, and no border of that colour is painted. |
| progress | `minHeight` `auto` / 0 | Neither sets one. |
| progress fill | `transitionProperty` `width` / `inline-size` | The same axis, as Chrome names it for the value box. |
| table head | `backgroundColor`, `borderTopColor` | The head fill is on `thead`, not each `th`; no top border is drawn. |
| table cells | `borderTopColor` | No top border is drawn. |
| table last cell | `boxHeight` 36px / 37px | Collapsed borders sit on rows in daisyUI and on cells in Eva, so the last row takes the shared hairline differently. |
| tabs | `borderTopColor` | The border width is 0. |
| tabs | `pressReduced` 0.97 / none | As the segmented item: no press movement under reduced motion. |
| tabs | `userSelect` `auto` / `none` | daisyUI's, as on buttons. |
| toast dismiss | `fontFamily`, `fontSize`, `lineHeight` | The reference button shows the UA's Arial; ours sets 14px/20px for the × glyph. |

The reference's reduced-motion list (evangelion.css:821) maps to parts: `.eu-btn` button, `.eu-acc-chevron` accordion chevrons, `.eu-prog-fill` progress fills, `.eu-dialog`, `.eu-popover`, `.eu-tooltip` their frames; `.eu-switch-thumb` is in the form controls; `.eu-sidebar` has no demo counterpart. The toast's reduced rule (evangelion.css:707) is read as the toast's resting transition. The toast's `@starting-style` entry is not read: the check reads resting styles.

The check reads the accordion ring from the box around daisyUI's input, and does not hold the mouse on an accordion header (its input covers it). While it holds the mouse on a part it hides the other components, so an open popup cannot take the press. Dialog, dropdown and tooltip opening are driven by `node scripts/popups.mjs`.

## H. Local style check: instruments (2026-12-18)

`pnpm check:styles alert-flash emergency-hex emergency countdown connectors sync-block offset-strips scope phase-plot topo-map flow meter level-bars stat-tile status-plate hex-field waveform area-chart bar-chart line-chart system-map`. The demo components use Eva's own class names and markup, so each part is the same element on both sides. The Alert Flash, Emergency Hex, Emergency, Countdown, Connectors, Sync Block and Offset Strips fixtures pause every animation at its first frame (a resting read of a blinking part would otherwise depend on the clock; the animation properties themselves are still read), gives the fixture `box-sizing: border-box` and `font: inherit` on buttons (the live page's Tailwind reset, which the reference page lacks) and takes the reference page's 8px body margin back, so a width in `cqw` is the same on both sides. The fixtures hold the Alert Flash cards in three variants and their parts, the tile in three tones, lit and igniting, the emergency takeover open (dialog, wall in each pulse, tile, scanline, dock, head, title, code, message, ACKNOWLEDGE), the countdown in both power states, and the connector wall in both variants (bar, tab, halves, latch, labels, traces, plate). Tab focus is read on the lamps, power boxes, bars and the wall.

The Meter, Level Bars, Stat Tile, Status Plate, Hex Field and Waveform fixtures read the static parts of each in Eva's class names. The two canvases are read by box only; their drawing is `scripts/canvases.mjs`. Status Plate's only gaps are the preflight border styles.

The Area, Bar and Line Chart fixtures read the static parts of each card in Eva's class names with fixed geometry: the card, head, title, range toggle (with keyboard focus and press), status lines and tags, the grid, rulers, floor and axis text, every series tone of the areas, lines, bars and dots, the gradient stops, capsules, impact cap, ceiling (resting, spiking, struck), limit, alarm boxes, cursor, tooltip, legend, footer and the gallery grid. The bar fixture holds a resting, a spiking and a struck card. Where the components compute the geometry from data is covered by the rendering tests. All reference and demo differences are in the table below. Hover over the plot only mounts the cursor and tooltip, which the fixtures mount directly.

The Scope fixture reads a standalone scope with a channel out (frame, plot ground, both grid weights, the reference, a locked, drifting and out channel trace, the captions and scale, and the alarm plate with both lines) and a locked one whose plate is hidden. It is 560px wide at 1440px and 342px at 390px. Its traces are fixed paths; the rendering tests cover the live geometry.

The Phase Plot fixture reads a standalone plot with one channel each in lock, drift (negative offset) and out: the frame, captions, unit, channel labels, leads and endpoints, the limit band and edge, the axis, a major, minor and zero tick, and the scale numbers. It is 560px wide at 1440px and 342px at 390px. Its geometry is fixed, so the comparison measures CSS; the rendering tests cover where the model puts leads and endpoints.

The Sync Block fixture reads the header, three status plate tones, all four readouts, and the plot grid with Phase Plot, Scope and Offset Strips. The locked Worst Offset tile uses the default tone. At 1440px the plot grid has two columns and the strips span both. At 390px it stacks the three drawings with an 18px row gap and uses compact strips. The standalone fixture uses the gallery's 716px cap and switches to a 342px compact strip at 390px with a coarse pointer. In both layouts it reads the paint of the threshold edges, both history strokes, the NOW tick and label, and the tag in each channel state. Eva applies `data-zero` to the NOW label only. The Ember tick uses the same stroke as the other time ticks. Browser tests render Offset Strips at 716px and 342px, verify both threshold edges in each row, and resolve each stroke's computed clip URL to check the band and both outer regions. The tests also drive the gallery's Scenario controls and check shared readings, recoloring and reduced motion.

The Topo Map fixture covers the local elevation matrix and framed flat datum at 1440px and 390px with touch in Original, Modern, and Mono. It reads both maps' root, stage, canvas, floating camera and zoom controls, and HUD. The matrix also covers the ruler, marker hotspot, pin brackets, and pinned callout. The fixture holds projected positions fixed so the comparison measures CSS. The flat grid and frame are drawn in WebGL. The demo test drives the matrix's marker callouts and checks the ruler's derived endpoints and intermediate ticks. Further specimens hold the header strip with its badges in five tones, the readout panel, the footer, the WebGL fallback, and the fullscreen placeholder, dialog (open and ending), backdrop, stage, exit button and footer.

The gallery's region selector, toggles, coordinates form and error message have no reference source; the `region-*` parts freeze the demo's computed styles and compare nothing.

A third Topo Map specimen holds a zone label in each of the five tones, at a fixed projected position. The zones themselves are drawn in WebGL, so the browser tests read their pixels. The labels add no gap property of their own: only the preflight border style differs.

The load status line (`LOADING…`, `ELEVATION UNAVAILABLE`), both on the telemetry line and alone, is read by a further specimen; only the preflight border style differs there.

A fourth specimen holds the layer legend with one item per swatch tone (mint, amber, yellow, red, blue). Its gaps are the inherited body type on the legend box and the preflight border style; the panel, its items and swatches otherwise match in all three themes at both widths. The layer planes are drawn in WebGL, so the browser tests read their pixels. One known overlap, inherited from the reference CSS, which places the legend top left and the headerless camera buttons top right with no phone rule for either: on a 342px stage in Modern and Mono the six buttons (STACK adds one) cover the last 20px of a long legend label such as INDEX GRID. A header (`@header`) moves the buttons out of the map.

The System Map fixture reads two drawings in Eva's class names at fixed coordinates, a triad and a ring, plus the demo meta line and the overview card. It holds the root and svg, the group frame and label, every bar state in both layouts, the trace, packets and link labels, a slab in each status (with its shape, label, value and breach blocks), selected nodes, the centre plate, the verdict plates and marks, the file block, the title and the result chips. On the slabs and centre plates it also reads the outline after Tab, the press scale, the cursor, and the shape's stroke while hovered (`hover.*`) and Tab-focused (`focused.*`); at 390px with touch the hover rules do not apply on either side. Eva's System Map rules have no animation, transition or `max-width` query. The component's motion is JavaScript and covered by the browser tests. The layout and RESET/FAIL controls of the gallery are the segmented control and buttons read in §F.

**Fixed by this check:**
- Modern and Mono ringed a focused node with the quiet 1px yellow outline. Eva quiets only buttons, links and fields, so its `tabindex="0"` nodes keep the 2px ink outline.
- `.eu-dash-sysmap`, the frame Eva's overview card puts round a map, was not ported.
- Modern and Mono set the flash words, tags and caution tag, and the hex word, in `var(--eva-wide), sans-serif`, as Eva does (the demo kept the Original fallback names `Arial Narrow` and `Arial Black`).
- Modern and Mono notes and vertical labels on the connector wall take 0.03em tracking (the demo kept the base 0.02em).
- `evangelion-connectors.css` also holds Eva's phone and touch rules for other components. They are now in the reference page, so the check sees them: tables tighten at 600px (11.5px type, 8px 7px cells, 11px head with 0.04em in Original); a four-option segmented control or tab row is a 2 x 2 grid; segmented items and tabs are 36px high, 32px on touch (the tab had no touch height). All three are in `components.css` and parts `join` `segments-four`, `tabs` `list-four` read them.

**No counterpart in the demo.** `.eu-hex-cluster` and `.eu-hex-row` are layout classes of Eva's docs page; the gallery lays the tiles out with utilities (`instruments.gts`). They are read for the record only.

**Gaps left, checked by `node scripts/check-gaps.mjs`.** It reads the oracle files and fails when a printed gap has no row here, or a row names a gap that is gone. Values read reference / demo. A property's row also covers its `reduced.` reading.

| component | property | reason |
|---|---|---|
| alert-flash, connectors, countdown, emergency, emergency-hex | `lineHeight` | Wrappers and parts that hold no text of their own (cards, bands, tracks, bars, svg, rows). The reference fixture sets no line-height (`normal`); the demo page's 1.5 gives 24px. Every text part sets its own line-height and is compared (the flash word 0.86, the hex word's `normal` / 36px is the SVG text's inherited value and draws nothing). |
| emergency | `fontSize`, `fontWeight`, `letterSpacing` | The dialog, wall, tile, scanline, dock and head inherit the page's type: the reference fixture page is 16px / 400, the demo page 14px / 460 / -0.09px (the same body type as the live docs page, §D). Each text part sets its own type and matches. |
| emergency | `transitionProperty`, `transitionDuration`, `userSelect` | ACKNOWLEDGE is the gallery's `btn btn-emergency` (daisyUI's colour, filter and `scale` ease at 120ms and no text selection). Eva's `eu-btn` animates `transform` for 0.1s. Recorded for the button in §F. |
| countdown | `pressReduced` | The lamp and the power box press to 0.97. Under reduced motion the demo drops the press, as the segmented item does (§F); the reference keeps its computed `scale`. |
| emergency-hex | `position`, `width`, `height`, `aspectRatio`, `display`, `alignItems`, `flexWrap`, `rowGap`, `columnGap` | `eu-hex-cluster` and `eu-hex-row` are docs-page layout classes with no demo counterpart (see above). The demo's tile sizes come from its `@size` argument. |
| alert-flash, connectors, countdown, emergency, emergency-hex, sync-block, offset-strips, scope, phase-plot, meter, level-bars, stat-tile, status-plate, hex-field, waveform, area-chart, bar-chart, line-chart, system-map | `borderTopStyle`, `borderBottomStyle`, `borderLeftStyle` | The demo's Tailwind reset gives unstyled sides a zero-width solid border. The reference fixture leaves those sides as `none`. Painted border widths and colors agree. |
| sync-block, offset-strips, scope, phase-plot | `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing` | The local reference fixture inherits browser body type on wrappers and SVG shapes. The demo uses the live page's inherited 14px, weight 460, 20px line-height and −0.09px tracking. The latter also reaches parts whose own font rules omit letter spacing, such as the small units and strip readings. On the Scope, size, weight and line-height reach only parts that paint no text (the root, the alarm groups and SVG shapes). The −0.09px tracking also reaches the scale numbers, whose font rule sets no letter spacing. On the Phase Plot, size, weight and line-height likewise reach only parts that paint no text (the root, band, limit, axis, ticks, leads and endpoints), and the tracking reaches the scale numbers. |
| system-map | `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing` | The reference fixture inherits browser body type (16px, 400, `normal`). The port sets the live page's 14px / 460 / 20px / −0.09px on `.eu-sysmap`, and the demo page's 1.5 line-height (24px) reaches the demo wrapper and the overview card. Shapes and wrappers paint no text of their own. Every label sets its size; the −0.09px tracking also reaches the verdict kanji and marks, whose rules set none, as it does on the live page. |
| topo-map | `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing` | The reference fixture inherits browser body type. The port uses the live page's 14px / 460 / 20px / −0.09px. Modern and Mono callout names inherit that type and apply 0.05em tracking. Ruler values and callout metadata inherit tracking while setting their own font size and line height. |
| topo-map | `width`, `height`, `left`, `right`, `bottom` | The inherited type above changes the intrinsic ruler and callout sizes. This moves the ruler's computed left edge and the callout's computed right and bottom edges. The explicit offsets and viewport sizes match. |
| topo-map | `borderTopStyle`, `borderRightStyle`, `borderBottomStyle`, `borderLeftStyle` | Tailwind preflight gives unstyled edges a zero-width solid border. The reference computes `none` there, with the same zero width. |
| topo-map | `marginLeft` | The header's right cluster takes `margin-left: auto`, so the used margin is what the title and cluster leave. Their text widths follow the inherited type above. |
| topo-map | `appearance` | Tailwind preflight sets `button` on marker hotspots, while the reference leaves `auto`. Both paint transparent buttons with no native border. The camera controls explicitly use `none` on both sides. |
| flow | `lineHeight`, `fontSize`, `minHeight` | Unlabelled graph boxes and SVG paths inherit the reference fixture’s normal line-height and the demo reset’s 24px. The zoom text takes the reference browser button defaults (13.333px, normal and 0 minimum height) and the demo reset’s 16px, 24px and auto. The zoom button is 24px square on both sides. |
| flow | `fontFamily` | The reference Flow zoom button uses the browser’s Arial. The demo inherits the Flow face. In Modern and Mono both sides load Geist Sans first for Flow text. The demo lists Archivo after its bundled Geist fallback stack. |
| flow | `borderTopStyle`, `borderRightStyle`, `borderBottomStyle`, `borderLeftStyle` | Tailwind resets unpainted borders to zero-width solid. Reference unpainted borders compute to none. |
| flow | `cursor`, `touchAction` | The reference stack and listing advertise node dragging with grab. The interactive demo advertises canvas panning on the frame and activation on the cell. Cells use pointer and manipulation to support mouse and touch activation. |
| flow | `flexShrink`, `userSelect`, `transitionProperty`, `transitionDuration` | DaisyUI gallery buttons use 0 flex shrink and disable selection. The reference uses 1 flex shrink and auto selection. The demo eases colour and filter in addition to the press. The held scale is 0.97 for gallery buttons and 0.94 for the camera button on both sides. |
| flow | `animationName` | In reduced motion the local Modern and Mono reference’s more specific line-fall rule leaves the name eu-flow-line-fall-fui set. The reverse packet selector in the local reference likewise leaves eu-flow-packet-rev set in all three themes. The demo clears both animation names under reduced motion. |
| meter, level-bars, stat-tile | `lineHeight` | The reference fixture inherits `normal` for wrappers and paint-only parts, including tracks, fills, bars, and the Stat Tile value wrapper. The demo inherits Tailwind's 1.5 at 16px, which computes to 24px on those elements. |
| hex-field, waveform | `lineHeight` | Reference roots and wrappers inherit `normal`. The demo sets 20px on `.eu-atf` and `.eu-wf` in `instruments.css` to reproduce the live page's typography. Their canvases and wrappers inherit it. |
| hex-field, waveform | `fontSize`, `fontWeight`, `letterSpacing` | The reference roots and wrappers inherit 16px / 400 / normal from the fixture page. The demo sets 14px / 460 / -0.09px directly on `.eu-atf` and `.eu-wf` in `instruments.css` to reproduce the live page's typography (§D). Descendants without type declarations, including the bands, stage, canvas, plates, head, readout box and plot, inherit those values from the roots. Parts that carry text (nameplate, tags, alarm word, headline, unit, title, sub, readout, legend) set their own type and match, except the few that leave `letterSpacing` unset (Hex Field alarm line and Waveform subtitle, readout value and unit), which inherit the same -0.09px. |
| meter | `animationName`, `animationDuration`, `animationIterationCount`, `animationTimingFunction`, `opacity`, `width` | Eva's `data-indeterminate` fill (a 32% block that sweeps the track, 0.35 opacity and full width under reduced motion) belongs to Eva's Progress. The demo draws progress with daisyUI's `progress` (§G), and `EvaMeter` has no indeterminate mode, so the fixture's `fill-indeterminate` part has no counterpart. The demo reading is a full-width fallback because the indeterminate fixture supplies no determinate width (328px, equal to the track in Original at 1440px). |
| area-chart, bar-chart, line-chart | `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing` | The reference card inherits the fixture page's type (16px / 400 / normal). `charts.css` sets 14px / 460 / 20px / -0.09px on `.eu-ac` to reproduce the live page's inherited type (§D). Wrappers and paint-only SVG shapes inherit all four. Text parts set their own size and weight and match; those that leave `letterSpacing` unset take the -0.09px. The gallery grid sits outside the card and takes the demo page's 24px line-height. |
| area-chart, bar-chart, line-chart | `gridTemplateColumns` | The tooltip row is `9px 1fr auto`. The -0.09px tracking above narrows the value, so the label track is about 0.27px wider and the value track that much narrower. |

## I. Accessibility: keyboard, focus and reduced motion (2026-12-23)

`node scripts/a11y.mjs` tabs through every gallery page and the opened dialogs, menus, popover, toast, emergency takeover and Topo Map fullscreen, in all three themes at 1440px. `node scripts/reduced-motion.mjs` watches every `[data-component]` section with and without reduced motion, then what the charts do on entry and on SPIKE and what the Emergency takeover does once raised.

### Focus ring

The ring is what the reference CSS cascade gives. Eva's ring is 2px `--eu-ink`, offset 2px, on `button`, `a`, `input`, `textarea` and `[tabindex="0"]`. Modern and Mono narrow it to 1px `--fx-yellow` on the first four only, so a focusable div or SVG group keeps the 2px ink ring there.

| Part | Original | Modern and Mono |
|---|---|---|
| Connector wall | 2px `#fff`, offset -2px | same |
| Connector bar | 2px `#fff`, offset 2px | 1px yellow, offset 1px |
| Countdown lamps, Toggle Group, Segmented Control, chart range | 2px ink | 1px yellow |
| Logic Flow node | 1px mint line round the box, offset 4px | 1px yellow-mid |
| Logic Flow cell switch | 2px ink | 2px ink |
| System Map slab and core | 2px ink, plus the select stroke | 2px ink, plus the white stroke |

The reference declares an amber ring on `.eu-ac-range`, but `.eu-shell button:focus-visible` outranks it, so the range buttons show the ink ring. `--eu-chart-focus` is therefore never seen in the gallery.

### Differences from the reference

- Logic Flow nodes have an accessible name (the stack name or listing title). React Flow gives them none.
- Accordion and collapsible: daisyUI's toggle is an invisible input over the item, so the ring is on the whole item, not on a header button.
- Third-party widgets have no Eva counterpart. The data grid and the Markdown editor show the ring on their frame, because their content covers a ring on the focused element. The demo names them, the Choices selects and the popover.
- Ring edges cut by the connector wall, the flow canvas or the Topo Map stage are Eva's own geometry. The check fails only when at most one side can be left.
- Not fixed: Milkdown Crepe's controls inside the editor (table handles, code language and copy buttons) are not all reachable with Tab. They are part of the editor's content.
- The gallery's Markdown editor takes Tab and Shift+Tab away from Milkdown, so keyboard users can leave it: Tab cannot indent list items or code, or move between table cells. Tab passes the code block's and table's buttons on the way out; Shift+Tab leaves in one press.
- Not checked: area and line chart scrubbing and the Topo Map orbit drag are pointer gestures with no keyboard form, as in the reference.

### Reduced motion

At rest, with nothing clicked:

| Component | Without the setting | Reduced |
|---|---|---|
| alert-flash, connectors, phase-plot, scope, offset-strips, sync-block, system-map, topo-map, hex-field, waveform | moves | still |
| line-chart | Original: the alarm boxes blink. Modern and Mono: still, as their alarm does not blink | still |
| countdown | counts | still counts: it is a clock, and the reference gives its numerals no reduced-motion rule. The countdown engine is not in `reference/`, so this is judged from the CSS |
| every other section | still at rest | still at rest |

On entry or once triggered, the same in all three themes unless noted:

| Component | Without the setting | Reduced | Checked by |
|---|---|---|---|
| Bar chart, on entry | columns rise, readouts switch on; Modern and Mono also grow the columns | none starts | `reduced-motion.mjs` (`bar-chart entry`) |
| Bar chart, SPIKE | columns surge and the alert columns blink | no animation, the pixels hold | `reduced-motion.mjs` (`bar-chart spike`) |
| Line chart, on entry | the lines draw in; in Original the readouts switch on and the alarm blinks | none starts | `reduced-motion.mjs` (`line-chart entry`) |
| Area chart, on entry | still: it has no entry animation | still | `reduced-motion.mjs` (the at-rest row) |
| Emergency takeover, once raised | the wall fills, plates cut on and strobe, the dock slides in | no animation, the pixels hold | `reduced-motion.mjs` (`emergency takeover`) |
| Logic Flow, after INTRUSION | packets travel, cells strike, the Q-prog listing scans and its lines fall | no animation starts, packets and lines have `animation-name: none` | `flow-motion.mjs`, at 1440px and 390px |

The check rasterises in software (`--disable-gpu-rasterization`). On the GPU, Chrome sometimes anti-aliased the same text and 1px lines differently from one screenshot to the next in Original's connectors, offset strips and sync block, with no animation running and no DOM change, which read as movement. It also fails when the countdown or a component in the first row stops moving without the setting, or when a triggered animation above does not start without it. `flow-motion.mjs` takes the URL of a running demo server.

Press and hover transitions are compared by `pnpm check:styles` (`reducedMotion:` lines) and `node scripts/popups.mjs`.
