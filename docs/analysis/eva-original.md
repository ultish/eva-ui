# EVA-UI "Original" theme: design-token reference

Source: `/Users/jxhui/Developer/eva/reference/evangelion-react/` (MIT). Read: `styles/evangelion.css` (833 lines, all values below come from it unless stated), `shell.tsx`, `theme.tsx`, `fonts.ts`. Line numbers refer to `evangelion.css`.

Original = `.eu-shell` with NO `data-fui` attribute. `EvaShell` (shell.tsx) renders `data-theme="amber"` for `theme="original"` and `data-fui` only for modern/mono. `data-halation="off"` is set when `postProcessing` is false or theme is mono. Modern/Mono live in `styles/evangelion-themes.css`, scoped to `.eu-shell[data-fui]` (stacked 2-3x for specificity), and override the same `--eu-*` tokens plus `--fx-*` ones; they do not touch Original.

Structure: `.eva-root` (outer, gets the font variables) > `.eu-shell` (tokens, `data-theme`, `data-halation`).

Important: `EvaShell` only ever emits `data-theme="amber"` for Original. The red / episode-bw / sound-only blocks exist in CSS (they are the "four authentic Evangelion themes") but nothing in shell.tsx or theme.tsx selects them. They are applied by setting `data-theme` yourself. `data-theme="amber"` has no CSS rule of its own; amber is simply the `.eu-shell` default.

---

## 1. Token inventory

### 1.1 Colour and effect tokens (set on `.eu-shell`, lines 43-58)

| Token | amber (default) | red | episode-bw | sound-only | halation off |
|---|---|---|---|---|---|
| `--eu-bg` | `#060405` | `#050203` | `#050505` | `#070709` | unchanged |
| `--eu-surface` | `#0b0607` | `#0a0304` | `#0a0a0a` | `#0d0d11` | unchanged |
| `--eu-surface-2` | `#12090a` | `#160506` | `#141414` | `#15151b` | unchanged |
| `--eu-accent` | `#f08724` | `#ff2218` | `#f4f1ea` | `#e6e4de` | unchanged |
| `--eu-accent-ink` | `#060405` | `#2c0402` | `#050505` | `#070709` | unchanged |
| `--eu-border` | `rgba(240,135,36,0.5)` | `rgba(255,34,24,0.65)` | `rgba(244,241,234,0.72)` | `rgba(230,228,222,0.42)` | unchanged |
| `--eu-border-soft` | `rgba(240,135,36,0.24)` | `rgba(255,34,24,0.28)` | `rgba(244,241,234,0.24)` | `rgba(230,228,222,0.18)` | unchanged |
| `--eu-ink` | `#f4e8dc` | `#ffe8e2` | `#f4f1ea` | `#e6e4de` | unchanged |
| `--eu-muted` | `rgba(244,232,220,0.62)` | `rgba(255,220,210,0.62)` | `rgba(244,241,234,0.62)` | `rgba(230,228,222,0.55)` | unchanged |
| `--eu-mint` | `#5ee39b` | (inherits amber) | (inherits) | (inherits) | unchanged |
| `--eu-alert` | `#e31c18` | (inherits) | (inherits) | (inherits) | unchanged |
| `--eu-alert-lift` | `#4a0700` | (inherits; NOT lifted for red despite the comment) | (inherits) | (inherits) | unchanged |
| `--eu-blue` | `#4c96ff` | (inherits) | (inherits) | (inherits) | unchanged |
| `--eu-glow` | `0 0 12px rgba(240,135,36,0.42)` | `0 0 14px rgba(255,34,24,0.55)` | `0 0 8px rgba(244,241,234,0.28)` | `0 0 10px rgba(227,28,24,0.35)` (red glow on a white theme) | `none` |
| `--eu-alert-glow` | `0 0 14px rgba(227,28,24,0.55)` | (inherits) | (inherits) | (inherits) | `none` |

Notes: mint, alert, alert-lift, blue and alert-glow are never overridden by any sub-theme (alert stays `#e31c18` even in red theme, where accent is `#ff2218`). Halation off only nulls the two glow tokens; `data-halation="on"` has no CSS rule (the actual halation/bloom/grain is WebGPU post-processing in JS via `EvaPostProvider`, not in this stylesheet).

### 1.2 Motion tokens (lines 112-118)

| Token | Value | Use |
|---|---|---|
| `--eu-ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | toast transition, press `scale` transition. Other widgets inline the same literal curve. |
| `--eu-beat` | `500ms` | alarm rhythm; used only in other stylesheets (emergency.css breathe = 4 beats, blink = 2 beats, strobe = 1 beat; sync.css blink = 2 beats). Not used in evangelion.css itself. |

### 1.3 Countdown local tokens (on `.eu-countdown-chassis`, lines 399-412)

| Token | default ("internal power", red) | `[data-power="external"]` (yellow) |
|---|---|---|
| `--cd-col` | `#ff2218` | `#f8ee18` |
| `--cd-dim` | `#4c1412` | `#4c420c` |
| `--cd-beam` | `linear-gradient(90deg, #ff281e, #e81912)` | `linear-gradient(90deg, #ff7a14 0%, #f8ee18 50%, #38f078 100%)` |

These do not change with `data-theme`.

### 1.4 Font variables (set by `fonts.ts` via next/font on `.eva-root`; `evaFontVariables`)

