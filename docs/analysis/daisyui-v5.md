# daisyUI v5 reference for custom theming (v5.8.3)

Source of truth: `/Users/jxhui/Developer/eva/demo-app/node_modules/daisyui` (components/*.css, theme/*.css, base/, functions/, utilities/). Layer behaviour in section 2 was verified by compiling a real Tailwind 4.3.5 build with the plugin plus an `@layer utilities.eva` block, not just by reading source. The per-declaration layer scan covered every `components/*.css` plus `utilities/join|glass|typography`.

Contents: 1 Theme system | 2 Cascade layers | 3 Per-component reference | 4 Colour semantics | 5 Limitations | 6 Audit of current Eva overrides

---

## 1. Theme system

### 1.1 Complete theme variable list

A theme is a flat set of CSS custom properties plus `color-scheme`. Every built-in theme defines exactly these 30 keys (nothing more):

| Variable | Meaning | `light` default | `dark` default |
|---|---|---|---|
| `color-scheme` | `light`/`dark`; drives native controls, scrollbars | light | dark |
| `--color-base-100` | page / surface background. Also input, select, textarea, modal-box, dock, toggle-thumb-track, tab-active bg, skeleton highlight | `oklch(100% 0 0)` | `oklch(25.33% 0.016 252.42)` |
| `--color-base-200` | one step off the page: default `.btn` bg, `.alert` bg, `.kbd`, `.badge-ghost`, `.tabs-box` bg, `.table-zebra` rows, disabled input bg, hover row | `oklch(98% 0 0)` | `oklch(23.26% 0.014 253.1)` |
| `--color-base-300` | two steps off: `.chat-bubble`, `.skeleton`, `.step` rail, `.timeline` hr and box border, `.avatar-offline`, `.tab` border colour, `.table-zebra` hover | `oklch(95% 0 0)` | `oklch(21.15% 0.012 254.09)` |
| `--color-base-content` | text/icons on base-*; also the source for all "ghost" borders (`color-mix` at 5 to 60%) | `oklch(21% 0.006 285.885)` | `oklch(97.807% 0.029 256.847)` |
| `--color-primary` / `-content` | brand / main CTA | `oklch(45% 0.24 277.023)` / `oklch(93% 0.034 272.788)` | `oklch(58% 0.233 277.117)` / `oklch(96% 0.018 272.314)` |
| `--color-secondary` / `-content` | secondary brand | `oklch(65% 0.241 354.308)` / `oklch(94% 0.028 342.258)` | same |
| `--color-accent` / `-content` | third brand colour | `oklch(77% 0.152 181.912)` / `oklch(38% 0.063 188.416)` | same |
| `--color-neutral` / `-content` | non-semantic dark/inverted surface: tooltip, mockup-code, `btn-neutral`, active menu item, hero-overlay | `oklch(14% 0.005 285.823)` / `oklch(92% 0.004 286.32)` | same |
| `--color-info` / `-content` | info state | `oklch(74% 0.16 232.661)` / `oklch(29% 0.066 243.157)` | same |
| `--color-success` / `-content` | success state (also `avatar-online`, `validator` valid) | `oklch(76% 0.177 163.223)` / `oklch(37% 0.077 168.94)` | same |
| `--color-warning` / `-content` | warning state | `oklch(82% 0.189 84.429)` / `oklch(41% 0.112 45.904)` | same |
| `--color-error` / `-content` | error state (also `validator` invalid) | `oklch(71% 0.194 13.428)` / `oklch(27% 0.105 12.094)` | same |
| `--radius-selector` | radius of small selectors: checkbox, toggle (and its thumb), badge, status, timeline hr ends, range track/thumb (radio is always fully round) | `0.5rem` | `0.5rem` |
| `--radius-field` | radius of fields and buttons: btn, input, select, textarea, file-input, kbd, tooltip, menu items, tab, chat-bubble, join | `0.25rem` | `0.25rem` |
| `--radius-box` | radius of containers: card, modal-box, alert, table, dropdown/select picker, collapse, stats, skeleton, progress, dock items | `0.5rem` | `0.5rem` |
| `--size-selector` | base unit for selector sizes: `checkbox/radio/toggle/badge/kbd/status/loading/rating/range-thumb` = N x unit | `0.25rem` | `0.25rem` |
| `--size-field` | base unit for field heights: btn/input/select/file-input/tab/otp/megamenu = 10 x unit at md (xs 6, sm 8, lg 12, xl 14) | `0.25rem` | `0.25rem` |
| `--border` | border width used everywhere (`border: var(--border) solid ...`); also feeds join overlap, tab geometry, radio math | `1px` | `1px` |
| `--depth` | 0 or 1 multiplier. Scales every inset highlight, drop shadow, `text-shadow`, button bevel. 0 = flat | `1` | `1` |
| `--noise` | 0 or 1 multiplier. Scales `background-size` of the `--fx-noise` SVG on btn, badge, alert, checkbox, toggle, radio, menu-active. 0 = no grain | `0` | `0` |

Rules of thumb: the numeric flags are multipliers (`calc(var(--depth) * 6%)`, `calc(var(--noise) * 100%)`), so any value between 0 and 1 is valid. `--size-*` are unit multipliers, so `0.25rem` is the standard 4px grid; use `0.28rem` etc. to scale every control at once. `--border` is used both as a length and inside `calc()`, so it must be a length (`1.5px` fine, `0` works but loses join overlap math).

Other root-level variables daisyUI reads that are NOT part of a theme: `--root-bg` (defaults to `--color-base-100`, set by `base/rootcolor`), `--page-scroll-lock`, `--page-has-backdrop`, `--page-scroll-bg` (scroll-lock plumbing), `--fx-noise` (the noise SVG data-URI, set on `:root` in `base/svg`), `--color-black`/`--color-white` (Tailwind; `status` reads `--color-black`), `--tw-*` (Tailwind: `--tw-duration`, `--tw-content`, `--tw-outline-style`, `--tw-border-style`), `--font-mono` (otp). `@property` is registered for only two vars: `--radialprogress` (`<percentage>`, inherits) and `--aura-angle` (`<angle>`, no inherit).

Custom extra keys in a theme block are emitted verbatim in the same selector, so `--eva-*` tokens can live inside `@plugin "daisyui/theme" { ... }` and will re-scope with `data-theme`.

### 1.2 `@plugin "daisyui"` options and `@plugin "daisyui/theme"`

```css
@plugin "daisyui" {
  themes: light --default, dark --prefersdark;   /* default value. "all" = every built-in; false/empty = none */
  root: ":root";            /* where themes attach; use for scoped (shadow-root / container) installs */
  include: btn, card;       /* only these components/base/utilities (comma list or array) */
  exclude: rootscrollgutter; /* names match files in base/ components/ utilities/. "themecontroller" is special: removes the :has() theme-controller selectors */
  prefix: "d-";             /* every class gets the prefix: d-btn, d-btn-primary, d-theme-controller ... */
  logs: false;
}
@plugin "daisyui/theme" {
  name: "mytheme";
  default: true;       /* this theme is the page default */
  prefersdark: false;  /* use when the OS asks for dark and no data-theme is set */
  color-scheme: dark;
  root: ":root";       /* optional */
  themecontroller: true; /* false = drop the :has(input.theme-controller) selector */
  --color-base-100: ...;
  /* ... all the keys of 1.1 plus anything custom */
}
```

Emitted selectors (functions in `theme/index.js` and `functions/pluginOptionsHandler.js`):

- Normal theme: `:root:has(input.theme-controller[value="mytheme"]:checked),[data-theme="mytheme"] { color-scheme: ...; ...tokens }` placed in `@layer base`.
- `default: true`: selector is prefixed with `:where(:root),` which has zero specificity, so any other theme match (data-theme, theme-controller) beats it. Only one theme should be default; later declaration wins ties.
- `prefersdark: true`: an extra `@media (prefers-color-scheme: dark) { :root:not([data-theme]) { ...tokens } }` block. It only applies when no `data-theme` attribute exists anywhere on `:root`.
- `name` equal to a built-in (`light`, `dark`, `nord` ...): custom tokens are merged over the built-in's, so you can override two or three variables of `dark` without restating the rest. `color-scheme` falls back to the built-in's.
- Name is CSS-escaped; keys other than `name, default, prefersdark, color-scheme, root, themecontroller` are copied unchanged as declarations.
- With the default plugin config, `light` (default) and `dark` (prefersdark) are the only built-ins emitted. Other built-ins appear only if listed in `themes:` or `themes: all` (then emitted in the fixed order of `functions/themeOrder.js`: light, dark, cupcake, bumblebee, emerald, corporate, synthwave, retro, cyberpunk, valentine, halloween, garden, forest, aqua, lofi, pastel, fantasy, wireframe, black, luxury, dracula, cmyk, autumn, business, acid, lemonade, night, coffee, winter, dim, nord, sunset, caramellatte, abyss, silk).

Switching themes:

- `<html data-theme="mytheme">` or any element: variables inherit down, so a nested `data-theme` re-themes the subtree. `base/rootcolor` also sets `background-color: var(--root-bg); color: var(--color-base-content)` on **every** `[data-theme]` element, so scoped themes automatically paint their own background and text colour.
- `theme-controller`: any `<input class="theme-controller" type="radio|checkbox" value="mytheme">` that is `:checked` re-themes `:root` via `:root:has(input.theme-controller[value=mytheme]:checked)`. Works without JS. Specificity (0,2,0 + :has args) beats the `:where(:root)` default. Checkbox or radio both work (the selector only needs `:checked`); when nothing matches, the `default` theme applies. A `data-theme` attribute on `:root` and a checked controller have comparable specificity, so if both target `:root` source order decides; avoid mixing them.
- Not part of the plugin: persisting the choice, reading `localStorage`, setting `data-theme` early to avoid flash. Do it in app code.

### 1.3 How colours are produced and consumed

- Every colour (including all `-content`) is **hand-authored** in each theme; there is no automatic contrast derivation. Built-in themes use `oklch()` so lightness ordering is easy to reason about. Any CSS colour syntax is accepted, because daisyUI never decomposes a colour; it only uses it in `var()` and `color-mix()`.
- Tailwind side (`functions/variables.js`, `colors/*.css`): theme colours are registered so `bg-primary`, `text-primary-content`, `border-base-300`, `ring-accent`, `from-secondary`, and opacity forms `bg-primary/50` work. `rounded-box|field|selector` map to the three radius vars. Opacity forms compile to `color-mix(in oklab, var(--color-x) N%, #0000)` under `@supports`.
- Component recipes use `color-mix(in oklab, ...)` in a small set of fixed patterns. Learn these and you know how a re-coloured theme will derive:

| Pattern | Used for |
|---|---|
| `color-mix(in oklab, var(--btn-color,var(--color-base-200)), #000 7%)` | `.btn:hover` bg (hover only inside `@media (hover:hover)`); `, #000 5%` for `:active` and `.btn-active`; `#000 calc(var(--depth)*5%)` for the border |
| `color-mix(in oklab, var(--X) 8%, base-100)` bg and `10%` border | every `-soft` variant (btn-soft, badge-soft, alert-soft) |
| `color-mix(in oklab, var(--color-base-content) 20%, #0000)` | resting border of input/select/textarea/file-input/checkbox/otp/kbd (`--input-color` default) |
| `color-mix(in oklab, base-content 5% / 10% / 20%, transparent)` | hairlines: table row rules, list row rule, stat dividers, divider (10%), menu hover (10%), disabled btn bg (10%) and fg (20%) |
| `color-mix(in oklab, base-content 60%, transparent)` | secondary text: stat-title/desc, table thead, fieldset-label, label; `50%` inactive tab; `40%` menu-title |
| `color-mix(in oklab, currentColor 10%, #0000)` | range track, progress track (20%), stat divider, label dividers |
| `color-mix(in oklab, var(--color-primary) 80%, #000)` | `.link-*:hover` |
| `color-mix(in oklab, var(--color-neutral) 50%, transparent)` | `.hero-overlay` |
| hard-coded `oklch(100% 0 0 / calc(var(--depth) * .06..15))` and `oklch(0% 0 0 / calc(var(--depth)*...))` | highlight/shadow bevels on btn, input, checkbox, toggle, radio, range thumb, alert, tabs-box |
| hard-coded `oklch(0% 0 0/.4)` | modal and drawer backdrop (NOT a theme variable) |

### 1.4 Built-in dark themes (to show conventions)

`color-scheme: dark` themes in v5.8.3. Columns: base-100 / 200 / 300 / content / primary / radius-box, radius-field, `--depth`.

| Theme | base-100 | base-200 | base-300 | base-content | primary | box / field / depth |
|---|---|---|---|---|---|---|
| dark | 25.33% .016 | 23.26% .014 | 21.15% .012 | 97.8% | 58% .233 277 | .5rem / .25rem / 1 |
| night | 20.77% .039 | 19.31% .037 | 17.86% .034 | 84.2% | 75.4% .138 233 | 1rem / .5rem / 0 |
| dim | 30.86% .023 | 28.04% .019 | 26.35% .018 | 82.9% | 86.1% .141 140 | 1rem / .5rem / 0 |
| sunset | 22% .019 | 20% .019 | 18% .019 | 77.4% | 74.7% .158 40 | 1rem / .5rem / 0 |
| abyss | 20% .08 | 15% .08 | 10% .08 | 90% | 92% .265 125 | .5rem / .25rem / 1 |
| business | 24.35% 0 | 22.65% 0 | 20.94% 0 | 84.9% | 41.7% .099 251 | .25rem / .25rem / 0 |
| coffee | 24% .023 | 21% .021 | 16% .019 | 72.4% | 72% .123 63 | 1rem / .5rem / 0 |
| forest | 20.84% .008 | 18.52% .007 | 16.2% .007 | 83.8% | 68.6% .185 149 | 1rem / 2rem / 0 |
| dracula | 28.8% .022 | 26.8% .02 | 24.8% .019 | 97.7% | 75.5% .183 347 | 1rem / .5rem / 0 |
| halloween | 21% .006 | 14% .004 | 0% | 85% | 77.5% .204 61 | 1rem / .5rem / 1 |
| black | 0% | 19% | 22% | 87.6% | 35% | 0 / 0 / 0 |
| luxury | 14.1% .004 | 20.2% .004 | 23.2% .004 | 75.7% | 100% | 1rem / .5rem / 1 |
| synthwave | 15% .09 | 20% .09 | 25% .09 | 78% | 71% .202 349 | 1rem / .5rem / 0 |
| aqua | 37% .146 | 28% .091 | 22% .091 | 90% | 85.7% .144 199 | 1rem / .5rem / 0 |

Conventions to observe:
- base-100 is the **canvas**; 200 and 300 are progressively "further from base-100" steps. In the mainstream dark themes (dark, night, dim, sunset, business, coffee, forest, dracula) lightness **decreases** 100 > 200 > 300 (cards sit lighter than page when you put `bg-base-100` on cards over `base-200` page; the common layout is page = base-200, card = base-100). In some (synthwave, luxury, black, halloween partly) the ordering inverts or goes darkest-first. Components only assume "200 is a subtle step, 300 is a stronger step"; they never assume a direction. Light themes: 100 = white, 200 ~ 97-98%, 300 ~ 94-95% (decreasing).
- Steps are tiny (about 2 lightness points each) and same-hue. Content is 75 to 98% lightness on dark. Light themes keep content near 20%.
- Chroma of `-content` colours is low and hue matches the paired colour; contrast ratio is the author's responsibility.
- Roughly half of dark themes use `--depth: 0` (flat), the rest use `--depth: 1`. All built-ins have `--noise: 0` and `--border: 1px`; none touches `--size-*` (they all keep `0.25rem`). `--radius-*` is the main style lever (0 to 2rem).

---

## 2. Cascade-layer mechanics

### 2.1 Structure as authored and as compiled

Authored in each `components/*.css`:

```css
@layer utilities {
  .btn {
    @layer daisyui.l1.l2.l3 { /* base styles */ }
    @layer daisyui.l1        { /* state rewrites: hover, active, focus-visible */ }
  }
  .btn-primary { @layer daisyui.l1.l2 { --btn-color: ... } }
  .btn-soft    { @layer daisyui.l1.l2.l3 { ... } }
}
```

Tailwind lifts nested `@layer` out of the rule, so the compiled output (verified) is:

```css
@layer theme, base, components, utilities;
@layer utilities {
  @layer daisyui.l1.l2.l3 { .btn { ...base... } }
  @layer daisyui.l1.l2    { .btn-primary { ... } }
  @layer daisyui.l1       { .btn:hover { ... } }
  @layer daisyui          { .btn-link { ... } .btn:disabled { ... } }
  .alert { border-width: var(--border); border-color: ... }   /* DIRECT in `utilities` */
  .rounded-lg { ... } .border-4 { ... }                        /* Tailwind utilities: also DIRECT */
}
@layer utilities.eva { ... }                                   /* our layer, authored later */
```

Layer tree under `utilities`: `daisyui` (children: `l1` > `l2` > `l3` > `l4`) and `eva`. Theme variables live in `@layer base` (the `[data-theme]` blocks), the `--fx-noise` var in `base`, the reset in `base`.

### 2.2 Resulting precedence (highest wins, normal declarations)

Rule of cascade layers: a later sibling layer beats an earlier one; **a layer's own direct declarations beat all of its sublayers**; unlayered CSS beats every layer; `!important` inverts the whole order.

Highest to lowest within `@layer utilities`:

1. **Direct `utilities` declarations**: Tailwind utilities (`.rounded-lg`, `.bg-primary`, `.border-4` ...) AND the few daisyUI declarations listed in 2.3 (same layer, so equal specificity falls back to source order; daisyUI blocks come before Tailwind utilities, so Tailwind utilities win ties).
2. `utilities.eva` (declared after daisyUI) and everything we put in it. Our rules beat **all** of `utilities.daisyui.*` regardless of selector specificity.
3. `utilities.daisyui` (direct): `.btn-link`, `.btn:disabled/.btn-disabled` rules.
4. `daisyui.l1`: states and "style" variants: `.btn:hover/:active/:focus-visible`, `-soft/-outline/-dash` on alert, `swap-active`, `swap-rotate`, `filter` reset hiding, `list-col-wrap`, `drawer` state.
5. `daisyui.l1.l2`: colour variants (`btn-primary`, `badge-error`, `alert-info`), sizes (`-xs..-xl`), orientation/placement modifiers, `btn-active`, `*-disabled`.
6. `daisyui.l1.l2.l3`: base styles of every component; `.btn-outline/.btn-ghost/.btn-soft/.btn-dash` (these are in l3, same as `.btn` base, so they resolve by specificity/order against `.btn`; they follow `.btn` in source so they win).
7. `daisyui.l1.l2.l3.l4`: lowest: `.card figure` flex, `.card-body p`, `.avatar` align-self, `.join-item > *` var resets.

Consequences:
- Because `utilities.eva` is after `utilities.daisyui`, **any rule we write in `utilities.eva` beats every daisyUI declaration of the same property, including the state layers** (`l1`). Specificity inside our layer only matters against our own rules.
- That cuts both ways for variable hooks: if Eva sets `--btn-bg` on `.btn` (as it does), daisyUI's `.btn:hover { --btn-bg: darker }` in `l1` is **dead** because our layer wins. State-dependent values must be re-declared in our layer (`.btn:hover { --btn-bg: ... }`). The same applies to `--input-color` (focus rewrites it to base-content, validator rewrites it to success/error), `--alert-color`, `--tab-*`, `--menu-active-*`.
- Tailwind utilities written in markup (`rounded-none`, `border-2`, `bg-base-300`, `text-sm`) beat both daisyUI and Eva. Utility-class escape hatches always work, except where they tie with the 2.3 directs in the same layer and come earlier in source (rare).
- Unlayered CSS (or CSS from a non-Tailwind stylesheet) beats everything, including Tailwind utilities. Use it only for third-party/glue.
- Layer order across files: sublayer order is by first appearance. `@plugin "daisyui"` must be processed before our block (it is, since `@import "tailwindcss"` and `@plugin` precede `@import "eva-daisyui"`). For belt-and-braces you can declare `@layer utilities.daisyui, utilities.eva;` before both; this is not needed in the current setup (verified output order: daisyui blocks, then `utilities.eva`) and was not separately tested.
- `!important` inverts layer order: an `!important` declaration in `utilities.eva` beats a normal direct `utilities` declaration (that is the escape hatch for 2.3). daisyUI itself uses `!important` only in `calendar.css` (`pointer-events:none!important` on one pseudo child), so there is no important-vs-important conflict elsewhere.

### 2.3 Declarations set OUTSIDE the nested layers (cannot be beaten from a sublayer without `!important`)

Complete list from a PostCSS scan of every `components/*.css` (base rule set, not the responsive `sm:`/`md:` copies, which repeat the same structure) and `utilities/*.css`:

| File / selector | Property | Value | How to override |
|---|---|---|---|
| `alert.css` `.alert` | `border-width` | `var(--border)` | set `--border` locally on `.alert` (it is read via var()) or `border-width: Xpx !important` in `utilities.eva`, or a Tailwind `border-N` class |
| `alert.css` `.alert` | `border-color` | `var(--alert-border-color, var(--color-base-200))` | set `--alert-border-color` (not `border-color`) in `utilities.eva`. `.alert-info/-success/-warning/-error` set it in `l2`, `.alert-soft` in `l1`, so write `.alert { --alert-border-color: ... }` only if you want to beat all, or scope with `:not(.alert-info,...)` as Eva does |
| `kbd.css` `.kbd` | `box-shadow` | `none` | `!important`, or Tailwind `shadow-*` (also direct) |
| `collapse.css` `.collapse:not(td,tr,colgroup)` | `visibility` | `revert-layer` | not meant to be overridden (it is part of the open/close animation) |
| `countdown.css` `.countdown.countdown` | `line-height` | `1em` | `!important` or Tailwind `leading-*` |
| `textrotate.css` `.text-rotate` | `height` | `1lh` | `!important` or Tailwind `h-*` |
| `input.css` `:is(.input[type=url\|tel\|email\|number]):dir(rtl)` | 4 `border-*-radius` | `var(--join-se/ss/ee/es, var(--radius-field))` | only affects RTL; change `--radius-field` / join vars |
| `validator.css` `:is(.validator:user-invalid ...) ~ .validator-hint` | `display` | `revert-layer` | n/a |
| `button.css` `.prose :where(a.btn:not(.btn-link))...` | `text-decoration-line` | `none` | only inside `.prose` |
| `otp.css` `.otp-joined` (+ child `> span`, `:after`, `:has(input:valid:focus) > span`) | `--otp-gap`, `clip-path`, child radii (`border-start-end-radius`, ... `border-radius: 0`), `border-inline-end-style/width`, `outline-offset`, `--otp-w` | fixed zeros | restyle the non-joined variant, or `!important` |
| `utilities/join.css` `.join` | `display:inline-flex`, `align-items:stretch`, `--join-*` init vars | | override with Tailwind utility or `!important` |
| `utilities/join.css` `.join-item` | `border-style: solid`, **`border-width: var(--border,1px)`**, four `border-*-radius` = `var(--join-ss/se/ee/es)`, `margin-block-start`/`margin-inline-start` = `var(--join-mt/ml,0)`, disabled `border-*-width` | | **Important**: any `.btn`/`.input`/`.select` that is also `.join-item` takes its border width from `--border`, not from your `.btn { border-width }`. Radii are driven by `--join-r`, `--join-r-ss/se/es/ee` (set on `.join`; default `initial` so falls back to `--radius-field`). Border colour is untouched |
| `utilities/glass.css` `.glass` | `backdrop-filter`, `background-*`, `box-shadow`, `text-shadow`, `border:none` | | tunable via `--glass-blur`, `--glass-opacity`, `--glass-reflect-degree`, `--glass-reflect-opacity`, `--glass-border-opacity`, `--glass-text-shadow-opacity` |
| `utilities/radius.css` | `.rounded-box|field|selector(+side variants)` | | plain utilities |
| `utilities/typography.css` | `:root .prose` `--tw-prose-*` variable sets | | override the `--tw-prose-*` vars |

Everything else in components (every colour, size, radius, padding, border, shadow, background, transition) is inside a nested layer and is overridable from `utilities.eva`. Notably **`.btn { border-width }`, `.badge`, `.input`, `.card` border, `.table`, `.tab` are all in sublayers** and fine.

Also note two "direct" things that are not declarations but selectors: `@keyframes` blocks (global, not layered) and `.collapse:not(td,tr,colgroup)` wrapper selector specificity (0,1,1); neither blocks overrides.

### 2.4 Recommended override strategy

1. Keep our CSS in `@layer utilities.eva { ... }` imported after `@plugin "daisyui"` (current setup). Verified output order: `utilities.daisyui.*` then `utilities.eva`, then Tailwind utilities (direct) beat both.
2. Prefer overriding the **variable hooks** of section 3 (`--btn-bg`, `--alert-color`, `--input-color` ...). They are read by the component's own rules, so the change flows into hover/active/disabled derivations. Re-declare per-state in our layer, because our layer defeats daisyUI's own state rewrites (2.2).
3. When overriding a property directly, you do not need higher specificity than daisyUI; our layer already wins. Use low-specificity selectors (`.btn`, `:where(...)`) so later Eva rules and utility classes can still refine.
4. For the 2.3 properties use the var hook (`--alert-border-color`, local `--border`, `--join-r*`), else `!important` in `utilities.eva` (inverted order makes it beat the direct declaration).
5. Pseudo-element parts (`:before/:after`, `::-webkit-slider-thumb`, `::file-selector-button`, `::picker(select)`) can be restyled the same way from our layer.
6. Do not rely on `[data-theme^="eva-"] .btn` specificity; layers make it irrelevant. Nesting under the theme selector is still good for scoping so other themes stay stock.
7. Scoped themes: our overrides keyed to `[data-theme^="eva-"]` apply to the subtree, matching how variables re-scope.

---

## 3. Per-component reference

Legend: **vars** are the internal custom properties you can safely override (they are read by the component's own CSS); "theme reads" lists the global theme variables a component consumes; "gotchas" are behaviours that matter when restyling. All sizes use xs, sm, md, lg, xl. Layer names refer to section 2.2 (l3 base, l2 variants/sizes, l1 states). Anything in "Not set" means the component ships no such style and you (or utilities like `bg-base-100`) must supply it.

### 3.1 Actions

**btn** (`button.css`)
- Classes: `btn`; colours `btn-primary|secondary|accent|neutral|info|success|warning|error`; style `btn-outline|dash|soft|ghost|link`; state `btn-active` (also `[aria-pressed=true]`, `[aria-checked=true]`, `[aria-current]`), `btn-disabled` (also `:disabled`, `[disabled]`, `[aria-disabled=true]`); size `btn-xs..xl`; shape `btn-wide` (max 16rem), `btn-block`, `btn-square`, `btn-circle`.
- Vars: `--btn-color` (role colour; unset = falls back to base-200 for bg and base-content for outline/ghost/soft text), `--btn-fg` (text; role classes set it to `-content`), `--btn-bg` (default `var(--btn-color,base-200)`), `--btn-border` (default btn-color mixed with `#000 depth*5%`), `--btn-border-style` (`solid`; `dashed` for dash), `--btn-shadow` (drop shadow, depth-scaled), `--btn-inset` (top highlight, depth-scaled), `--btn-soft-bg` (mix base for soft; `neutral` sets `neutral-content 80%`), `--btn-rest-fg` (resting text for outline/ghost/soft; neutral sets `initial`), `--btn-p` (inline padding), `--size` (height), `--fontsize`, plus `--join-ss/se/ee/es` radii.
- Theme reads: `--radius-field`, `--size-field`, `--border`, `--depth`, `--noise`, `-content` colours.
- Real element properties: `background-color: var(--btn-bg)`, `color: var(--btn-fg)`, `border-color: var(--btn-border)`, `box-shadow: var(--btn-inset) inset, var(--btn-shadow)`, `text-shadow: 0 .5px oklch(100% 0 0 / depth*.15)`, `font-weight:600`, `outline-color: var(--btn-color, base-content)`.
- Gotchas:
  - Hover (l1, `@media (hover:hover)` only) **rewrites** `--btn-bg` (= btn-color mixed `#000 7%`), `--btn-border`, `--btn-inset`, `--btn-shadow`. For `btn-outline`/`btn-dash` this makes hover **fill** with btn-color and use `--btn-fg` for text. `:active` (not `.btn-active`) and `.btn-active` darken 5% and zero shadow/inset; active also does `translate: 0 .5px`. Focus-visible sets `outline 2px` and `isolation:isolate`.
  - `-outline/-dash/-ghost/-soft` are base-layer (l3) and set `--btn-bg`, text colour, `--btn-border`; `-link` and `:disabled` are in the top `daisyui` sublayer (still below `utilities.eva`).
  - `btn` on `<input type=checkbox|radio aria-label="..">` draws its label with `:after { content: attr(aria-label) }`; `:checked` sets `--btn-color: primary`, `--btn-fg: primary-content` (except inside `.filter`).
  - Disabled: `pointer-events:none`, text 20% base-content, bg 10% base-content (not for link/ghost). Eva's `opacity` on disabled stacks with that.
  - No text-transform, letter-spacing or font-family set: fully inheritable.

**fab** (`fab.css`): `fab`, `fab-close`, `fab-main-action`, `fab-flower`. Vars: `--position`, `--degree`, `--flip-degree`, `--tw-scale-*`. Fixed bottom-end speed dial; children are expected to be `.btn` so restyle via btn vars. Opens on `:focus-within`.

**link** (`link.css`): `link`, `link-hover` (underline only on hover), `link-primary|secondary|accent|neutral|success|info|warning|error`. No vars; colour is `color` directly; hover is `color-mix(role 80%, #000)` inside `@media (hover:hover)` (l2). Focus-visible outline 2px currentColor.

**dropdown** (`dropdown.css`): `dropdown`, `dropdown-content`, placement `dropdown-start|center|end|top|bottom|left|right`, `dropdown-hover`, `dropdown-open`, `dropdown-close`; works on `<details>`, `popover`, or focus. Vars: `--anchor-h`, `--anchor-v` (`position-area`). Content has **no bg/shadow/radius** (add `bg-base-100 rounded-box shadow`); open/close animation uses `opacity`, `scale`, `display`, `overlay`, `animation: dropdown`.

**swap** (`swap.css`): `swap`, `swap-on`, `swap-off`, `swap-indeterminate`, `swap-active`, `swap-rotate`, `swap-flip`. No vars; state by `input:checked ~ .swap-on` or `.swap-active`; opacity/rotate/transform transitions.

### 3.2 Data display

**badge** (`badge.css`): `badge`; colours `badge-primary..error`, `badge-neutral`, `badge-ghost` (base-200 bg/border, base-content text); style `badge-outline|dash|soft`; `badge-xs..xl` (heights 4/5/6/7/8 x `--size-selector`).
- Vars: `--badge-color`, `--badge-bg` (default `var(--badge-color, base-100)`), `--badge-fg` (default base-content; role classes set `-content`), `--size` (height). Border is `var(--border) solid var(--badge-color, base-200)`. Padding-inline = `size/2 - border`.
- Theme reads: `--radius-selector`, `--size-selector`, `--border`, `--noise`.
- Gotcha: `.badge-outline/-dash` use `border-color: currentColor` and `color: var(--badge-color)`; with no role class the colour var is unset so text is `color:` unset/inherit.

**card** (`card.css`): `card`; `card-body`, `card-title`, `card-actions`; `card-border`, `card-dash`, `image-full`, `card-side`; `card-xs..xl`.
- Vars: `--card-p` (body padding; xs .5, sm 1, md 1.5, lg 2, xl 2.5rem), `--card-fs` (body font size), `--cardtitle-fs`. Size classes set them on the **descendants** (`.card-sm .card-body { --card-p }` etc.), so override on `.card-body`/`.card-title` in our layer, not on `.card`.
- Theme reads: `--radius-box`, `--border` and base-200 (only for `card-border/dash` border). Hard-coded `neutral-content` for `image-full` body text and `filter: brightness(28%)` on its image.
- Not set: **background, shadow, text colour** (add `bg-base-100 shadow-sm` in markup, or style `.card` in our layer).
- Gotchas: `<input type=checkbox|radio>` as first child makes the card selectable; `:checked`/`aria-checked` draws `outline: 2px solid currentColor` with 2px offset (4px when focused). `figure:first-child/last-child` inherit the card radius (l4).

**table** (`table.css`): `table`, `table-zebra`, `table-pin-rows`, `table-pin-cols`, `tr.row-hover`, `table-xs..xl`. No vars. Rules: header text 60% base-content, hairlines 5% base-content (`border-bottom` on rows, `border-top` on tfoot), zebra even rows base-200, row-hover base-200 (base-300 in zebra), pinned rows/cols use base-100. Theme reads: `--radius-box`, `--border`. Not set: table background. `border-collapse: separate; border-spacing: 0`. Cell padding set via `:where(th,td)` (zero specificity), so easy to change.

**stat** (`stat.css`): `stats`, `stat`, `stat-figure`, `stat-title`, `stat-value`, `stat-desc`, `stat-actions`, `stats-horizontal|vertical`. No vars. Dividers are `var(--border) dashed color-mix(currentColor 10%)`. `stat-title`/`stat-desc` 60% base-content. Not set: bg.

**list** (`list.css`): `list`, `list-row`, `list-col-grow`, `list-col-wrap`. Var: `--list-grid-cols` (auto-set by `:has(.list-col-grow:nth-child(n))`). Row divider drawn by `.list-row:after` (5% base-content, inset by `--radius-box`).

**kbd** (`kbd.css`): `kbd`, `kbd-xs..xl`. Var `--size`. bg base-200, border 20% base-content with a thicker (`--border + 1px`) bottom. `box-shadow:none` is DIRECT (see 2.3).

**avatar** (`avatar.css`): `avatar`, `avatar-group`, `avatar-placeholder`, `avatar-online`, `avatar-offline`. No vars. Presence dot is `:before` (success / base-300) with `outline: 2px solid base-100`; group overlaps use `border: 4px solid base-100`. Shape comes from your utility classes (`mask`, `rounded-*`) on the inner `div`.

**chat** (`chat.css`): `chat`, `chat-start|end`, `chat-image`, `chat-header`, `chat-footer`, `chat-bubble`, `chat-bubble-primary..error|neutral`. Var `--mask-chat` (SVG tail shape). Bubble bg base-300 by default, role classes set `background-color` + `color` directly (no var hooks); tail is `:before` with `background-color: inherit` and a mask. Radius `--radius-field`.

**status** (`status.css`): `status`, `status-primary..error|neutral`, `status-xs..xl` (sizes .5,1,2,3,4 x `--size-selector`). Var `--size`. Dot colour = `background-color`; glow = `box-shadow: 0 2px 3px -1px currentColor*depth` with `color` = role colour. Reads `--color-black`.

**rating** (`rating.css`): `rating`, `rating-half`, `rating-hidden`, `rating-xs..xl`. Var `--size` (a raw `calc` fragment, not a length: `var(--size-selector,.25rem) * 6`). Each child draws a shape via a **mask you supply** (`mask mask-star-2`); colour is `background-color: base-content` at `opacity .2`, checked and previous siblings opacity 1. To colour stars set `bg-*` on children.

**countdown** (`countdown.css`): `countdown`; vars set per child by you: `--value`, `--digits`; derived `--value-v/-hundreds/-tens/-ones/--show-*`. Digits are drawn by pseudo-elements with a `content` list `"00\a 01\a ..."`; so font/size need `tabular-nums` handled. `line-height:1em` direct.

**diff** (`diff.css`): `diff`, `diff-item-1`, `diff-item-2`, `diff-resizer`. Uses container queries; resizer position via width; focus-visible outline base-content. Reads base-100/base-content.

**timeline** (`timeline.css`): `timeline`, `timeline-start|middle|end`, `timeline-box`, `timeline-horizontal|vertical`, `timeline-compact`, `timeline-snap-icon`. Vars: `--timeline-row-start/-end`, `--timeline-col-start/-end`. Connector is `<hr>` coloured base-300 4px thick (override on `hr`), rounded by `--radius-selector`; `timeline-box` base-100 bg, base-300 border, `--radius-box`, `0 1px 2px` shadow (hard-coded).

**skeleton** (`skeleton.css`): `skeleton`, `skeleton-text`. No vars; shimmer is `linear-gradient(105deg, #0000 0 40%, base-100 50%, #0000 60%)` over `base-300` animated by `background-position` (`@keyframes skeleton`). Text version uses `background-clip:text` with base-content.

**loading** (`loading.css`): `loading`, `loading-spinner|dots|ring|ball|bars|infinity`, `loading-xs..xl`. Drawn with `mask-image` SVG (animated SVG when motion allowed), `background-color: currentColor`; size is `width` only (`--size-selector * 6` default). Colour it with `text-*`.

**progress** (`progress.css`): `progress`, `progress-primary..error|neutral`. No vars; **colour is the `color` property**: track = `currentColor 20%`, value bar = `currentColor`. Default `color: base-content`. Indeterminate = repeating-linear-gradient animation. Styled through `::-webkit-progress-bar/-value` and `::-moz-progress-bar`, radius `--radius-box`, height .5rem.

**radial-progress** (`radialprogress.css`): `radial-progress`. Vars (set inline): `--value` (0-100), `--size` (default 5rem), `--thickness` (size/10), derived `--radialprogress` (`@property <percentage>`, animated). Ring = `:before` conic-gradient + mask; round cap/knob = `:after`. Both use `currentColor`; track is transparent (not drawn by default).

### 3.3 Inputs

Shared concept: `--input-color` is the border colour AND (on focus) the outline colour, set by `-primary|secondary|accent|neutral|info|success|warning|error` classes (in l2, also for `:focus`/`:focus-within`), and by `.validator`. Resting value is `color-mix(in oklab, base-content 20%, #0000)`. Focus rewrites it to `base-content` (l3), so **if you set `--input-color` in our layer on `.input`, you also kill the focus state and the validator colours**. Scope it: `.input:not(:focus, :focus-within, .validator)` or restate per state.

**input / select / textarea / file-input**
- Classes: `input`, `select`, `textarea`, `file-input`; colour `*-ghost|neutral|primary|secondary|accent|info|success|warning|error`; sizes `*-xs..xl`; `floating-label` wrapper; `label` child (`.input > .label`) gets inline dividers; `validator`, `validator-hint`.
- Vars: `--input-color`, `--size` (height = `--size-field * --in-size-mul` for input, `--sl-size-mul` for select, fixed `*10` for file-input; mult 6/8/10/12/14), `--font-size-min` (xs .6875rem, sm .75, md .875, lg 1.125, xl 1.375), `--font-size`, `--top-mul` (floating label top), `--spin-my`, `--option-px` (select), `--join-*`.
- Layer: all in l3 (`.input`), disabled state in l2 (`:disabled`, `fieldset:disabled &`, `:has(>input[disabled])`: border/bg base-200, text 40%, placeholder 20%); `-ghost` in l2 (transparent bg and border; on focus base-100 bg).
- Theme reads: `--radius-field`, `--size-field`, `--border`, `--depth` (inset hairline `0 1px color-mix(input-color depth*10%) inset` + `0 -1px oklch(100% 0 0 / depth*.1) inset`), base-100 bg, base-content.
- Gotchas:
  - `.input` can be the `<input>` itself or a wrapper `<label class="input">` with an inner `<input>`; nested `input` is made borderless and 100% size, and wrapper `:focus-within` draws the ring. `outline: 2px solid var(--input-color)` offset 2px on focus (a ring OUTSIDE the box).
  - `appearance:none`; `width: clamp(3rem, 20rem, 100%)`.
  - `select` draws its chevron with two `linear-gradient` backgrounds (`background-image` + `background-position` pixel offsets); replace `background-image` to change it. Customisable-select (`appearance: base-select`) styles `::picker(select)` (border base-200, radius-box, shadow) and `option` hover (base-content 10%); `select:open` flips the chevron.
  - `file-input::file-selector-button` has its own **`--btn-bg/--btn-fg/--btn-border/--btn-shadow/--btn-color`**; overriding these on `.file-input` does not reach the pseudo (custom properties set on the element are inherited by the pseudo, but the pseudo re-declares them in l3). Style `::file-selector-button` directly.
  - Floating label: the label is a `<span>` positioned by `top: calc(--size-field * --top-mul)`; background base-100.
  - Date/time/number indicators styled via `::-webkit-*`.
  - `validator` sets `--input-color` to success/error (l2) on `:user-valid`/`:user-invalid`/`[aria-invalid]`; `validator-hint` is `visibility:hidden` until invalid.

**otp** (`otp.css`): `otp`, `otp-joined`, `otp-neutral|primary|...|error`, `otp-xs..xl`. Vars: `--otp-ch`, `--otp-gap`, `--otp-w`, `--otp-size`, `--stride`, `--input-color`. The text input uses `letter-spacing` and `field-sizing: content`; digit boxes drawn by `:after`/background; Safari branch via `@supports (font:-apple-system-body)`. Joined variant has direct declarations (2.3). Uses `font-family: var(--font-mono)` (override that var to change font).

**checkbox** (`checkbox.css`): `checkbox`, `checkbox-primary..error|neutral`, `checkbox-xs..xl`. Vars: `--input-color` (border + checked fill), `--size`. Text colour is the **tick colour**: role classes set `color: *-content`; default `color: base-content`. The tick is `:before` (a `currentColor` rotated box with a `clip-path: polygon(...)` that animates from a dash to a check). `:checked`/`[aria-checked=true]` sets `background-color: var(--input-color,#0000)`; `:indeterminate`/`[aria-checked=mixed]` draws a dash. Radius `--radius-selector`; padding .25rem; `--fx-noise` background. Forced-colors/print fall back to `✔︎`/`−` text.

**radio** (`radio.css`): `radio`, `radio-primary..error|neutral`, `radio-xs..xl`. Vars: `--input-color` (border + dot via `color: var(--input-color,currentColor)`), `--size`. Dot = `:before` with `background-color: currentColor`, border shrinks via `padding .25rem`; checked bg base-100 and a `@keyframes radio` pulse (padding 5px to 3px).

**toggle** (`toggle.css`): `toggle`, `toggle-primary..error|neutral`, `toggle-xs..xl`. Vars: `--input-color` (default `base-content 50%`; checked variants set it per role, **only on `:checked,[aria-checked=true]`**), `--toggle-p` (inner padding = size/8), `--size`, `--radius-selector-max`. The element colour (`color: var(--input-color)`) = border and thumb (`:before`); track bg is transparent unchecked and base-100 checked. Thumb travels by `grid-template-columns: 0fr 1fr 1fr` to `1fr 1fr 0fr`; children (icons) are `:nth-child(2/3)`. Radius is computed from `--radius-selector + toggle-p + border`.

**range** (`range.css`): `range`, `range-primary..error|neutral`, `range-xs..xl`, `range-vertical`. Vars: `--range-thumb` (thumb fill, default base-100; role classes set `-content`), `--range-thumb-size`, `--range-progress` (default `currentColor`), `--range-fill` (1 shows the fill, 0 hides), `--range-p` (thumb border width, .25rem), `--range-bg` (track, `currentColor 10%`), `--range-fill-x/-y/-spread`, `--range-radius`. Colour = element `color` (role classes set `color`). **The filled part of the track is a gigantic `box-shadow` (spread `100cqw`) on `::-webkit-slider-thumb`, clipped by `overflow:hidden` + `container-type: inline-size` on the input**; Firefox uses `::-moz-range-progress`. Do not override `box-shadow` on the thumb unless you re-add `var(--range-fill-x) var(--range-fill-y) 0 var(--range-fill-spread)`. Eva's `.range::-webkit-slider-thumb { box-shadow: none }` therefore removes the fill in WebKit/Blink.

**fieldset** (`fieldset.css`): `fieldset`, `fieldset-legend`, `fieldset-label`. No vars. Not set: border/background/padding box (v5 fieldset is just a grid; add `bg-base-200 border border-base-300 rounded-box p-4`). legend base-content bold; label 60% base-content.

**label** (`label.css`): `label`, `floating-label`. Text 60% currentColor; as `.input > .label` becomes a divided segment (`border-inline-end/start: --border solid currentColor 10%`).

**filter** (`filter.css`): `filter`, `filter-reset` (button/`input[type=reset]`). Behavioural only (hides siblings via `:has(:checked)`); items are usually `.btn`. Reset gets `×` via `content`.

**validator**: see input above.

### 3.4 Navigation and structure

**tabs** (`tab.css`): `tabs`, `tab`, `tab-active`, `tab-disabled`, `tab-content`; styles `tabs-box|border|lift`; placement `tabs-top|bottom`; sizes `tabs-xs..xl`. Works with `<a role=tab>`, `<button>`, `<input type=radio class=tab aria-label>` (+ following `.tab-content`), and `<label class=tab>`. State selectors: `.tab-active`, `[aria-selected=true]`, `[aria-current]` (non-false), `:checked`, `label:has(:checked)`. **Only direct children of `.tabs` are styled** (`&:is(.tabs>.tab)`).
- Vars (tab): `--tab-height`/`--tabs-height`, `--tab-p` (inline padding), `--tab-bg` (active tab fill, default base-100), `--tab-border-color` (default base-300), `--tab-radius-ss/se/es/ee`, `--tab-radius-min/-limit/-grad`, `--tab-border`, `--tab-paddings`, `--tab-border-colors`, `--tab-corner-width/height/position`, `--tab-inset`, `--tab-order`, `--tabs-direction`, `--tabcontent-radius-ss..ee`, `--tabcontent-order`, `--tabcontent-margin`, `--tabs-box-radius`.
- Gotchas: inactive text = `base-content 50%` (a `:not(...)` rule); active text keeps inherited colour (no active colour is set, hover = base-content). `tabs-border` draws a 3px bar with `.tab:before` (`--tab-border-color` becomes `currentColor` when active). `tabs-lift` draws the curved corners with two `radial-gradient` backgrounds on `.tab:before` (`--radius-start/-end` built from `--tab-radius-grad`, `--tab-bg`, `--tab-border-color`); to flatten, set `--tab-radius-limit: 0` or `--tab-radius-ss..ee: 0`. `tabs-box`: base-200 container, active tab gets `background-color: var(--tab-bg, base-100)` + multi-layer shadow. `.tab-content` is `display:none` until its preceding tab is active; radii from `--radius-box`.

**menu** (`menu.css`): `menu`, `menu-title`, `menu-dropdown`, `menu-dropdown-toggle`, `menu-dropdown-show`, `menu-active`, `menu-focus`, `menu-disabled` (also `.disabled`, `[disabled]`), `menu-horizontal|vertical|paged`, `menu-xs..xl`. Vars: `--menu-active-fg` (default neutral-content), `--menu-active-bg` (default neutral), plus `--menu-paged-*` transition geometry. Active item `[aria-current]`, `.menu-active`, `:active`: bg `--menu-active-bg`, fg `--menu-active-fg`, noise, shadow `0 2px depth*3px -2px var(--menu-active-bg)`. Hover/focus: bg `base-content 10%`. Submenu rail = `li ul:before` 1px `base-content` at 10% opacity. `<details>` summary arrow = `::after` rotated box with `box-shadow: inset 2px 2px`. Item rules are inside `:where()` so specificity is low (easy to override). Not set: menu background/rounding (add `bg-base-200 rounded-box`).

**megamenu** (`megamenu.css`): `megamenu`, `megamenu-active`, `megamenu-wide|full|vertical`, `megamenu-xs..xl`. Vars: `--mm-anchor`, `--mm-p`, `--mm-mt`, `--mm-backdrop`, `--mm-display`, `--size`, `--fontsize`. Uses popover + CSS anchor positioning.

**collapse / accordion** (`collapse.css`): `collapse`, `collapse-title`, `collapse-content`, `collapse-arrow`, `collapse-plus`, `collapse-open`, `collapse-close`. Works with `<details>`, `<input type=checkbox|radio>` first child (accordion = shared radio `name`), or `tabindex` focus. State selectors: `[open]`, `:has(>input:checked)`, `[tabindex]:focus-within`. Vars: `--overflow-delay`. Animation by `grid-template-rows: max-content 0fr` to `1fr`; content hidden with `content-visibility`. Arrow = `.collapse-title:after` 0.5rem box with `box-shadow: 2px 2px` (currentColor) rotated 45 to 225 degrees; plus = text `"+"` to `"−"` (via `content`). Not set: bg/border (add `bg-base-100 border border-base-300`). Radius `--radius-box`.

**navbar** (`navbar.css`): `navbar`, `navbar-start|center|end`. No vars, no colours (min-height 4rem, padding .5rem). Add `bg-base-100` yourself.

**drawer** (`drawer.css`): `drawer`, `drawer-toggle`, `drawer-content`, `drawer-side`, `drawer-overlay`, `drawer-button`, `drawer-end`, `drawer-open`; Tailwind variants `is-drawer-open:` / `is-drawer-close:`. Vars: `--page-scroll-lock`, `--page-has-backdrop`. Overlay colour is hard-coded `oklch(0% 0 0/.4)`; side content has no bg.

**modal** (`modal.css`): `modal`, `modal-box`, `modal-action`, `modal-backdrop`, `modal-toggle`, `modal-open`, placement `modal-top|middle|bottom|start|end`. Works on `<dialog>` (`[open]`), `:popover-open`, `:target`, or `.modal-toggle:checked + .modal`. Vars: `--modal-tl/-tr/-bl/-br` (box corner radii, default `--radius-box`), `--page-scroll-lock`. `modal-box`: bg base-100, `box-shadow: 0 25px 50px -12px oklch(0% 0 0/.25)`, `scale .95` and opacity 0 until open (transition on `translate/scale/opacity`). Backdrop colour `oklch(0% 0 0/.4)` is set in **two** places: `.modal` background (open state) and `.modal[popover]::backdrop`. Override both to retint the scrim.

**dock** (`dock.css`): `dock`, `dock-label`, `dock-active`, `dock-xs..xl`. bg base-100, 0.5px top border `base-content 5%`; active indicator is each child's `:after` pill (`.dock-active` or `[aria-current]`): `background-color: currentColor`, width 1.5rem to 2.5rem. Radius `--radius-box`.

**breadcrumbs** (`breadcrumbs.css`): `breadcrumbs` (ul/ol/menu children). Separator = `li + :before` a 6px rotated bordered box at `opacity .4`.

**pagination**: no component. v5 uses `join` + `btn join-item` (with `btn-active` for current). See join below.

**join** (`utilities/join.css`): `join`, `join-item`, `join-horizontal|vertical`; vars on the container: `--join-r`, `--join-r-ss/se/es/ee` (set to override the corner radius of the group ends), internal `--join-ss/se/es/ee`, `--join-ml/mt`, `--join-v/h`. Items collapse their neighbours' borders by negative margin of `--border` (so `--border` must stay a length). See 2.3: join-item's `border-width` is direct.

**steps** (`steps.css`): `steps`, `step`, `step-icon`, `step-primary|secondary|accent|neutral|info|success|warning|error`, `steps-horizontal|vertical`. Vars on `.step`: `--step-bg` (default base-300), `--step-fg` (default base-content). Role class sets both for the step **and the connector to the previous step** (`.step-x + .step-x:before`). Circle is `:after` (or `.step-icon`) 2rem round with `counter(step)` or `attr(data-content)`; connector is `:before` .5rem tall bar with `margin-inline-start:-100%`. Circle radius is hard-coded round.

**footer** (`footer.css`): `footer`, `footer-title`, `footer-center`, `footer-horizontal|vertical`. No vars/colours. `footer-title` uppercase, bold, 60% opacity.

**hero** (`hero.css`): `hero`, `hero-content`, `hero-overlay` (`neutral 50%` mix). No vars.

**indicator** (`indicator.css`): `indicator`, `indicator-item`, `indicator-start|center|end|top|middle|bottom`. Vars: `--indicator-s/e/t/b/x/y`.

**toast** (`toast.css`): `toast`, `toast-start|center|end|top|middle|bottom`. Vars: `--toast-x`, `--toast-y`. Positioning/animation only (`@keyframes toast`); the visual is the child `.alert`.

**alert** (`alert.css`): `alert`; `alert-info|success|warning|error`; `alert-soft|outline|dash`; `alert-vertical|horizontal`.
- Vars: `--alert-color` (bg fill, default base-200), `--alert-border-color` (default base-200; role classes set to the role colour). Role classes also set `color: *-content` (l2).
- Real properties: `background-color: var(--alert-color, base-200)`, `color: base-content`, `border-width: var(--border)` (DIRECT), `border-color: var(--alert-border-color,...)` (DIRECT), radius `--radius-box`, depth box-shadow (3 layers), noise image, grid layout (`grid-auto-flow: column`; if it has a trailing button it becomes `1fr auto`).
- Derived variants: `alert-soft`: `color: var(--alert-color, base-content)`, `background: color-mix(alert-color 8%, base-100)`, `--alert-border-color: color-mix(alert-color 10%, base-100)`, no shadow. `alert-outline`: transparent bg, `color: var(--alert-color)`. `alert-dash`: same plus `border-style: dashed`. Both soft/outline/dash are in `l1`, so they beat role classes (l2).
- Gotcha: `-soft/-outline/-dash` read `--alert-color`, which only role classes set; a bare `.alert-soft` falls back to base-content.

**tooltip** (`tooltip.css`): `tooltip`, `tooltip-content`, `tooltip-open`, placement `tooltip-top|bottom|left|right`, alignment `tooltip-start|center|end`, colours `tooltip-primary..error` (accent, info, success, warning, secondary included; no neutral class because it is the default). Text from `data-tip` (`:before`) or a `.tooltip-content` child. Vars: `--tt-bg` (default neutral; role classes also set text colour to `-content`), `--tt-off`, `--tt-radius`, `--tt-overlap`, `--tt-tail`, `--tt-tail-off`, `--tt-pos`, `--tt-trans`, `--tt-inset`, `--tt-tail-inset`. The arrow is `:after` with `mask-image: var(--mask-tooltip)` (SVG data-URI) and background `--tt-bg`. Radius `--radius-field`. Shown on `:hover`, `.tooltip-open`, `:has(:focus-visible)` when `data-tip` is non-empty.

### 3.5 Effects, misc

- **divider** (`divider.css`): `divider`, `divider-horizontal|vertical`, `divider-neutral|primary|secondary|accent|success|warning|info|error`, `divider-start|end`. Vars: `--divider-color` (default `base-content 10%`), `--divider-m` (margin). NB the colour classes set `background-color` on the lines (`:before/:after`) directly, not the var. The lines are 0.125rem pseudo-elements.
- **mask** (`mask.css`): `mask`, `mask-half-1|2`, shape classes `mask-squircle|decagon|diamond|heart|hexagon|hexagon-2|circle|pentagon|star|star-2|triangle|triangle-2|3|4`. SVG data-URI `mask-image`; no vars.
- **stack** (`stack.css`): `stack`, `stack-top|bottom|start|end`. Pure layout (opacity .7/.9 on lower layers, 3px/4px grid offsets).
- **carousel** (`carousel.css`): `carousel`, `carousel-item`, `carousel-start|center|end`, `carousel-horizontal|vertical`. Scroll snap; scrollbar hidden.
- **mockup** (`mockup.css`): `mockup-code` (bg neutral, text neutral-content, three-dot header drawn by `:before` box-shadow), `mockup-window`, `mockup-browser`, `mockup-browser-toolbar`, `mockup-phone`, `mockup-phone-camera`, `mockup-phone-display`. Mostly `neutral`/`base-200` and `--radius-box`.
- **calendar** (`calendar.css`): style hooks for third-party widgets: `cally` (web component, via `::part()`), `react-day-picker` (`rdp-*`), `pikaday` (`pika-*`), `vanilla-calendar` (`vc-*`). Reads base-100/200/300, base-content, primary(-content), error, `--radius-box|field`. Restyle through the 3rd-party class names (it contains the only `!important`).
- **text-rotate** (`textrotate.css`): `text-rotate`; vars `--duration`, `--items`; animation `rotator`. `height:1lh` direct.
- **hover-3d / hover-gallery** (`hover3d.css`, `hovergallery.css`): `hover-3d` (vars `--transform`, `--shine`, `--shadow`, `--ease`; perspective 75rem; tilt via nine hover zones), `hover-gallery` (`--items`).
- **aura** (`aura.css`): `aura`, `aura-rainbow|holo|dual|silver|gold`, `aura-glow`, `aura-xs..xl`. Vars: `--aura-padding`, `--aura-radius` (auto-picks radius-box/field/selector by child type), `--aura-angle` (registered `@property`). A rotating `conic-gradient` ring (`currentColor`) with blurred `:before/:after` glows; useful as a built-in animated glow.
- **glass** (utilities): see 2.3; tunable via `--glass-*` vars.

### 3.6 Quick "restyle by variable" table

| Want | Set (in `utilities.eva`) | Notes |
|---|---|---|
| Button fill/text/border for one variant | `.btn-x { --btn-bg; --btn-fg; --btn-border }` | re-declare in `:hover/:active` yourself |
| Button flat vs bevel | `--depth: 0` in theme, or `--btn-shadow: none; --btn-inset: none` | |
| Button height/padding | `--size`, `--btn-p`, `--fontsize` | or theme `--size-field` |
| Input border/focus colour | `--input-color` (state-scoped) | validator and focus rewrite it |
| Alert fill and rail | `--alert-color`, `--alert-border-color` | border-width needs local `--border` or `!important` |
| Badge fill/text | `--badge-bg`, `--badge-fg`, `--badge-color` | |
| Checkbox/radio/toggle accent | `--input-color` (+ `color` for tick) | toggle: only applied when checked |
| Range track/fill/thumb | `--range-bg`, `--range-progress`, `--range-thumb`, `--range-p` | keep fill box-shadow |
| Menu active item | `--menu-active-bg`, `--menu-active-fg` | |
| Tooltip bg | `--tt-bg` (+ text `color` on `.tooltip:before` / `.tooltip-content`) | |
| Step colours | `--step-bg`, `--step-fg` on `.step` | affects connector too |
| Tab fill/border | `--tab-bg`, `--tab-border-color`, `--tab-p`, `--tab-height` | |
| Divider colour | `--divider-color` | role classes bypass it |
| Card padding | `.card-body { --card-p }` | not on `.card` |
| Modal radius | `--modal-tl/tr/bl/br` | scrim colour needs two selectors |
| Join radius | `--join-r` family on `.join` | |

---

## 4. Colour-role semantics

| Role | Intended use | Where components use it |
|---|---|---|
| `base-100` | the surface of content: page, cards, inputs, modals, popovers | input/select/textarea bg, modal-box, dock, tab-active, toggle checked track, avatar-group ring, skeleton shimmer, table pinned rows, soft-variant mix base, root `--root-bg` |
| `base-200` | subtle emphasis: neutral-state controls and alternate surfaces | default `.btn` (`--btn-color` fallback), `.alert` bg, `.kbd`, `.badge-ghost`, disabled fields, zebra, `.tabs-box`, card-border colour, select picker border |
| `base-300` | stronger separators and placeholders | `.chat-bubble`, `.skeleton`, `.step` default, timeline hr, `tab` border, `avatar-offline`, hover-in-zebra |
| `base-content` | text and icons on base-*; also the neutral "ink" for translucent derivations | body text, focus ring, `progress`, `loading`, `rating`, hairlines at 5 to 60% |
| `primary` | the main action / brand | primary btn/badge/radio/range etc, link-primary, active steps |
| `secondary` | secondary brand | same set, parallel to primary |
| `accent` | third brand colour for highlights | same set |
| `neutral` | neutral dark/inverted surface that is not a status | tooltip default, mockup-code, `menu` active item, `btn-neutral`, hero overlay, `input-neutral` focus colour |
| `info/success/warning/error` | semantic state | alerts, validator (`success`, `error`), status dots, avatar-online (`success`) |
| `*-content` | text/icon colour placed **on top of** its paired colour; chosen by theme author for contrast | every filled variant: `color: var(--color-X-content)` on role-coloured bg; range thumb fill; checkbox tick; chat-bubble; tooltip text; step number |

Modifier derivation (applies to btn, badge, alert; `btn` has the most hooks):
- Filled (default role): bg = role colour, text = `-content`, border = role mixed with black by `depth*5%`.
- `-soft`: bg = role mixed 8% into base-100 (or `--btn-soft-bg`), text = role colour, border = role 10% into base-100.
- `-outline`: transparent bg, text and border = role colour; **hover (btn only) fills with the role colour and text becomes `-content`**.
- `-dash`: outline with `border-style: dashed` (btn: `--btn-border-style`; badge/alert set `border-style` directly).
- `-ghost`: transparent bg and border, text = role colour or base-content; hover darkens base-200 by 7% (btn) so it appears as a faint fill.
- `-link` (btn): text = role (primary default), underlined, no bg.
- Disabled: neutral grey from base-content mixes; role colour is dropped.
- `neutral` is special: soft uses `neutral-content 80%` mix base and `--btn-rest-fg: initial` so outline/ghost/soft text falls back to `neutral`.

---

## 5. Limitations for a heavily stylised theme

daisyUI themes carry only colours, three radii, two size units, border width, depth, noise. Everything below cannot be set from theme variables and needs a companion layer of extra variables (we use `--eva-*`) plus override CSS in `utilities.eva`:

1. **Typography**: no font-family, size, weight, tracking or text-transform variables. Components set only `font-size`/`font-weight` (btn weight 600, tab/menu sizes) and never transform. Per-variant label styling (uppercase labels, telop faces for btn vs serif for neutral) requires per-component rules. Fonts must be loaded and referenced by us (otp reads `--font-mono`, nothing else).
2. **Glows / bloom / drop-shadow colour**: `--depth` only scales neutral white/black bevels. No coloured shadows, no text-shadow colour, no `filter: drop-shadow` for any role. Use `box-shadow: var(--eva-glow)` per role in our layer. Remember `.btn` box-shadow is built from `--btn-inset`/`--btn-shadow`; either zero those and add our own `box-shadow` or put the glow in `--btn-shadow`.
3. **Patterns and stripes** (hazard stripes, hatching, scanlines): no hooks. `--noise` only toggles the built-in grain image `--fx-noise` (overridable: replace the `--fx-noise` variable with your own URL, and use `--noise` as the scale; applies to btn, badge, alert, checkbox, toggle, radio, menu active). Anything else is a `background-image` in our layer on the relevant selector.
4. **Per-component borders**: one global `--border`. Different frame widths per component, double borders, corner brackets, clipped (`clip-path`) corners, or asymmetric borders need component overrides (watch the 2.3 directs: `alert` and `join-item`).
5. **Radius per state/variant**: three tokens only (`selector`, `field`, `box`). Component-specific radii (e.g. squared buttons but round switches) need `--radius-*` overrides at component scope or direct `border-radius` in our layer; join groups use `--join-r*`.
6. **Hover/active/focus choreography**: states are hard-wired as `color-mix(... #000 7%)` rewrites and a 0.5px translate. Different behaviours (invert, glow, flicker, scale) must be written explicitly; and since our layer beats daisyUI's `l1`, we must redeclare vars per state rather than relying on theirs.
7. **Motion**: durations/easings are hard-coded (btn .2s, collapse .2s, modal .3s). Only `prefers-reduced-motion` guards exist. Custom easing requires overriding `transition-*` per component. `@starting-style` is used for modal/toggle/dropdown, so removing it from our layer is not possible, only overriding transitions.
8. **Backdrops and scrims**: `oklch(0% 0 0/.4)` is hard-coded (modal in 2 places, drawer overlay, select/dropdown popover backdrop `oklab(0% none none/.3)`). `hero-overlay` uses neutral 50%.
9. **Sizing scale**: only `--size-field`/`--size-selector` and fixed rem ladders per size class (font sizes, paddings). A different density needs overrides of `--size`, `--btn-p`, `--fontsize`, `--tab-height`, `--card-p`, etc.
10. **Icons/glyphs drawn by CSS**: checkbox tick (clip-path polygon), select chevron (gradients), collapse arrow (rotated box-shadow), menu arrows, breadcrumbs separator, tooltip tail (mask), loading (masks), steps numbers (counters), chat tail (mask), rating shapes (mask supplied by user). Changing the glyph means replacing `content`/`mask-image`/`clip-path`/`background-image` on the pseudo-element.
11. **No surface for several containers**: card, collapse, menu, dropdown-content, navbar, table, stat, fieldset, drawer-side ship without bg/border/shadow; theme variables alone leave them transparent (colour comes from utility classes in markup). A fully stylised theme must define the surface rules itself (in our layer) or all templates must add `bg-base-*`.
12. **Semantics not covered**: no variables for muted/disabled foreground, link colour, focus-ring colour, selection colour, scrollbar thumb, code/pre, HR, blockquote, table cell border, brand-font. Only `--tw-prose-*` for `.prose`. Add via our own tokens.
13. **Colour derivation is shallow**: only `-content` pairs exist; there is no `-soft`, `-hover`, `-border` token per role. Everything else is `color-mix` of the role with black/base-100/transparent at fixed percentages, so a theme where roles have unusual lightness (e.g. very light `primary` on dark) can produce unreadable soft/hover states and needs per-variant var overrides.
14. **Direct (unlayered-within-utilities) declarations** (2.3) need var hooks or `!important`.

---

## 6. Audit of the current Eva overrides (`/Users/jxhui/Developer/eva/packages/eva-daisyui/src/*.css`)

Findings against the mechanics above (no edits made):

- `components.css` correctly uses `@layer utilities.eva` and knows about the alert directs (uses `--alert-border-color` + inset box-shadow rail). OK.
- `components.css` / `modern.css` set `--btn-bg` on `.btn:not(...)` and `.btn-accent/...` unconditionally. Because `utilities.eva` beats daisyUI `l1`, daisyUI's hover/active/checked `--btn-bg` rewrites are inert for those buttons; Eva compensates with `filter: brightness(1.12)` on hover and `scale` on active. This is consistent, but means `.btn-active`, `:checked` (filter/toggle buttons) and `[aria-pressed]` no longer change the fill unless Eva adds explicit rules.
- `components.css`: `.join .btn { border-inline-end-width: 1px; }` is ineffective: `.join-item` sets `border-width: var(--border,1px)` and the three inline/block widths directly in `utilities`, which beats `utilities.eva`. In `eva-original` (`--border: 1.5px`, `--eva-frame: 2px`) joined buttons will render with 1.5px, not 2px. Fix by `!important` or by scoping `--border` on `.join`.
- `components.css`: `.range::-webkit-slider-thumb { box-shadow: none }` removes the WebKit/Blink range fill (the fill is the thumb's spread shadow). Re-add `var(--range-fill-x) var(--range-fill-y) 0 var(--range-fill-spread)` as the shadow (or drop the override and style the thumb otherwise).
- `.checkbox, .radio` and `.toggle` set `--input-color: var(--color-primary)` unconditionally (components.css ~153 and ~221). Our layer beats the role classes (`checkbox-error`, `toggle-success`, ... live in `l2`), so those role classes no longer change the fill/border colour unless Eva re-declares them. `.input`-family rules set `border` directly with `--eva-border` and a `:focus` `border-color`, so `.validator` (which only rewrites `--input-color`) will not recolour the border unless Eva adds a rule.
- `.kbd { box-shadow: none }` in Eva is redundant (daisyUI sets it directly), harmless.
- Theme blocks define all 30 keys; `--depth: 0` and `--border: 1.5px` for original are valid; `--size-*` kept at stock. `prefersdark: true` on `eva-original` makes it the OS-dark fallback.
