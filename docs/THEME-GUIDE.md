# Eva × daisyUI v5: theme guide

The single reference for how the three Eva themes use colour, CSS and variables, and how each component should be styled in each theme. Read this before touching `eva-daisyui`, building an `eva-ember*` component, or theming one of your own addons.

Ground truth lives in four analyses (exact values, selectors, line refs). This guide distils them into rules and does not repeat them:

| Doc | Covers |
|---|---|
| [`analysis/eva-original.md`](analysis/eva-original.md) | Original theme: tokens, per-widget values, 20 rules, sub-themes |
| [`analysis/eva-modern-mono.md`](analysis/eva-modern-mono.md) | Modern + Mono: `--fx-*` tokens, per-widget values, rules, delta table |
| [`analysis/eva-custom-components.md`](analysis/eva-custom-components.md) | The ~18 instrument components, hard-coded colours, proposed new variables |
| [`analysis/daisyui-v5.md`](analysis/daisyui-v5.md) | daisyUI theme vars, layer mechanics, per-component hooks, limitations, audit of our CSS |

Where this guide says "decide", the source doesn't settle it; see §10.

---

## 1. The three themes in one paragraph each

- **Original** (`eva-original`): the show's own screens. Flat, saturated, boxed, **thick coloured frames** (1.5 to 2.5px in the accent), zero radius, glow on live and alarm things, condensed caps type (Barlow Condensed) with squashed Japanese (Shippori Mincho) captions. Fills are reserved for *selected / primary / emergency*. Body copy is Share Tech Mono.
- **Modern** (`eva-modern`): the shadcn "Sera" preset (zinc, Geist, radius none) with EVA data colours on top. **Quiet slabs and hairlines**: page `#09090b`, cards one tone up, 1px white-alpha lines, no glow, 40px uppercase tracked buttons. Selected = *type colour + a hairline*, not a fill. Inputs are underline-only. The deliberate exceptions to "no solid slabs": secondary button, primary button, switch-on, slider thumb.
- **Mono** (`eva-mono`): Modern's structure with **no hue at all**. Alarm is *white*, nominal is grey, severity is carried by brightness and stroke weight. Same rules, grey tokens. Never "desaturated Modern": a severity-by-colour component must also encode it by weight/brightness here.

---

## 2. Token architecture (three layers, one direction)

```
daisyUI theme keys (--color-*, --radius-*, --border …)   layer A  set once per theme in themes.css
        ↓ referenced by
EVA's own tokens (--eu-*, --fx-*; fonts --eva-*)         layer B  copied verbatim from the source, set once per theme in vars.css
        ↓ referenced by
component-local vars (--af-*, --cb-*, --wf-* …)          layer C  defined at each component root,
                                                                   default = var(--eu-*), never a literal
```

Rules:
1. **Never put a hex in a component.** Components read `--eu-*` / `--fx-*` (layer B) or the `--color-*` keys that point at them (layer A). Eva's own hardcoded literals (monolith `#050505`/`#f4f1ea`, mint-fill ink `#050a07`) are the only exceptions. **We invent no colours**: if Eva doesn't define it, we don't have it.
2. **No per-theme selector in component CSS** except for *structural* differences (underline vs framed input, hairline vs thick hazard, capsule connectors). Colour/size/font differences are token values.
3. A structural rule is written **once for Modern+Mono** (`:is([data-theme="eva-modern"],[data-theme="eva-mono"])`) and Mono differs only by token values. This mirrors the source's `[data-fui]`.
4. Canvas/WebGL components can't read `var()`; they resolve colours via `getComputedStyle` on the component root and re-read when `data-theme` changes (observe the attribute). Only the waveform does this in the source; hex-field and topo-map must be told.

---

## 3. Master palette (values per theme)

### 3.1 Surfaces, ink, lines (daisyUI layer A)