| Var | Family | Weights | What it is used for |
|---|---|---|---|
| `--eva-telop` | Barlow Condensed | 500, 700 | Primary UI face: labels, buttons, badges, titles, tabs, table headers, select, toggle, segmented. Also the `.eva-root` default font (`var(--eva-telop), "Barlow Condensed", sans-serif`). Telop = the show's subtitle captions. |
| `--eva-mincho` | Shippori Mincho B1 | 800 only | All Japanese / kanji (always squashed with scaleX, see 4) and the big countdown digit-box numeral. |
| `--eva-mono` | Share Tech Mono | 400 | Body text, descriptions, input values, table cells, tooltips, indexes (`01`), values/readouts, kv rows. |
| `--eva-serif` | Newsreader | 600, 700 | Episode card kicker ("EPISODE" line) and the `monolith` button variant. Fallback `Georgia, serif`. |
| `--eva-display` | League Gothic | 400 (default) | The huge outlined numeral in the monolith card (`.eu-mono-num`, 84px). |
| `--eva-wide` | Archivo (wdth axis) | variable | Not used in evangelion.css; micro type for "Fleming" themes elsewhere. |
| `--eva-type` | Courier Prime | 400, 700 | Not used in evangelion.css; logic-flow listings elsewhere. |
| `--eva-geist`, `--eva-geist-mono` | Geist, Geist Mono | | Modern and Mono only. Not Original. |

Fallbacks written in the CSS: telop -> `sans-serif`; mincho -> `serif`; mono -> `monospace`; serif -> `Georgia, serif`; display -> `sans-serif`.

---

## 2. Colour usage rules

### 2.1 Variable roles

- **page bg `--eu-bg`**: `.eu-shell` background; input/textarea/input-group fill (inputs are sunk into bg, darker than the card); checkbox/radio box fill; progress track fill; segmented control fill; switch off-state fill. Rule: "wells" (anything you type/toggle into) use bg; "panels" use surface.
- **surface `--eu-surface`**: card-like containers and resting controls: accordion, alert, badge, button (default), checkbox/radio/switch rows, collapsible, life box, popover, tooltip, select trigger + content, tabs body, toast, dialog, input-clear button, toggle (unpressed).
- **surface-2 `--eu-surface-2`**: the "one step lifted" state: expanded accordion trigger, selected select item, tablist background, table header row.
- **accent `--eu-accent`**: the primary line colour. Borders of nearly every control (button, badge, alert default, popover, tooltip, dialog, toast, select, segmented, switch, checkbox, radio), label text (field label, ctrl label, table th, life head, pop title, dialog title, alert title, tab/seg item text), selected/primary fills (primary button, selected segmented item, selected tab, highlighted select item), slider fill, radio dot, switch thumb (off), kv-row `strong`, index/JP glyphs in accordion/alert/toast/collapsible, `::selection` background.
- **accent-ink `--eu-accent-ink`**: text on top of an accent fill only (primary button, selected seg item, selected tab, highlighted select item, `::selection` text).
- **border `--eu-border`** (accent at 0.5): structural container outlines (accordion, collapsible, tabs, table wrap, harmonics frame, life box, input, textarea, input-group, progress track, toggle, tablist rule, table header underline).
- **border-soft `--eu-border-soft`** (accent at 0.24): internal dividers and quiet rows: accordion item dividers, accordion panel top rule, collapsible panel top rule, check/radio/switch row outlines, segmented item separators, tab separators, table cell rules, input-clear divider, toast close button outline, slider track base.
- **ink `--eu-ink`**: body text colour on shell; check label, select trigger/items, input text, tabpanel text, toast message, kv `strong`, ctrl value, popover/tooltip/dialog text, slider thumb fill, focus-ring colour (`outline: 2px solid var(--eu-ink)`).
- **muted `--eu-muted`**: secondary text: descriptions (`*-desc`), accordion panel, kv-row text, inline meta, check JP gloss, life labels, tab (unselected) text, toast close glyph.
- **mint `--eu-mint`** (nominal / OK / on): nominal alert (border, rail, JP+title), nominal button, mint badge, mint toast border + JP, checkbox check glyph colour, lit life segment, mint progress fill, switch ON (border, thumb, 22% tint bg), pressed toggle (border+fill), mint segmented tone, `.eu-txt-mint`.
- **alert `--eu-alert`** (emergency / bad): emergency alert (border, hazard stripe, JP, title), emergency badge/button/toast/dialog borders, red-plate badge and emergency button fill, alert segmented tone fill, bad life seg + label, safety line, alert progress fill, popover JP glyph, dialog JP glyph, dialog hazard stripe, `.eu-txt-alert`.
- **alert-lift `--eu-alert-lift`** (`#4a0700`): text on top of an alert-red fill: emergency button, red-plate badge, alert segmented selected.
- **blue `--eu-blue`** (`#4c96ff`): only badge `[data-variant="blue"]` border.
- **glow `--eu-glow`**: primary button, popover, tooltip, select content, slider fill, dialog.
- **alert-glow `--eu-alert-glow`**: emergency alert, emergency badge, emergency button, emergency toast, emergency dialog, safety line.

### 2.2 Hardcoded colours (do not go through a variable; port these explicitly)

