# Eva design system for daisyUI

One page: the tokens, how they map to daisyUI, and how to use them. Rules about *what each theme looks like* are in `THEME-GUIDE.md`; the task list is `../PLAN.md`.

**Principle.** Eva's own CSS variables are the design system. daisyUI is configured *from* them, by function. We invent no colour Eva doesn't define.

```
EVA tokens  --eu-*  --fx-*  (+ fonts --eva-*)      packages/eva-daisyui/src/vars.css    values per theme
     │  same job
     ▼
daisyUI keys  --color-*  --border  --radius-*      packages/eva-daisyui/src/themes.css  one mapping, 3 themes
     │  consumed by
     ▼
daisyUI components + our overrides                 packages/eva-daisyui/src/components.css, modern.css
     │
     ▼
component-local vars (--af-*, --cb-*, --wf-* …)    eva-ember components, default = var(--eu-*)
```

Check it any time: `pnpm check:contract` (see §7).

---

## 1. Eva tokens and their values

Defined in `vars.css` for `[data-theme="eva-original" | "eva-modern" | "eva-mono"]`. Names and values are Eva's own.

### `--eu-*`: the semantic set (all three themes)

| Token | Job | Original | Modern | Mono |
|---|---|---|---|---|
| `--eu-bg` | page / void | `#060405` | `#09090b` | `#0a0a0a` |
| `--eu-surface` | raised surface | `#0b0607` | `#0f0f12` | `#0e0e0e` |
| `--eu-surface-2` | nested surface | `#12090a` | `#18181b` | `#171717` |
| `--eu-ink` | text | `#f4e8dc` | `#fafafa` | `#ffffff` |
| `--eu-muted` | secondary text | ink 62% | `#9f9fa9` | `#a1a1a1` |
| `--eu-accent` | live / selected / primary | `#f08724` | `#d5b465` | `#e9e9e9` |
| `--eu-accent-ink` | ink on a filled accent | `#060405` | `#09090b` | `#0a0a0a` |
| `--eu-border` | control frame | accent 50% | white 15% | white 16% |
| `--eu-border-soft` | row lines, dividers, tracks | accent 24% | white 10% | white 10% |
| `--eu-mint` | nominal / ok | `#5ee39b` | `#9f9fa9` (grey) | `#9c9c9c` |
| `--eu-alert` | alarm / emergency | `#e31c18` | `#e0361c` | `#ffffff` |
| `--eu-alert-lift` | ink on a filled alarm | `#4a0700` | `#09090b` | `#0a0a0a` |
| `--eu-blue` | second series / info | `#4c96ff` | `#5a69c4` | `#b4b4b4` |
| `--eu-glow` | accent glow | `0 0 12px rgb(240 135 36/.42)` | none* | none* |
| `--eu-alert-glow` | alarm glow | `0 0 14px rgb(227 28 24/.55)` | none* | none* |
| `--eu-ease-out` | enter / press easing | `cubic-bezier(.23,1,.32,1)` | same | same |
| `--eu-beat` | alarm rhythm | `500ms` | same | same |

\* Written `0 0 0 0 transparent`, not `none`, so it stays valid inside a comma-separated `box-shadow`.

### `--fx-*`: Modern and Mono's private palette

Only Modern and Mono define it, and **only `modern.css` and Modern/Mono-specific component rules read it**, exactly as Eva does. Both themes derive their `--eu-*` from it.

| Token | Modern | Mono |
|---|---|---|
| `--fx-ink` / `--fx-white` | `#09090b` / `#fafafa` | `#0a0a0a` / `#ffffff` |
| `--fx-card` / `--fx-card-2` / `--fx-overlay` | `#18181b` / `#27272a` / `#18181b` | `#171717` / `#212121` / `#171717` |
| `--fx-line` / `--fx-line-2` | white 10% / 15% | white 10% / 16% |
| `--fx-grey` / `-mid` / `-dim` | `#9f9fa9` / `#71717b` / `#27272a` | `#9c9c9c` / `#5f5f5f` / `#262626` |
| `--fx-yellow` / `-mid` / `-dim` | `#d5b465` / `#8a733f` / `#372d17` | `#e9e9e9` / `#8a8a8a` / `#333333` |
| `--fx-red` / `--fx-red-fill` | `#e0361c` / `#7e1f10` | `#ffffff` / `#8c8c8c` |
| `--fx-blue` / `--fx-blue-lit` | `#5a69c4` / `#8f9bdc` | `#7a7a7a` / `#b4b4b4` |
| `--fx-frame` / `-mid` / `-dim` | `#e8441f` / `#8c2810` / `#331007` | `#6a6a6a` / `#444444` / `#232323` |
| `--fx-off`, `--fx-plate`, `--fx-grey-dim` | `#1f1f23`, `#09090b`, `#27272a` | `#1a1a1a`, `#0a0a0a`, `#262626` |