| daisyUI key | Eva meaning | Original | Modern | Mono |
|---|---|---|---|---|
| `base-100` | page / void (`--eu-bg`) | `#060405` | `#09090b` | `#0a0a0a` |
| `base-200` | card / surface (`--eu-surface`; Modern/Mono `--fx-card`) | `#0b0607` | `#18181b` | `#171717` |
| `base-300` | nested / `--eu-surface-2` (`--fx-card-2`) | `#12090a` | `#27272a` | `#212121` |
| `base-content` | ink | `#f4e8dc` | `#fafafa` | `#ffffff` |
| `primary` | the accent (`--eu-accent`: live, selected, primary) | `#f08724` | `#d5b465` | `#e9e9e9` |
| `primary-content` | ink on accent (`--eu-accent-ink`) | `#060405` | `#09090b` | `#0a0a0a` |
| `neutral` | "monolith" slab | `#050505` | `#27272a` | `#212121` |
| `neutral-content` | ivory / white | `#f4f1ea` | `#fafafa` | `#ffffff` |
| `--border` | default hairline width | 1.5px | 1px | 1px |
| `--radius-*` | all | 0 | 0 | 0 |
| `--depth`, `--noise` | | 0 | 0 | 0 |

### 3.2 The token contract: Eva token -> daisyUI target, by function

**Rule: a daisyUI target is defined by the Eva token that does the same job, never by whichever token shares the hex.** Enforced by `packages/eva-daisyui/scripts/check-contract.mjs` (run it after any theme edit). The contract uses only `--eu-*`, which Eva defines for all three themes. `--fx-*` is Modern/Mono's private source palette and appears only in `modern.css`, as in Eva.

**A. Theme keys (set in `themes.css`)**