| Colour | Where | Notes |
|---|---|---|
| `#060405` (hazard dark) | `.eu-alert-hazard` stripe (8px), `.eu-dialog-hazard` stripe (12px) | Matches amber `--eu-bg` but does not follow theme. |
| `#060405` / `#f4e8dc` / `#f08724` | `body:has(.eva-root)` bg, text; `::selection` bg (`#f08724` + `#060405` text, outside shell) | `.eva-root` bg `#060405`, color `#f4e8dc`. |
| `rgba(58,114,216,0.16)` / `#7cc0ff` | badge `blue` bg / text | Border uses `--eu-blue`. |
| `#e6e4de` / `#050505` | badge `monolith` border+text / bg | |
| `#f4f1ea` / `#050505` | button `monolith` border+text / bg (uses `--eva-serif`) | |
| `#050505`, `#f4f1ea` | episode card bg, border+text | `rgba(244,241,234,0.7)` sub text; `rgba(244,241,234,0.35)` sub top rule |
| `#060608`, `rgba(230,228,222,0.55)` | monolith card bg, border | `rgba(230,228,222,0.6)` top mono text; `#f4f1ea` outlined numeral stroke and label; `#e31c18` label top rule (1.5px) |
| `#5ee993` bg, `#060a08` text, `#f08724` border | chamber card default ("approved") | Note `#5ee993` differs from `--eu-mint` `#5ee39b`. |
| `#b8160c` bg, `#2c0402` text | chamber card `data-vote="rejected"` | |
| `#7bb8f5` bg, `#081426` text | chamber card `data-vote="deliberating"` | |
| `#050a07` | text on mint-filled segmented item and pressed toggle | |
| `#030203` | countdown chassis bg | |
| `#150909` | 7-seg "off" segment fill | "on" = `var(--cd-col, #ff2218)` |
| `#060203`, `#7c1c18` | countdown lamp bg, resting text | |
| `#1a0808` | countdown lamp bar bg (off) | selected: text and bar `#ff2218` (fixed, not `--cd-col`) |
| `#050203` | countdown power-box bg | border/text `var(--cd-dim)`; lit: `var(--cd-col)` |
| `#ff2218`, `#050203` | countdown stripe pattern (`repeating-linear-gradient(-48deg, #ff2218 0 10px, #050203 10px 20px)`) | opacity 0 -> 1 when lit |
| `#160a0a` | life segment unlit bg | |
| `rgba(94,227,155,0.22)` | switch ON bg tint | hardcoded mint, not var |
| `rgba(4,2,3,0.84)` | dialog backdrop | |
| `#ff2218`/`#4c1412`/`#f8ee18`/`#4c420c`/`#ff281e`/`#e81912`/`#ff7a14`/`#38f078` | countdown beams and colours (see 1.3) | |

---

## 3. Per-component reference

Shared: no component sets `border-radius` anywhere in evangelion.css; everything is square (buttons inherit UA default radius 0 for `<button>` after border override; a port must set radius 0 explicitly). No component uses `box-shadow` other than glow tokens. `box-sizing` is not set in this file. Default font stack on shell root: telop.

Shorthand: `T` = `var(--eva-telop)`, `M` = `var(--eva-mono)`, `J` = `var(--eva-mincho)`, `S` = `var(--eva-serif)`. Font spec written `weight size/line-height`.

### Accordion
| Part / state | Spec |
|---|---|
| `.eu-accordion` | border 2px `--eu-border`; bg surface; width 100%, max-width 540px |
| `.eu-acc-item` | border-bottom 1px `--eu-border-soft`; last-child none |
| `.eu-acc-trigger` | grid `28px 1fr auto 16px`, gap 10px, padding 12px 14px; no border; bg transparent; color ink; font `700 16px/1.1 T`; letter-spacing 0.05em; uppercase; left-aligned |
| `.eu-acc-num` | `400 12px/1 M`, accent |
| `.eu-acc-jp` | `800 15px/1 J`, accent, `scaleX(0.78)`, origin right center |
| `.eu-acc-chevron` | accent, 13px; transition `transform 120ms cubic-bezier(0.23,1,0.32,1)` (disabled under reduced-motion) |
| expanded `[aria-expanded=true]` | bg surface-2; color accent; chevron `rotate(90deg)` |
| `.eu-acc-panel` | padding 12px 14px 14px 52px; `400 12.5px/1.55 M`; muted; border-top 1px border-soft |
| trigger interaction | colour/border/bg 120ms ease; press `scale: 0.99` |

### Alert
| Variant | Spec |
|---|---|
| base (`.eu-alert`) | grid `10px 1fr`; border 2px accent; bg surface; rail = accent solid |
| `nominal` | border mint; rail mint; JP and title mint |
| `emergency` | grid `22px 1fr`; border alert; box-shadow alert-glow; JP and title alert; the left column is `.eu-alert-hazard` (22px wide) `repeating-linear-gradient(-45deg, alert 0 8px, #060405 8px 16px)` |
| body | padding 11px 14px |
| head | flex baseline gap 10px, margin-bottom 4px |
| JP | `800 18px/1 J`, accent, inline-block, `scaleX(0.76)` origin left center |
| title | `700 15px/1 T`, letter-spacing 0.06em, accent (no uppercase) |
| desc | `400 12px/1.45 M`, muted, margin 0 |

### Badge
Base: inline-flex, padding 4px 8px, border 1.5px accent, bg surface, color accent, `700 12px/1 T`, letter-spacing 0.08em, uppercase, nowrap.
| Variant | Border | Bg | Text | Other |
|---|---|---|---|---|
| default | accent | surface | accent | |
| `blue` | `--eu-blue` | `rgba(58,114,216,0.16)` | `#7cc0ff` | |
| `mint` | mint | surface | mint | |
| `emergency` | alert | surface | alert | alert-glow |
| `red-plate` | alert | alert | alert-lift | filled |
| `monolith` | `#e6e4de` | `#050505` | `#e6e4de` | |