### `--eva-*`: fonts (Eva's) and three helpers (ours)

| Token | Original | Modern / Mono |
|---|---|---|
| `--eva-telop` (labels, headings, page font) | Barlow Condensed | Geist (family `Geist Sans`) |
| `--eva-mono` (data, inputs, cells, tooltips) | Share Tech Mono | Geist Mono |
| `--eva-mincho` (kanji) | Shippori Mincho B1 | same |
| `--eva-serif`, `--eva-display`, `--eva-wide`, `--eva-type` | Newsreader, League Gothic, Archivo, Courier Prime | Geist / Geist / Geist / Geist Mono |
| **ours:** `--eva-frame` | 2px | 1px |
| **ours:** `--eva-label-{font,weight,size,tracking}` | telop / 700 / 13px / .08em | Geist / 600 / 12px / .1em |
| **ours:** `--eva-body-font` | telop | Geist |

---

## 2. Eva token → daisyUI key (by function)

Same in all three themes; only the Eva values differ. Defined in `themes.css`. A daisyUI key is defined by the Eva token that does **the same job**, never by whichever token shares the hex.

| daisyUI key | = Eva token | Job |
|---|---|---|
| `base-100` | `--eu-bg` | page / void |
| `base-200` | `--eu-surface` | raised surface |
| `base-300` | `--eu-surface-2` | nested surface |
| `base-content` | `--eu-ink` | text |
| `primary` | `--eu-accent` | the accent |
| `primary-content` | `--eu-accent-ink` | ink on filled accent |
| `success` | `--eu-mint` | nominal / ok |
| `success-content`, `info-content` | `--eu-accent-ink` | Eva's "dark ink on a filled colour" |
| `error` | `--eu-alert` | alarm |
| `error-content` | `--eu-alert-lift` | ink on filled alarm |
| `info` | `--eu-blue` | second series / info |

**daisyUI slots with no Eva counterpart** point at another *daisyUI* slot (so the relationship is visible, and follows any later change to the target):

| slot | = |
|---|---|
| `secondary`, `accent`, `warning` | `primary` |
| `secondary-content`, `accent-content`, `warning-content` | `primary-content` |
| `neutral`, `neutral-content` | `base-300`, `base-content` |