| Eva token (job) | daisyUI key | Original | Modern | Mono |
|---|---|---|---|---|
| `--eu-bg` (page / void) | `base-100` | `#060405` | `#09090b` | `#0a0a0a` |
| `--eu-surface` (raised surface) | `base-200` | `#0b0607` | `#0f0f12` | `#0e0e0e` |
| `--eu-surface-2` (nested surface) | `base-300` | `#12090a` | `#18181b` | `#171717` |
| `--eu-ink` (text) | `base-content` | `#f4e8dc` | `#fafafa` | `#ffffff` |
| `--eu-accent` (live, selected, primary) | `primary` | `#f08724` | `#d5b465` | `#e9e9e9` |
| `--eu-accent-ink` (ink on filled accent) | `primary-content`; also `success-content`, `info-content` (Eva's "dark ink on a filled colour") | `#060405` | `#09090b` | `#0a0a0a` |
| `--eu-mint` (nominal / ok) | `success` | `#5ee39b` | `#9f9fa9` | `#9c9c9c` |
| `--eu-alert` (alarm / emergency) | `error` | `#e31c18` | `#e0361c` | `#ffffff` |
| `--eu-alert-lift` (ink on filled alarm) | `error-content` | `#4a0700` | `#09090b` | `#0a0a0a` |
| `--eu-blue` (second series / info) | `info` | `#4c96ff` | `#5a69c4` | `#b4b4b4` |

Modern/Mono cards use `--fx-card` / `--fx-card-2` (the source's card tones), applied in `modern.css`; `base-200/300` there are Eva's `--eu-surface/-2`.

**B. daisyUI slots Eva has no counterpart for** point at *another daisyUI slot*, so the relationship is explicit and follows any later change:

| daisyUI slot | = | Why |
|---|---|---|
| `secondary`, `accent`, `warning` | `primary` | Eva has one accent (amber also reads as its warn) |
| `secondary-content`, `accent-content`, `warning-content` | `primary-content` | |
| `neutral` / `neutral-content` | `base-300` / `base-content` | Eva's monolith look (`#050505` / `#f4f1ea` literals) is applied by rule on `btn-neutral`, `badge-neutral`, not through this key |

**C. Eva tokens with no theme key** bind to the daisyUI **component hook** that does the same job:

| Eva token (job) | daisyUI hook | Where |
|---|---|---|
| `--eu-glow` (accent glow) | `--btn-shadow` (on `btn-primary`), `box-shadow` on popovers/modal | components.css |
| `--eu-alert-glow` | `--btn-shadow` (on `btn-error`), alert/badge `box-shadow` | components.css |
| `--eu-border` (control frame) | `--input-color` (input, textarea); `--tab-border-color`-style frames via `border-color` | components.css |
| `--eu-border-soft` (row lines, dividers, tracks) | `--divider-color`; table/row/tab-divider borders | components.css |
| `--eu-muted` (secondary text) | no daisyUI hook; applied to `.tab`, `.collapse-content`, `.stat-*`, etc. by rule | components.css |
| `--eu-ease-out`, `--eu-beat` | no daisyUI hook; transition/animation timing in our rules | components.css |

Non-colour keys: `--radius-*` = 0 (Eva is square in all three themes); `--border` is the hairline width (1.5px Original, 1px Modern/Mono); `--depth`, `--noise` = 0 (Eva is flat).

### 3.3 Eva tokens in `vars.css` (verbatim names and values)

`--eu-bg --eu-surface --eu-surface-2 --eu-accent --eu-accent-ink --eu-border --eu-border-soft --eu-ink --eu-muted --eu-mint --eu-alert --eu-alert-lift --eu-blue --eu-glow --eu-alert-glow --eu-ease-out --eu-beat` in all three themes, plus the `--fx-*` set (`ink white grey grey-mid grey-dim off plate yellow yellow-mid yellow-dim red red-fill frame* blue blue-lit card card-2 line line-2 overlay`) in Modern and Mono. Values are in `analysis/eva-original.md` §1 and `analysis/eva-modern-mono.md` §1.

Two deliberate deviations: (1) `--eu-glow` / `--eu-alert-glow` are `0 0 0 0 transparent` in Modern/Mono, not `none`, because they are comma-combined in `box-shadow` and an invalid `none` would drop the whole declaration; (2) three helper tokens we derive, not in Eva: `--eva-frame` (2px Original / 1px others), `--eva-label-*` (the label type spec), `--eva-body-font`.

Layout/surface mapping used by the daisyUI keys: Original `base-200` = `--eu-surface`, `base-300` = `--eu-surface-2`; Modern/Mono `base-200` = `--fx-card`, `base-300` = `--fx-card-2`.

### 3.4 Instruments: follow Eva's own per-component variables

The instrument components already theme themselves through local variables (`--af-*` alert-flash, `--cb-*` connectors, `--sm-*` system map, `--sy-*` sync, `--ac-*` area chart, `--wf-*` waveform, `--tm-*` topo, `--mtr-*` meter, `--eu-flow-*`, `--cd-*` countdown). **Keep those names and Eva's per-theme values** (`analysis/eva-custom-components.md`, `analysis/eva-modern-mono.md` §1.4). Where Eva hard-codes a colour with no variable (hex-field chrome, countdown chassis, system-map bar fills, canvas skins), expose it as a local variable of the same style, with Eva's literal as the default per theme; do not substitute our own colours. The analysis's proposed shared `--eva-tone-*` set is **not adopted** unless a concrete porting need appears, since it would introduce a second palette vocabulary next to Eva's.

### 3.5 Typography

| Role | Original | Modern / Mono |
|---|---|---|
| `--eva-telop` labels/headings | Barlow Condensed 500/700 | Geist |
| `--eva-mono` body, data, tooltips, inputs, cells | Share Tech Mono | Geist Mono |
| `--eva-mincho` kanji | Shippori Mincho B1 800, `scaleX(.75–.84)` | **same** (Geist has no kanji) |
| `--eva-serif` monolith | Newsreader 600/700 | Geist |
| `--eva-display` big numerals | League Gothic | Geist |
| `--eva-wide` | Archivo | Geist |
| `--eva-type` | Courier Prime | Geist Mono |
| Label spec | 700 / 13px / 1 / `.08em` / caps | 600 / 12px / `.1em` / caps (btn), 500 / 11px / `.05em` / caps (field labels) |
| Name spec | caps telop 14–16px | 400 / 14px / sentence case |
| Page body (`.eva-root`) | **telop** (Barlow Condensed); mono only where a component sets it (descriptions, inputs, table cells, tooltips) | Geist (data stays Geist Mono) |

Font swaps change geometry (Geist is wider than Barlow Condensed). Size tokens are per theme; the source shrinks type for Modern in dense components (system map ×0.84, countdown lamps 8px, hex headline 9px).

### 3.6 Motion

One ease-out (`--eu-ease-out`) for anything entering or pressed; blinks/strobes are **stepped** (`steps(1,end)`), never eased, in multiples of `--eu-beat`. Press scale: `.97` on small controls, `.99` on wide rows; colour fades 120ms. Honour `prefers-reduced-motion`: keep colour fades, drop movement.

---

## 4. Per-theme rule sets

### Original (20 rules, from `eva-original.md` §7, condensed)
1. Every control has a **1.5–2px frame in the accent** (dialog 2.5px). Radius 0, always.
2. Fills mean *state*: selected = solid accent slab, primary = solid accent + glow, emergency = solid alarm + glow. Everything else is outlined on `base-200`.
3. Labels: telop caps, `.08em`. Body/data: mono. Kanji captions: mincho 800, squashed `scaleX(~.78)`, in accent or muted.
4. Colour semantics: amber = live/selected; **mint = nominal/ok**; vermilion = alarm; blue = second series; ivory/paper = monolith.
5. Glow only on accent-primary, popovers/dialogs/select content, alarm things. Glow is a token, never inline.
6. Emergency = `error` fill with `error-content` text, `--eu-alert-glow`, and the red/black hazard stripe (`-45deg`, 8px or 12px pitch).
7. Inputs are fully framed (1.5px `--eu-border`) on `base-100` (darker than the card).
8. Hover exists only on buttons (`brightness(1.12)`); other widgets have none in the source, so we add the minimum (§10-D4). Focus: 2px ink outline, 2px offset.
9. Sub-themes (red, episode-bw, sound-only) exist in CSS but nothing selects them; they only re-tint tokens. Mint/alert/blue never change.

### Modern (from `eva-modern-mono.md` §7, condensed)
1. Depth is **tone**, not lines: page → card → nested = `#09090b → #18181b → #27272a`. Cards: no border, no shadow, no radius.
2. Controls use `1px` hairlines (`--eu-border`). No coloured frames, no glow, no text-shadow.
3. Floating surfaces (popover, tooltip, select, dialog, toast): `base-200`, 1px `--eu-border-soft`, shadow `0 16px 48px rgb(0 0 0/.75)`. **The only shadow in the theme.**
4. Buttons: 40px, `padding 0 24px`, `12/600/.1em` caps. secondary = grey slab, primary = `#d5b465` block, nominal = hairline outline, emergency = 20% red tint + red text, monolith = hairline in the wide face.
5. Badges are **bare coloured text** (10/600/.1em caps). State = colour only.
6. Selected = **type colour**, never a slab: yellow type + inset hairline (nav, accordion), white type on 4.5% white tint (seg, tab), yellow-tinted outline (toggle). Exception: switch-on is a solid yellow slab.
7. Inputs/textarea/select trigger: **underline only**, transparent bg.
8. Slider: 1px track, 3px yellow run, 6×18 solid yellow tab with a 2px ink ring. Progress: 5px hatched track, 3px fill.
9. Hazard becomes a **1px red hatch** (`-45deg`, 1px/7px) on transparent. Lamps: unlit = 1px outline, lit = 38–45% tone tint + solid border.
10. Alert/dialog/toast emergency = 16% red-fill tint over card with a 32% red border.
11. Focus: `1px solid` accent, offset 2px.
12. Spacing is generous (24–56px gaps, 28–32px card padding).
13. Nominal is **grey**, never green. Amber = live, vermilion = alarm, blue = second series.

### Mono
Everything in Modern, with: no hue; alarm = white (`--eu-alert #fff`, tints become `#8c8c8c`); accent `#e9e9e9`; no glow and bloom off; severity by brightness + stroke weight; failed/severed things *invert* (`#cfcfcf` fill, `#fff` stroke, dark text); layout, type, radii identical to Modern.

---

## 5. Cross-theme component map: standard widgets

Eva has **no hover/invalid/checked CSS** for most widgets; "Hover" below is our addition (§10-D4). Naming traps are in bold.

| Eva widget | daisyUI hook | Original | Modern | Mono | Notes |
|---|---|---|---|---|---|
| **Button** `eu-btn` | `btn` | secondary = outlined accent on `base-200`; primary = solid + glow; nominal = outlined mint; emergency = solid alarm + glow; monolith = ivory-on-black, serif. 2px frame | 40px; secondary = `base-300` slab, white text, no border; primary = accent block; nominal/monolith = hairline; emergency = 20% red tint + red text | as Modern, grey tokens | **Eva "secondary" is the default look, not a colour.** Map: primary→`btn-primary`, secondary→`btn` / `btn-secondary`, nominal→`btn-success`/`btn-nominal`, emergency→`btn-error`/`btn-emergency`, monolith→`btn-neutral`/`btn-monolith`. Re-declare hover/active vars yourself (our layer kills daisy's) |
| **Badge** | `badge` | boxed 1.5px, 12px caps; variants blue/mint/emergency/red-plate/monolith | bare 10px caps text | same | no `red-plate` mapping yet |
| **Card** | `card` | frame 2px accent-ish on `base-200`; variants: episode (ivory 2px on `#050505`), monolith (outlined numerals, red rule), chamber (green clipped slab) | `base-200`, no border/shadow; chamber = notched glass | greys | episode/monolith/chamber need `.eva-card-*` classes |
| **Alert** | `alert` | 2px frame, 10px accent rail; emergency 22px hazard rail + glow | card + 2px rail + 1px hatch for emergency | white rail/hatch | border-colour/width are *outside* daisy's layers → drive via `--alert-border-color` + inset shadow; transparent border needs `!important` |
| **Alert dialog / Dialog** | `modal` (`<dialog>`) | 2.5px accent frame, glow, 14px hazard bar, 22px caps title, backdrop `rgb(4 2 3/.84)` | 1px hairline, overlay surface, big shadow, 18px caps title, 1px hatch | same | emergency variant = alarm frame |
| **Checkbox** | `checkbox` inside `.eva-row` | 18px square, 1.5px accent frame; checked = small **mint square** (not a tick) | hairline box, **accent** square | `#e9e9e9` square | rows: Modern = `card-2` slab, no border |
| **Radio** | `radio` inside `.eva-row` | 18px square, accent square dot | hairline box, accent square | same | **square**, not round |
| **Collapsible / Accordion** | `collapse` | 2px frame; accordion trigger grid: num · title · jp · chevron; open = `base-300` + accent text | card; open = accent type + 2px left bar; 14px sentence case | same | extra columns (num, jp) need markup |
| **Input / Textarea** | `input` / `textarea` (+`fieldset-legend`) | full 1.5px frame, `base-100` bg, mono 13px; label = accent caps telop | **underline only**, transparent | same | add clear-button group (`.eva-input-group`) |
| **Select** | `select` (native) or choices-ember | frame in accent, caps telop 14px; list = 2px frame + glow; highlight = solid accent | underline trigger; highlight = accent 10% tint | same | custom list → themed Choices |
| **Slider** | `range` | 5px track, accent fill + glow, 11×18 thumb with accent border | 1px track, 3px run, 6×18 solid tab, ink ring | `#e9e9e9` | do not zero the WebKit thumb shadow (it is the fill) |
| **Switch** | `toggle` | 44×22 square, accent frame; on = mint frame, 22% mint fill, mint thumb | hairline; on = **solid accent slab**, dark thumb | same, grey | **Eva "Switch" = daisy `toggle`** |
| **Toggle / Toggle group** | `btn` + `aria-pressed` (`join`) | accent outline on surface; pressed = solid mint | transparent, muted-accent; pressed = accent outline + 8% tint | greys | **Eva "Toggle" is a pressed button, not daisy `toggle`** |
| **Segmented control** | `join` of `btn` | accent frame, selected = solid accent (tones mint/alert) | `base-300` track, selected = white type + 4.5% tint + hairline | same | new `.eva-seg` |
| **Tabs** | `tabs` / `tab` | boxed 1.5px frame, selected = solid accent slab | card, selected = white type on tint | same | source has a right-hairline artefact in Modern; do not copy |
| **Table** | `table` | 1.5px frame, header `base-300` accent caps telop 12px, mono 12.5px cells | frameless, header 11px caps muted-accent, 1px row lines | same | |
| **Progress** | `progress` | 12px bordered track on `base-100`, fill by tone (accent/mint/alarm) | 5px hatched track, 3px fill | same | meters/level bars are custom |
| **Popover / Tooltip** | `dropdown-content` / `tooltip` (+ floating-ember) | 2px accent frame, glow, `base-200` | 1px hairline, big shadow | same | |
| **Toast** | `toast` + `alert` | 2px frame, glow if emergency, slides down 8px | 1px hairline, shadow | same | stack, top |
| **Kbd, link, divider, navbar, menu, stat** | same names | accent-tinted | muted | muted | not in Eva's widget list; derive from the rules above |

---

## 6. Custom / instrument components → Ember packages

Ported as `eva-ember` unless noted. Difficulty from `analysis/eva-custom-components.md` §22. **Mechanism: HTML+CSS or SVG with tokens; Canvas ones read tokens via `getComputedStyle`.**

| Component | Package | Technique | Difficulty | Theme hooks |
|---|---|---|---|---|
| Alert Flash | eva-ember | HTML/CSS | low | already tokenised `--af-*` |
| Emergency Hex | eva-ember | SVG | low | `tone` ignored in Modern/Mono |
| Countdown (7-seg + chassis) | eva-ember | SVG + CSS | low | `--cd-*` |
| Meter / Progress / Level Bars | eva-ember | HTML/CSS | low | tone `mint|amber|red|grey`, size `sm|md|lg`; Mono ramp |
| Stat Tile / Status Plate | eva-ember | HTML | low | tones `default|ok|warn|alert` |
| Area chart | eva-ember | SVG | low–med | `--ac-*` |
| Bar / Line chart | eva-ember | SVG | med | `--chart-*`, alarm beat |
| Hex Field (A.T. field) | eva-ember | Canvas2D | med | `FIELD_SKIN` → `--eva-field-*` |
| Waveform | eva-ember | Canvas2D | med | `--wf-*` (already CSS vars) |
| Emergency (full-viewport) | eva-ember | DOM + CSS | med | `@property` colours |
| Scope / Phase plot / Offset strips / Sync block | eva-ember | SVG | med | `--sy-*`; Mono encodes by stroke |
| Connectors | eva-ember | CSS + SVG | med–high | `--cb-*`, `@property`, capsules in FUI |
| System Map | eva-ember-topo | SVG | med–high | `--sm-*` |
| Topo Map | eva-ember-topo | three.js | **high** | `TOPO_SKIN` → `--eva-topo-*` |
| Logic Flow | eva-ember-flow | `@xyflow/system` port | **high** | `--eu-flow-*` |
| Post layer (bloom/grain/vignette) | eva-ember-post | WebGPU | high (vignette+grain are static CSS) | `--eva-halation` |

---

## 7. daisyUI mechanics (rules for writing overrides)

1. **Layering.** All overrides go in `@layer utilities.eva`, imported *after* `@plugin "daisyui"`. It beats every daisyUI sublayer and loses to Tailwind utility classes, which is what we want.
2. **Direct declarations.** Some daisyUI properties sit outside its nested layers and beat us: `.alert` border width/colour, `.join-item` border-width/radius/margins, `.kbd` box-shadow, `.collapse` visibility, `.countdown` line-height, RTL input radii. Use the var hook (`--alert-border-color`), a local `--border`, or `!important` *only there*.
3. **State vars die in our layer.** Setting `--btn-bg` / `--input-color` in `utilities.eva` overrides daisyUI's hover/active/focus/validator rewrites. **Re-declare each state yourself** or you lose it. We do hover with `filter` and press with `scale`.
4. **Role classes.** Don't hard-set `--input-color` on `.checkbox/.radio/.toggle` unconditionally; it defeats `checkbox-error`, `toggle-success`, etc.
5. **Pseudo-element glyphs.** Checkbox tick, radio dot, select chevron, collapse arrow, tooltip tail, loading are drawn with `clip-path`/`mask`/gradients on `:before`/`:after`. Replace the drawing, not the colour.
6. **Gaps daisyUI can't fill with theme vars:** font, glow, stripes, per-component border width, motion, backdrops, container surfaces (`card`, `menu`, `navbar`, `table` ship transparent). All via `--eva-*` + rules in our layer.
7. **Avoid `none`** in any var that is comma-combined (box-shadow). Use `0 0 0 0 transparent`.
8. **`.btn` state-fill hooks** (when you do want them): `--btn-bg`, `--btn-fg`, `--btn-border`, `--btn-color`, `--btn-p`, `--size`, `--fontsize`, `--btn-shadow`, `--btn-inset`. Full per-component lookup is in `analysis/daisyui-v5.md` §3.6.

---

## 8. Rules for theming your Ember addons (choices, glide-data-grid, floating, milkdown, and the new ones)

1. Each addon exposes **its own local vars** (`--choices-*`, `--gdg-*`, `--floating-*`, `--milkdown-*`) with defaults mapped from **daisyUI role vars only** (so it works in any daisyUI theme).
2. Eva integration CSS (in `eva-daisyui/integrations/<addon>.css`) maps the addon's local vars to `--eva-*` and adds *structural* Eva rules (hairline vs frame) behind `[data-theme^="eva-"]`.
3. Ship addon CSS in `layer(components)` or lower so utilities win (matches your choices-ember README), and Eva integration in `utilities.eva`.
4. Floating surfaces (floating-ember tooltips/popovers, Choices dropdowns, Milkdown menus) follow the **floating-surface spec**: Original = 2px accent frame + glow; Modern/Mono = `base-200`, 1px `--eu-border-soft`, `0 16px 48px rgb(0 0 0/.75)`.
5. Data grids (glide-data-grid): canvas, so colours come from `getComputedStyle` of a root carrying `--eva-*`; re-read on `data-theme` change. Header = §5 *Table* header; selection = accent; grid lines = `--eu-border-soft`.
6. Editors (milkdown): body = `--eva-body-font` (telop in Original, Geist otherwise), code = mono, headings = telop caps, code = `--eva-mono`, selection = primary.

---

## 9. Status of the fix list (2026-12-13)

| # | Item | Status |
|---|---|---|
| 1 | Tokens: use Eva's own names and values; daisyUI keys point at them | done (`vars.css`, `themes.css`) |
| 2 | Keys defined by function (contract in 3.2, enforced by `scripts/check-contract.mjs`); extra brand slots alias `primary` at the daisyUI level; no invented colours | done |
| 3 | Body font in Original is telop, not mono | done |
| 4 | Hover on buttons only (as in the source); no invented hover elsewhere | done (menu highlight = Eva select-item highlight) |
| 5 | Modern/Mono: button, badge, card, alert, check/radio/switch rows, inputs/select/textarea (underline), switch, slider, progress, tabs, table, tooltip/dropdown/modal, accordion, focus ring | done (`modern.css`), verified visually for Original and Modern |
| 6 | Slider: thin fill needs `--eva-pct`; daisyUI's thumb-shadow fill can't be thin | done; the `range-fill` modifier (demo-app) moves into `eva-ember` |
| 7 | `.join` border width ineffective | done (local `--border` on `.join`) |
| 8 | `--input-color` no longer hard-set on checkbox/radio/toggle | done (borders set directly instead) |
| 9 | Toggle-button pressed state (`btn-active`, `aria-pressed`, `:checked`) | done |
| 10 | Mono verified visually (buttons, alerts, rows, fields, slider, tabs, table, accordion). Modern select list, modal and tooltip not yet exercised in the demo | open |
| 11 | Widgets still to build/verify against live Eva pages: segmented control, toggle group, toast stack, popover, select list, dialog, accordion columns, card variants (episode/monolith/chamber), `badge` `red-plate` verified | open |
| 12 | Original sub-themes (red, episode-bw, sound-only) | **not shipped**: Eva never selects them (dead CSS in the source) |

---

## 10. Decisions (resolved 2026-12-13)

| # | Decision |
|---|---|
| D1 | Eva's accent = daisyUI `primary` (button borders use it). daisyUI's `secondary`/`accent`/`warning` slots are defined as `primary` at the daisyUI level (section 3.2 B), not as separate Eva references. No extra brand colours. |
| D2 | No colour that Eva doesn't define. Eva's own variables are the design system; daisyUI keys reference them. `success` = `--eu-mint` (grey in Modern/Mono). |
| D3 | Do not ship Original's extra palettes; Eva never uses them. |
| D4 | Match Eva: hover only on buttons. Modern/Mono add no hover to standard widgets. |
| D5 | Match Eva: bloom, grain and vignette belong to the separate optional post layer (`eva-ember-post`); halation is off in Mono. |
| D6 | Match Eva: the page font is telop in Original, Geist in Modern/Mono. Mono (Share Tech Mono / Geist Mono) is applied per component. |