### Button
Base: inline-flex centered, gap 6px, padding 8px 14px, border 2px accent, bg surface, color accent, `700 13px/1 T`, letter-spacing 0.08em, uppercase, nowrap, cursor pointer, `transition: transform 100ms cubic-bezier(0.23,1,0.32,1)`.
| Variant/state | Spec |
|---|---|
| default | outlined (accent border + text on surface) |
| `primary` | bg accent; color accent-ink; box-shadow glow (border stays accent) |
| `nominal` | border mint; color mint (bg surface) |
| `emergency` | border alert; bg alert; color alert-lift; alert-glow |
| `monolith` | border `#f4f1ea`; bg `#050505`; color `#f4f1ea`; font-family S (Newsreader) instead of T |
| hover (fine pointer only: `@media (hover:hover) and (pointer:fine)`, not disabled) | `filter: brightness(1.12)` (no transition on filter) |
| active (not disabled) | `transform: scale(0.97)` (100ms). NOTE `.eu-btn` is not in the micro-interaction `scale` lists, so it uses `transform`, not `scale` |
| disabled | opacity 0.36; cursor not-allowed |
| focus-visible | global: `outline: 2px solid var(--eu-ink); outline-offset: 2px` |
| reduced motion | `transition: none` |

### Card variants
Grid `.eu-card-grid`: 3 equal columns, gap 14px; 1 column below 1024px (max-width 1023px).
| Card | Spec |
|---|---|
| Episode (`.eu-episode-card`) | padding 20px 18px; bg `#050505`; border 2px `#f4f1ea`; color `#f4f1ea`; flex column space-between; min-height 196px. Kicker `700 16px/1 S` `scaleX(0.84)` origin left. JP block `800 40px/0.95 J`, flex column, `scaleX(0.76)` origin left, margin 10px 0. Sub `700 11px/1 T`, letter-spacing 0.1em, color `rgba(244,241,234,0.7)`, border-top 1px `rgba(244,241,234,0.35)`, padding-top 8px |
| Monolith (`.eu-monolith-card`) | padding 20px 18px; bg `#060608`; border 2px `rgba(230,228,222,0.55)`; flex column centered, space-between; min-height 196px. Top `400 11px/1 M`, `rgba(230,228,222,0.6)`, letter-spacing 0.12em. Numeral `400 84px/0.85 --eva-display`, transparent fill, `-webkit-text-stroke: 2px #f4f1ea`, letter-spacing 0.04em. Label full-width centered, padding-top 8px, border-top 1.5px `#e31c18`, `700 17px/1 T`, letter-spacing 0.18em, color `#f4f1ea` |
| Chamber (`.eu-chamber-card`) | padding 18px; border 2.5px `#f08724`; bg `#5ee993`; color `#060a08`; min-height 196px; flex column space-between; cursor pointer; `clip-path: polygon(0 0, 100% 0, 100% 80%, 84% 100%, 16% 100%, 0 80%)` (chamfered bottom corners, so the border is clipped at the chamfers). `[data-vote="rejected"]` bg `#b8160c` color `#2c0402`; `[data-vote="deliberating"]` bg `#7bb8f5` color `#081426`. Code `400 11px/1 M` opacity 0.78. Name `700 32px/1 T` letter-spacing 0.04em centered. Verdict `700 13px/1 M` centered |
| hover/active | none defined for card variants (chamber is cursor:pointer only) |

### Checkbox / Radio (row + box)
| Part | Spec |
|---|---|
| Group | flex column gap 8px; max-width 460px |
| Row (`.eu-check-row`, `.eu-radio-row`) | grid `20px 1fr auto`, gap 10px, padding 10px 12px, border 1.5px border-soft, bg surface, cursor pointer |
| Box (`.eu-check-box`, `.eu-radio-btn`) | 18x18, padding 0, place-items center, border 1.5px accent, bg bg, color mint (check glyph), cursor pointer |
| Check indicator | font-size 11px/1 (glyph; checked state is expressed by whether the glyph is rendered; no CSS checked rule) |
| Radio dot | 8x8 square, accent (square, not round) |
| Label | `700 14px/1.1 T`, letter-spacing 0.04em, ink |
| JP gloss | `800 13px/1 J`, muted, `scaleX(0.8)` origin right center |
| Interaction | `.eu-check-box` in micro-interaction list: 120ms colour/border/bg ease; active `scale 0.97` |
| Hover / disabled | not defined |

### Collapsible
`.eu-collapsible` border 2px border, bg surface, max-width 460px. Head flex space-between, padding 12px 14px, gap 12px. JP `800 12px/1 J` accent (no scale). Title `700 17px/1 T`, letter-spacing 0.06em, margin-top 3px. Panel border-top 1px border-soft, padding 12px 14px, flex column gap 8px. `.eu-kv-row`: flex space-between, `400 12px/1.3 M`, muted; `strong` ink 400. No animation defined.

### Countdown
| Part | Spec |
|---|---|
| Chassis | border 2px `--cd-col`; bg `#030203`; max-width 680px |
| Top beam | height 12px; bg `--cd-beam` |
| Grid | `1.45fr 1fr`, gap 10px, padding 12px (1 col under 1024px) |
| Left | flex column gap 8px |
| Head | baseline, gap 8, color `--cd-col`; JP `800 18px/1 J` `scaleX(0.75)` origin left; EN `500 13px/1 T` letter-spacing 0.08em |
| 7-seg svg | width 100%, height 108px; on fill `var(--cd-col, #ff2218)`, off `#150909` |
| Lamps strip | grid 5 cols, gap 4px, padding 5px, bg `--cd-beam` (shows through as gaps) |
| Lamp | flex column centered, gap 3px, padding 4px 2px, no border, bg `#060203`, color `#7c1c18`, `700 10px/1 T`; bar full-width 6px high bg `#1a0808` |
| Lamp selected (`[data-selected]` / `[aria-checked=true]`) | text `#ff2218`; bar `#ff2218` |
| Right | grid 3 auto rows, align center, gap 6px |
| Power box | grid `1fr 34%`; border 1.5px `--cd-dim`; bg `#050203`; color `--cd-dim`; overflow hidden; left span padding 8px 10px, gap 5px; strong `800 32px/0.9 J`; small `500 13px/1 T` letter-spacing 0.12em; right cell = stripes (opacity 0) |
| Power box lit `[data-lit=true]` | border and text `--cd-col`; stripes opacity 1 |
| Mid plate | border 1px `--cd-col`; color `--cd-col`; padding 5px 8px; strong `800 14px/1 J`; small `500 9px/1.2 T` letter-spacing 0.08em |
| Interaction | lamp and power-box: 120ms colour ease; active `scale 0.97` |