(Eva's "monolith" look, `#050505` on `#f4f1ea`, is applied by rule to `btn-neutral` and `badge-neutral`, not through the `neutral` key.)

Non-colour keys: `--radius-*` = 0 (Eva is square in every theme), `--border` = 1.5px Original / 1px Modern, Mono, `--depth` = `--noise` = 0.

## 3. Eva token → daisyUI component hook (no theme key exists)

| Eva token | daisyUI hook | Used in |
|---|---|---|
| `--eu-glow` | `--btn-shadow` (on `btn-primary`); `box-shadow` on popovers/modal | components.css |
| `--eu-alert-glow` | `--btn-shadow` (on `btn-error`); alert/badge `box-shadow` | components.css |
| `--eu-border` | `--input-color` (input, textarea); `border-color` on frames | components.css |
| `--eu-border-soft` | `--divider-color`; table/row/tab-divider borders | components.css |
| `--eu-muted` | none in daisyUI; applied by rule (`.tab`, `.collapse-content`, …) | components.css |
| `--eu-ease-out`, `--eu-beat` | none; transitions and animations in our rules | components.css |

---

## 4. How to style a component (cookbook)

All our CSS goes in `@layer utilities.eva` (declared after daisyUI's plugin) and is scoped `[data-theme^="eva-"]`. Structural differences for Modern + Mono go in `modern.css` under `:is([data-theme="eva-modern"], [data-theme="eva-mono"])`.

| I need | Use | Example |
|---|---|---|
| a control frame | `--eu-border` (or `--eu-accent` for an accent frame) with `--border` / `--eva-frame` | `border: var(--border) solid var(--eu-border)` |
| a divider or row line | `--eu-border-soft` | `border-bottom: 1px solid var(--eu-border-soft)` |
| page / card / nested fill | `--color-base-100/200/300` | `background: var(--color-base-200)` |
| body / secondary text | `--eu-ink` / `--eu-muted` | `color: var(--eu-muted)` |
| a label | the label type spec | `font: var(--eva-label-weight) var(--eva-label-size)/1 var(--eva-label-font); letter-spacing: var(--eva-label-tracking); text-transform: uppercase` |
| a data / input font | `--eva-mono` | `font-family: var(--eva-mono)` |
| a selected state | Original: solid accent. Modern/Mono: accent type + hairline or 4.5% tint (structural) | `background: var(--eu-accent); color: var(--eu-accent-ink)` |
| nominal / ok | `--eu-mint` | `color: var(--eu-mint)` |
| alarm / emergency | `--eu-alert` fill, `--eu-alert-lift` ink, `--eu-alert-glow` | `background: var(--eu-alert); color: var(--eu-alert-lift)` |
| second series / info | `--eu-blue` | |
| a glow | the token, via the hook where one exists | `--btn-shadow: var(--eu-glow)` |
| a floating surface | Original: `base-200`, 2px accent frame, `--eu-glow`. Modern/Mono: `--fx-overlay`, 1px `--fx-line`, `0 16px 48px rgb(0 0 0/.75)` | |
| a kanji caption | `.eva-jp` (mincho 800, `scaleX(.8)`) | |
| press / enter motion | `--eu-ease-out`; blinks `steps(1,end)` in multiples of `--eu-beat` | `transition: scale 100ms var(--eu-ease-out)` |
| a new instrument colour | a **local** var on the component root, default = a `--eu-*` token | `--wf-accent: var(--eu-accent)` |

### Do

- Read `--eu-*` / the daisyUI keys in components. Use `--fx-*` only in Modern/Mono structural rules.
- When a daisyUI variable controls a state (`--btn-bg`, `--input-color`), **re-declare its hover/active/checked states yourself**: our layer beats daisyUI's own rewrites.
- Drive daisyUI's out-of-layer properties (alert border) through their variable (`--alert-border-color`) and a local `--border`, with `!important` only where unavoidable.
- Canvas / WebGL components resolve colours with `getComputedStyle` on their root and re-read when `data-theme` changes.

### Don't

- Don't write a hex or `rgb()` literal. (Eva's own hardcodes are the only exceptions: monolith `#050505`/`#f4f1ea`/`#e6e4de`, mint-fill ink `#050a07`, badge blue `#7cc0ff`, and the show cards: monolith card `#060608`, vote card fills and inks `#5ee993`/`#060a08`, `#b8160c`/`#2c0402`, `#7bb8f5`/`#081426`, plus their translucent paper whites. Instrument hardcodes are not written in component CSS: they are the `--eu-flash-*`, `--eu-hex-*` and `--eu-cd-*` tokens in `vars.css`.)
- Gauge tones are Eva's `--mtr-amber` / `--mtr-mint` / `--mtr-red` (from `evangelion-meter.css`), set per theme in `vars.css`. Mono's ramp `#c8c8c8` / `#9c9c9c` / `#ffffff` is Eva's own literal set.
- Don't invent a colour, a hover state, or a variant Eva doesn't have. Hover exists on buttons only.
- Don't map a daisyUI key to an Eva token because the hex matches; map it by job.
- Don't use `secondary` / `accent` / `warning` expecting a different colour. They alias `primary`.
- Don't put `none` in a comma-combined `box-shadow` variable; use `0 0 0 0 transparent`.
- Don't add a per-theme selector for something a token value can express. Structure only.

---

## 5. Adding a token

1. Add it to all three theme blocks in `vars.css` with Eva's value (or the source's value for that theme).
2. If a daisyUI key does the same job, point the key at it in all three blocks of `themes.css`; otherwise bind it to the matching component hook (§3) and add a row there.
3. `pnpm check:contract`.
4. Add it to the tables in this file.

## 6. Adding a theme

1. Add a `[data-theme="eva-<name>"]` block to `vars.css` defining **every** `--eu-*` token (and `--fx-*` if it derives from them).
2. Add a `@plugin "daisyui/theme"` block to `themes.css` with the same key mapping (copy an existing one, change `name` and `--border`).
3. If it shares Modern/Mono structure, add it to the `:is(...)` in `modern.css`.
4. `pnpm check:contract`, then look at the demo.

## 7. Checking the contract

```sh
pnpm check:contract      # from the repo root
# or: node packages/eva-daisyui/scripts/check-contract.mjs
```

It fails if:
- a `--color-*` key in `themes.css` is a literal, or references anything except `var(--eu-*)` or `var(--color-*)` (so `--fx-*` can't leak into the mapping);
- an `--eu-*` token a key depends on is missing from any of the three themes in `vars.css`.

It warns about colour literals in `components.css` / `modern.css` outside Eva's own allow-listed hardcodes (the `#0000` it reports is daisyUI's transparent default).

It does **not** check: that a component actually uses tokens correctly, that Modern/Mono structural rules exist for a widget, or visual fidelity. Those are checked by looking at the demo and the live Eva page.