### Harmonics / control rows
`.eu-harmonics-frame`: height 210px, border 2px border, overflow hidden (canvas inside). `.eu-ctrl-row` flex wrap center gap 12px. `.eu-ctrl-lbl` min-width 72px, `700 12px/1 T`, letter-spacing 0.08em, accent. `.eu-ctrl-val` min-width 40px, right, `400 12px/1 M`, ink, tabular-nums.

### Input / Textarea
| Part | Spec |
|---|---|
| Field | flex column gap 6px |
| Label | `700 12px/1 T`, letter-spacing 0.08em, accent, uppercase |
| Input / textarea | width 100%, padding 8px 10px, border 1.5px border, bg bg, color ink, `400 13px/1.4 M` |
| Input group | flex stretch, border 1.5px border, bg bg; inner `.eu-input` border 0 |
| Clear button | padding 0 10px, border 0, border-left 1px border-soft, bg surface, color accent, `400 11px/1 M` |
| Focus | only the global outline (2px ink, offset 2px) on input/textarea. No border-colour change. |
| Hover / disabled / placeholder / error | not defined |

### Progress / Meter / LIFE columns
| Part | Spec |
|---|---|
| Life box | padding 14px, border 1.5px border, bg surface |
| Life head | flex space-between, `700 12px/1 T`, letter-spacing 0.08em, accent, margin-bottom 12px |
| Life cols | relative grid 5 cols, gap 10px |
| Safety line | absolute, inset-inline -4px, top 44%, height 2px, bg alert, alert-glow |
| Column | flex column centered gap 6px |
| Segments | grid, gap 3px; segment height 10px bg `#160a0a`; lit bg mint; lit+bad bg alert |
| Label | `700 11px/1 T`, muted; bad: alert |
| Progress | flex column gap 6px; head flex space-between baseline |
| Track | relative, height 12px, border 1.5px border, bg bg, overflow hidden |
| Fill | height 100%; `transition: width 160ms cubic-bezier(0.23,1,0.32,1)` (none under reduced-motion); `.eu-prog-mint` bg mint; `.eu-prog-alert` bg alert |

### Popover / Tooltip
Shared: z-index 80; max-width 280px; padding 12px 14px; border 2px accent; bg surface; color ink; box-shadow glow; `transform-origin: var(--transform-origin, center)`; transition `transform 130ms` + `opacity 130ms` both `cubic-bezier(0.23,1,0.32,1)`. Enter/exit (`[data-starting-style]`, `[data-ending-style]`): opacity 0, `scale(0.95)`. Reduced-motion: `transition: none`.
Tooltip adds: padding 7px 10px; `400 11.5px/1.4 M`.
Popover content: JP `800 18px/1 J` color alert, `scaleX(0.78)`, origin left, margin-bottom 4px; title `700 15px/1 T`, letter-spacing 0.06em, accent, margin 0 0 6px; desc `400 12px/1.45 M`, muted.

### Segmented control
| Part / state | Spec |
|---|---|
| `.eu-seg` | inline-flex wrap, border 1.5px accent, bg bg |
| Item | padding 6px 12px; border 0; border-right 1px border-soft (last none); bg transparent; color accent; `700 12px/1 T`; letter-spacing 0.06em; (no uppercase rule) |
| Selected (`[data-selected]`/`[aria-checked=true]`) | bg accent; color accent-ink |
| Tone `mint` selected | bg mint; color `#050a07` |
| Tone `alert` selected | bg alert; color alert-lift |
| Interaction | 120ms bg/border/colour ease; active `scale 0.97` |

### Select
| Part | Spec |
|---|---|
| Trigger | width 100%, flex space-between, padding 8px 12px, border 1.5px accent, bg surface, color ink, `700 14px/1 T`, letter-spacing 0.06em; active `scale 0.97` |
| Content | z-index 85; min-width `max(230px, var(--anchor-width, 0px))`; border 2px accent; bg surface; glow |
| List | padding 4px; flex column gap 2px |
| Item | grid `14px minmax(0,1fr) auto`, gap 8px, padding 8px 10px, ink, `700 13px/1.1 T`, letter-spacing 0.05em, nowrap; children in column 2 |
| Item selected (`[data-selected]`) | bg surface-2; color accent |
| Item highlighted (`[data-highlighted]`, hover/keyboard) | bg accent; color accent-ink (wins over selected, later in source) |
| Indicator | column 1, 9px |
| JP gloss | column 3, `800 11px/1 J`, opacity 0.78 |

### Slider
Track height 5px, bg border-soft, full width. Fill: absolute, bg accent, glow. Control: padding 8px 0, cursor ew-resize, touch-action none. Thumb: 11x18, translate(-50%,-50%), bg ink, border 2px accent, cursor ew-resize. No hover/active/disabled/transition. Label and value use `.eu-ctrl-lbl` / `.eu-ctrl-val`.

### Switch
| Part / state | Spec |
|---|---|
| Row | flex space-between, gap 12px, padding 10px 12px, border 1.5px border-soft, bg surface, cursor pointer |
| Switch | 44x22, padding 2px, border 1.5px accent, bg bg |
| Thumb | 16x16 square, bg accent, `transition: transform 120ms cubic-bezier(0.23,1,0.32,1)` (none under reduced-motion) |
| Checked (`[data-checked]`/`[aria-checked=true]`) | border mint; bg `rgba(94,227,155,0.22)`; thumb `translateX(21px)` bg mint |
| Interaction | active `scale 0.97`; 120ms colour ease |

### Tabs
`.eu-tabs` border 1.5px border, bg surface. Tablist: flex wrap, border-bottom 1.5px border, bg surface-2. Tab: padding 8px 12px, border 0, border-right 1px border-soft, bg transparent, color muted, `700 13px/1 T`, letter-spacing 0.06em. Selected (`[data-selected]`/`[aria-selected=true]`): bg accent, color accent-ink. Panel: padding 16px, `400 12.5px/1.6 M`, ink. Interaction: 120ms colour ease; active `scale 0.97`.

### Table
Wrap: border 1.5px border, overflow-x auto. Table: collapse, `400 12.5px/1.4 M`. th: padding 9px 12px, left, bg surface-2, border-bottom 1.5px border, `700 12px/1 T`, letter-spacing 0.08em, accent (no uppercase). td: padding 9px 12px, border-bottom 1px border-soft; last row none. `.eu-td-mono` tabular-nums. No row hover/zebra.

### Toast
Stack: flex column gap 8px. Toast: grid `auto 1fr auto`, gap 12px, padding 10px 12px, border 2px accent, bg surface. Transition `opacity 200ms var(--eu-ease-out), transform 200ms var(--eu-ease-out)`; `@starting-style`: opacity 0, `translateY(-8px)` (slides down from top). Reduced-motion: `opacity 200ms ease`, starting-style transform none.
| Variant | Spec |
|---|---|
| default | border accent; JP accent |
| `mint` | border mint; JP mint |
| `emergency` | border alert; alert-glow; JP alert |
JP `800 18px/1 J`, `scaleX(0.76)` origin left. Message `400 12px/1.3 M`, ink. Close: min 28x28, padding 2px 6px, border 1px border-soft, transparent, muted.

### Toggle / Toggle group
Group: flex wrap, gap 6px, centered. Toggle: padding 7px 11px, border 1.5px border, bg surface, color accent, `700 12px/1 T`, letter-spacing 0.06em. Pressed (`[data-pressed]`/`[aria-pressed=true]`): border mint, bg mint, color `#050a07`. Interaction: 120ms ease; active `scale 0.97`.

### Dialog
| Part | Spec |
|---|---|
| Backdrop | fixed inset 0, z 90, bg `rgba(4,2,3,0.84)` (no blur) |
| Dialog | fixed, centered via `translate(-50%,-50%)`, z 100, width `min(480px, calc(100vw - 32px))`, border 2.5px accent, bg surface, color ink, glow; transition `transform 140ms`, `opacity 140ms` (`cubic-bezier(0.23,1,0.32,1)`) |
| Enter/exit | opacity 0, `translate(-50%,-50%) scale(0.96)` |
| `emergency` | border alert; alert-glow |
| Hazard bar | height 14px; `repeating-linear-gradient(-45deg, alert 0 12px, #060405 12px 24px)` (sits at top; always present in markup if rendered) |
| Inner | padding 20px 22px |
| JP | inline-block `800 28px/1 J`, alert, `scaleX(0.76)` origin left, margin-bottom 8px |
| Title | `700 22px/1.1 T`, letter-spacing 0.05em, accent, margin 0 0 8px |
| Desc | `400 12.5px/1.55 M`, muted, margin 0 0 18px |
| Actions | flex end, gap 10px |
| Reduced-motion | transition none |

### Other defined shared bits
`.eu-inline-meta` `400 12px/1.3 M` muted, `strong` accent. `.eu-txt-alert` / `.eu-txt-mint` colour utilities (`!important`). Stacks: `.eu-stack-xs/sm/md` gaps 6/10/16px. `.eu-wrap-row` flex wrap centered gap 10px. `.eu-center` align-items center.

### Global focus
`.eu-shell :is(button, a, input, textarea, [tabindex="0"]):focus-visible { outline: 2px solid var(--eu-ink); outline-offset: 2px; }`. Same for every control; no per-component focus styling.

---

## 4. Typography system

| Role | Font var | Typical spec |
|---|---|---|
| Labels / controls / titles / headers | `--eva-telop` (Barlow Condensed 700; 500 for secondary countdown text) | 11-17px (22px dialog title, 32px chamber name), line-height 1, letter-spacing 0.04-0.12em (0.18em on monolith label), uppercase on badge, button, field label, accordion trigger only |
| Body / values / indexes / inputs | `--eva-mono` (Share Tech Mono 400) | 11-13px, line-height 1.3-1.6; tabular-nums for numeric columns |
| Kanji / Japanese | `--eva-mincho` (Shippori Mincho B1 800) | 11-40px, always weight 800, line-height 1 (0.95 on 40px episode block, 0.9 on 32px countdown) |
| Display numerals | `--eva-display` (League Gothic) | monolith numeral: 84px/0.85 outline-only (`color: transparent; -webkit-text-stroke: 2px #f4f1ea`) |
| Serif | `--eva-serif` (Newsreader) | episode kicker 16px/1, monolith button |
| Seven-segment digits | drawn as SVG, not a font | |

Shorthand `font:` is always used, so line-height is set together with size. Max 4 weights: 400 mono, 500 and 700 telop, 800 mincho, plus serif 700.

**scaleX squashing**: every Japanese run has `transform: scaleX(n)` with `transform-origin` at its aligned edge so the glyphs are condensed (the show's tall narrow Matisse-like title style). Values: accordion JP 0.78 (origin right center), alert JP 0.76 (left center), check JP 0.8 (right center), countdown JP 0.75 (left), popover JP 0.78 (left), toast JP 0.76 (left), dialog JP 0.76 (left), episode JP 0.76 (left), episode kicker (Latin serif) 0.84 (left). Not squashed: collapsible JP (12px), select JP, countdown mid-plate/power-box numerals. Because `transform` does not reflow, the squashed element still occupies its full unscaled width (hence `inline-block` + origin on the aligned edge).

Conventions: mono = information; telop caps/tracked = chrome; kanji = the "official designation" in accent (or alert/mint when state-coloured) beside the English label, accent colour for kanji in neutral state. English title goes in telop (not uppercased in alert/popover/dialog/tab; uppercase only for badge, button, field-label, accordion trigger).

---

## 5. Motion

- Easing: `--eu-ease-out = cubic-bezier(0.23, 1, 0.32, 1)` for everything entering/responding to press; the literal is repeated inline in most rules. Colour fades use plain `ease`.
- Durations: button press 100ms transform; press `scale` 120ms; colour/border/bg fades 120ms ease; accordion chevron 120ms; switch thumb 120ms; popover/tooltip 130ms; dialog 140ms; progress fill 160ms; toast 200ms.
- Enter/exit: popover/tooltip fade + scale from 0.95; dialog fade + scale from 0.96 (keeps its translate(-50%,-50%)); toast fades + slides down 8px (`@starting-style`).
- Press-scale rules (micro-interactions block, uses the `scale` property so it composes with other transforms): `scale: 0.97` on small controls (top-nav-btn, seg-item, search-trigger, crumb-btn, mobile-menu-btn, cd-power-box, cd-lamp, tab, toggle, select-trigger, check-box, switch, brand); `scale: 0.99` on wide rows (side-item, dir-card, search-row, acc-trigger). Only when not `:disabled` / `[data-disabled]`. Those controls transition `background-color, border-color, color` at 120ms ease and `scale 120ms var(--eu-ease-out)`. `.eu-btn` is the exception: `transform: scale(0.97)` with `transform 100ms`.
- Hover: only `.eu-btn` has hover (`brightness(1.12)`), fine-pointer only. All other hover states are not defined in this stylesheet (select item uses `[data-highlighted]` from the headless library).
- Alarm beat: `--eu-beat: 500ms` (2 flashes/s). Rule from the source comment: every blink, strobe and flash runs at this beat or at two beats, so concurrent alarms stay in step and never exceed 3 flashes/s (accessibility cap). Used by other stylesheets: emergency breathe = 4 beats, blink = 2 beats `steps(1,end)`, strobe = 1 beat linear; sync blink = 2 beats. None in evangelion.css itself.
- Reduced motion: `@media (prefers-reduced-motion: reduce)`: sidebar, btn, acc-chevron, switch-thumb, prog-fill, dialog, popover, tooltip -> `transition: none`; `button, [role=button], [role=tab]:active` -> `scale: none` (colour fades kept, press movement dropped); toast keeps a 200ms opacity fade with no transform.
- Touch: `-webkit-tap-highlight-color: transparent; touch-action: manipulation` on buttons and `role` controls and labels.

---

## 6. Layout and geometry

- Border widths: 1px = internal dividers (item separators, table cells, kv, input-clear, toast close, countdown mid-plate, episode sub rule); 1.5px = small/inline controls and secondary containers (badge, checkbox/radio box, rows, input, textarea, progress, segmented, select trigger, switch, toggle, tabs, table wrap, life box, power box, monolith label rule); 2px = primary containers and buttons (button, accordion, collapsible, alert, popover, tooltip, select content, toast, harmonics frame, countdown chassis, episode and monolith cards, slider thumb, safety line height); 2.5px = the heaviest: dialog and chamber card; 12-14px = hazard/beam bars; 5-12px tracks.
- Border radius: none anywhere. Port with `border-radius: 0`.
- Shadows: only glow tokens (soft, no offset, 0 blur-offset; 12-14px blur). No drop shadows.
- Spacing: no spacing scale/tokens. Values in use: gaps 3, 4, 5, 6, 8, 10, 12, 14, 16; paddings mostly `8px 14px` (button), `10px 12px` (rows/toast), `12px 14px` (accordion/popover/collapsible), `20px 22px` (dialog). Vertical stacks 6/10/16px classes. Content max-widths: accordion 540, collapsible 460, check/radio group 460, countdown 680, dialog 480, tooltip/popover 280, select min 230.
- Fixed heights: progress track 12; life seg 10; switch 44x22 (thumb 16, travel 21px); checkbox 18; slider track 5, thumb 11x18; countdown beam 12, svg 108, lamp bar 6; harmonics 210; card min-height 196.
- Clip-paths: only the chamber card (`polygon(0 0, 100% 0, 100% 80%, 84% 100%, 16% 100%, 0 80%)`, chamfered bottom corners; the 2.5px border is cut off at the chamfers).
- Hazard stripe: `repeating-linear-gradient(-45deg, var(--eu-alert) 0 N, #060405 N 2N)` with N = 8px (alert, 22px wide column) or 12px (dialog, 14px tall bar). Countdown stripes: -48deg, `#ff2218` / `#050203`, 10px/10px. Beams: horizontal 90deg gradient.
- Breakpoint: only `max-width: 1023px` (card grid and countdown grid collapse to 1 column).
- z-index: popover/tooltip 80, select 85, dialog backdrop 90, dialog 100.
- `.eva-root`: min-height 100dvh, full width, antialiased. `.eu-shell`: min-height 100dvh, flex column.

---

## 7. Rules of the Original theme

1. Everything is square: radius 0, no pills, no rounded switches (even the radio dot is a square).
2. Every control has a visible border in `--eu-accent`: 2px for buttons and primary containers, 1.5px for small controls (badge, box, input, switch, toggle, segmented, select trigger), 1px only for inner dividers.
3. Resting controls sit on `--eu-surface` (or `--eu-bg` when it is a well you type or toggle into) with accent border and accent text; fills are reserved for selected, pressed, primary and emergency states.
4. Selected = invert: bg `--eu-accent`, text `--eu-accent-ink` (segmented item, tab, select highlight, primary button). Never a subtle tint, except the switch ON (22% mint tint).
5. Mint = nominal/on/OK, alert red = emergency/bad, accent = neutral emphasis, blue = one badge only. State colours replace the border, text and JP glyph together.
6. Text on a red or mint fill uses a dark lifted ink (`--eu-alert-lift` on red, `#050a07` on mint), never white.
7. Structural lines use `--eu-border` (0.5 accent alpha), inner rules use `--eu-border-soft` (0.24).
8. Labels and chrome: Barlow Condensed bold, tracked 0.04-0.12em, small (11-17px); body and data: Share Tech Mono 11-13px; Japanese: Shippori Mincho 800.
9. Pair an English label with its Japanese designation in accent, and squash the Japanese with `scaleX(0.75-0.8)`, anchored to its aligned edge.
10. Use uppercase only on button, badge, field label and accordion trigger; other titles keep authored case.
11. Glow (`--eu-glow`) only on elevated or primary things: primary button, popover, tooltip, select menu, dialog, slider fill. Emergency items use `--eu-alert-glow`. Respect `data-halation="off"` by dropping both to `none`.
12. Emergency is signalled by red border + red glow + hazard stripes (`-45deg`, red / `#060405`); the stripe is hardcoded and does not follow the theme.
13. Numbers and lists of values use tabular numerals in mono, right-aligned.
14. Press feedback: scale to 0.97 on small controls (0.99 on wide rows) over 120ms with `cubic-bezier(0.23,1,0.32,1)`; hover on a button is only `brightness(1.12)`, fine-pointer only.
15. Overlays enter with fade + small scale (0.95 popover/tooltip, 0.96 dialog), 130-140ms; toasts slide down 8px over 200ms.
16. Disabled = opacity 0.36 and `not-allowed`; nothing else changes.
17. Focus ring for every control is a 2px `--eu-ink` outline with 2px offset (white-ish, not accent).
18. Every blink or flash runs on the 500ms beat (or 2 beats), so combined alarms never exceed 3 flashes a second.
19. Honour reduced motion: keep colour fades, remove press scale and transform transitions.
20. Backdrops are near-black `rgba(4,2,3,0.84)`, no blur; the page is near-black with a warm tint (`#060405`), never pure black or grey.

---

## 8. Ambiguities and gaps (honest list)

- **Sub-theme wiring**: shell.tsx maps Original to `data-theme="amber"` only; red / episode-bw / sound-only are CSS-only and nothing in the reviewed TSX picks them. There is no `[data-theme="amber"]` rule; amber is just the `.eu-shell` default.
- **`--eu-mint`, `--eu-alert`, `--eu-alert-lift`, `--eu-blue`, `--eu-alert-glow` are never overridden by sub-themes**. In the red theme alert (`#e31c18`) and accent (`#ff2218`) are nearly identical; in red the CSS comment says "#4a0700 lifted ink" but accent-ink is `#2c0402` and alert-lift stays `#4a0700`.
- `#5ee993` (chamber card) vs `--eu-mint` `#5ee39b`: similar but different; unclear if intentional.
- **Hover states** for nearly everything (cards, rows, tabs, toggles, segmented items, table rows, accordion triggers) are not defined in evangelion.css. Only the button gets hover. Select item hover is the headless-lib `data-highlighted`. Cursor is pointer on interactive elements only.
- **Checked/unchecked checkbox and radio** have no CSS state rules; the visual state is the glyph/dot being rendered (React). The radio's checked style relies on markup. The unchecked check glyph rendering is not visible from CSS.
- **Input focus/invalid/disabled/placeholder** styling is absent (only the global outline). Slider thumb has no hover/active/disabled.
- **Button border-radius and `box-sizing`**: never set in this file; a port should set them (`radius 0`, border-box assumed).
- **Halation**: `data-halation="on"` has no CSS; the halation/bloom/grain effect is WebGPU post-processing (in `EvaPostProvider`, `theme.tsx` ~line 174+) and the CSS flag only nulls glows. Details of that effect were not analysed.
- `.eu-shell` variables `--eva-wide` and `--eva-type` are declared in fonts.ts but unused in evangelion.css; Archivo/Courier Prime exist for other stylesheets (flow, charts) not covered here.
- Sidebar, top-nav, search modal, dir-card, crumb, brand (docs-site chrome) appear in the micro-interaction selector lists and reduced-motion list but their base rules are not in evangelion.css (they live elsewhere or are not part of the widget set); excluded.
- Chamber card `clip-path` clips its own border at the chamfered corners; the visual outcome was not rendered or verified.
- Several `scaleX` JP glyphs rely on `transform-origin`; whether alignment is correct inside narrow grid cells (e.g. accordion's `auto` column) was not rendered.
- The "monolith" button/badge variants are only styled with hardcoded colours and appear designed for the sound-only/episode look but are available under every `data-theme`.
- Other stylesheets (`evangelion-emergency.css`, `-sync.css`, `-flow.css`, charts, meter, waveform, etc.) define further tokens (e.g. `--eu-flow-mint-glow`, `--emg-full`, `--c`) and keyframes that are out of scope here.
