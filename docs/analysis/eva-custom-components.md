# EVA-UI custom / instrument components: colour, CSS and theme hooks

Source (MIT, React): `/Users/jxhui/Developer/eva/reference/evangelion-react/`
Scope: the non-standard instruments only. Standard widgets (button, tabs, accordion, ...) are out of scope.
Our target tokens live in `/Users/jxhui/Developer/eva/packages/eva-daisyui/src/{themes,vars}.css` (`[data-theme="eva-original|eva-modern|eva-mono"]`).

All paths below are relative to `reference/evangelion-react/` unless absolute.

---

## 0. How theming works in the reference (read this first)

Three themes: `original`, `modern`, `mono` (`theme.tsx`, `EvaTheme`).

- The shell sets `data-theme="original|modern|mono"` on `.eu-shell`. It sets an extra attribute `data-fui` **only for modern and mono**. So in the CSS:
  - `.eu-shell[data-fui] ...` = "modern AND mono" (the shared FUI/Fleming look).
  - `.eu-shell[data-theme="modern"]` / `[data-theme="mono"]` = one of the two.
  - Anything without a theme selector = the Original look.
  - daisyUI mapping: `[data-fui]` becomes `:is([data-theme="eva-modern"],[data-theme="eva-mono"])`.
- Original is the base CSS (literal hex, glow, thick 2px frames). Modern/Mono are overrides that re-point colours to a second token family, `--fx-*`, defined in `styles/evangelion-themes.css` section 1 (modern) and the `[data-theme="mono"]` block right after it (mono re-defines the same `--fx-*` as greys). So **mono "comes for free"** wherever a component only reads `--fx-*`.
- Three token families coexist. This is the main porting hazard:
  1. `--eu-*` (original palette, defined in `styles/evangelion.css` `.eu-shell`, re-defined by `[data-fui]` to alias to `--fx-*`).
  2. `--fx-*` (modern/mono palette; **undefined in original**, so original rules must never read it).
  3. Component-local tokens (`--af-*`, `--cb-*`, `--sm-*`, `--sy-*`, `--ac-*`, `--wf-*`, `--tm-*`, `--mtr-*`, `--eu-flow-*`, `--cd-*`, `--hex-*`, `--emg-*`). These default to literal hex (Original) and are re-set by theme selectors.
- Two canvases/WebGL surfaces cannot read CSS, so they get a JS "skin" per theme: `FIELD_SKIN` (hex-field) and `HARMONICS_SKIN` (waveform) in `theme.tsx`, `TOPO_SKIN` inline in `topo-map.tsx` (L1443). Waveform additionally reads `--wf-*` custom properties via `getComputedStyle` and falls back to the skin.
- Section map of `styles/evangelion-themes.css` (984 lines): 1 palette, 2 type, 3 cards, 4 controls, **5 instruments** (countdown, meters/level bars/progress, triad), 6 fit and finish, 7 breath, and the post-layer CSS (`.eu-post*`). The header comment promises "8 connector board" but **section 8 is not in this file**: it is at the bottom of `styles/evangelion-connectors.css` (L463 onward). Every other custom component carries its own `[data-fui]` overrides in its own CSS file.

### The `--fx-*` token set (modern values; mono values in brackets)

| Token | Modern | Mono | Role |
|---|---|---|---|
| `--fx-ink` | `#09090b` | `#0a0a0a` | deepest ground, text-on-fill |
| `--fx-plate` | `#09090b` | `#0a0a0a` | page/instrument plate |
| `--fx-card` / `--fx-card-2` | `#18181b` / `#27272a` | `#171717` / `#212121` | card, card-in-card |
| `--fx-overlay` | `#18181b` | `#171717` | popover/dialog |
| `--fx-line` / `--fx-line-2` | white 10% / 15% | white 10% / 16% | hairlines |
| `--fx-white` | `#fafafa` | `#fff` | primary text |
| `--fx-grey` / `-mid` / `-dim` | `#9f9fa9` / `#71717b` / `#27272a` | `#9c9c9c` / `#5f5f5f` / `#262626` | muted text, ring, off-lamp |
| `--fx-off` | `#1f1f23` | `#1a1a1a` | unlit cell |
| `--fx-yellow` / `-mid` / `-dim` | `#d5b465` / `#8a733f` / `#372d17` | `#e9e9e9` / `#8a8a8a` / `#333` | "amber" live data (bright / mid / dim) |
| `--fx-red` / `--fx-red-fill` | `#e0361c` / `#7e1f10` | `#fff` / `#8c8c8c` | alarm, alarm fill |
| `--fx-frame` / `-mid` / `-dim` | `#e8441f` / `#8c2810` / `#331007` | `#6a6a6a` / `#444` / `#232323` | vermilion frame ramp |
| `--fx-blue` / `--fx-blue-lit` | `#5a69c4` / `#8f9bdc` | `#7a7a7a` / `#b4b4b4` | second series |
| `--fx-radius`, `--fx-radius-card` | `0px` | same | radius none |

Note the `--eu-*` aliases in `[data-fui]`: `--eu-mint: var(--fx-grey)` (modern's "mint" is **grey** in the shell, but the data components override this, see Meters and Charts), `--eu-alert: var(--fx-red)`, `--eu-accent: var(--fx-yellow)`, `--eu-glow: none`, `--eu-alert-glow: none`.

### Global shared things

- `--eu-beat: 500ms` (`evangelion.css` L117) is the alarm beat "2 flashes/s, never more than 3". **Only three places read it**: emergency wall pulse (`--eu-beat` x1, x2, x4), sync blink (x2). `alert-flash` has its own `rate` prop (default 2 Hz, max 3) and charts hard-code 500 ms/1 s. Our `--eva-beat` already exists in `vars.css`.
- `[data-halation="off"]` on `.eu-shell` sets `--eu-glow` and `--eu-alert-glow` to `none`.
- `--eu-ease-out: cubic-bezier(0.23,1,0.32,1)` (ours: `--eva-ease-out`).
- `data-bloom` attribute (and `data-bloom="text"`, `="::before"`, `data-bloom-cover`, `data-bloom-occlude`, `data-bloom-skip`) marks elements the WebGPU post layer should glow. In Original there is no post layer, so glow comes from `box-shadow`/`text-shadow`/`drop-shadow` literals. In Modern/Mono the CSS glow is switched off and the post layer replaces it.
- Fonts used: `--eva-telop` (Barlow Condensed), `--eva-mincho` (Shippori Mincho), `--eva-display` (League Gothic), `--eva-mono` (Share Tech Mono), `--eva-wide` (Archivo), `--eva-type` (Courier Prime), `--eva-serif`; modern/mono re-point all of them to Geist / Geist Mono (`--eva-geist`, `--eva-geist-mono`). `topo-map` also reads `--font-geist-sans/-mono` (a Next.js font var; unmapped in our package).
- Reduced motion: every component with animation has a `prefers-reduced-motion: reduce` block that kills it.
- `sfx.ts`: synthesised Web Audio click/alert/cut; used by connectors, emergency, system-map, topo-map. No colour impact.

---

## 1. alert-flash (EvaAlertFlash)

Files: `alert-flash.tsx`, `styles/evangelion-alert-flash.css`.

**(a) Purpose / appearance props.** Full-screen (or `contained`) alarm card: a huge word scrolls through a band while furniture blinks. Props: `variant` `emergency|danger|alert` (default emergency), `open`, `word`, `jp` (kanji on plates), `tag`, `speed` (word-lengths/s; defaults 0.55/0.18/0.3; 0 = still), `align` `marquee|center`, `rate` (blinks/s, clamped 0.2..3; defaults 2/2/1), `duration` (auto close ms), `contained` (draw in parent instead of portal), `onDone`.

**(b) CSS.** Classes: `.eu-af`, `-band`, `-track`, `-word`, `-blinker`, `-plates`, `-plate`, `-row`, `-chev`, `-tag`, `-tape`, `-diamond`, `-fader`, `-caution`, `-caution-bar`, `-caution-tag`, `-stage` (docs box). State attrs: `data-variant`, `data-contained`, `data-still`, `data-align="center"`, `data-dir`, `data-corner`.
Variables defined on `.eu-af` (Original defaults): `--af-ground #000`, `--af-red #e3241b`, `--af-red-deep #6f0d08`, `--af-word #ff7a22`, `--af-rule #ff7a22`, `--af-field #d9261c`, `--af-field-alert #ea451f`, `--af-ink #0d0302`. Variables set by JS (inline): `--af-blink` (= 1/rate s), `--af-scroll` (= 1/speed s, `0s` if still).
Reads no `--eu-*` at all, only `--eva-telop/-mincho/-wide`.

**(c) Colour usage (fully tokenised by `--af-*`, literals only inside the defaults and theme blocks).**
- emergency: field `--af-ground`; chevron tape fill `--af-red` (drawn as CSS `mask` with an SVG data-URI, so the colour is just `background`); plates text `--af-red`, bg `--af-ink`, border + two inset rings `--af-red-deep`; word band `border-block 0.7cqh solid --af-rule`, bg `--af-ground`; word `--af-word`.
- danger: field `--af-field`; plate and corner tag text/border `--af-ink`; band bg `--af-ink`; word `--af-field`.
- alert: field `--af-field-alert`; tape border-block, arrow masks, diamond, caution bar and caution tag all `--af-ink`; diamond ring `box-shadow 0 0 0 1.4cqh --af-field-alert, 0 0 0 2.2cqh --af-ink`; word `--af-ink`.
- No glow in the CSS; glow comes from `data-bloom` marks (post layer, Modern/Mono only).

**(d) Modern / Mono (CSS only, `[data-theme]`, literal hex re-set of `--af-*`).**
- Modern (`[data-theme="modern"]`): ground `#09090b`, red `#e0361c`, red-deep `#7a2213`, word+rule `#d5b465`, field `#e0361c`, field-alert `#d5b465`, ink `#09090b`.
- Mono: ground `#0a0a0a`, red `#d4d4d4`, red-deep `#525252`, word `#fafafa`, rule `#a3a3a3`, field `#e5e5e5`, field-alert `#d4d4d4`, ink `#0a0a0a`.
- Both (`[data-fui]`): word/tag/caution-tag font becomes `--eva-wide`; the **alert variant is inverted** to lit ink on dark (`--af-field-alert: var(--af-ground); --af-ink: var(--af-word)`) so the post bloom has something to glow.

**(e) Rendering / animation.** Pure HTML + CSS. `container-type: size`; all sizes in `cqh`/`cqw` (alert rows use `%` because cq units would read the parent container). Keyframes: `eu-af-scroll` (track `translateX(-100%/6)`, linear, `--af-scroll`), `eu-af-blink` (`steps(1,end)`, 100%→6% opacity at 50%, period `--af-blink`), `eu-af-drift` (plates, `scroll*4`), `eu-af-tape` (mask-position 13.2cqh, `--af-scroll`), `eu-af-fade` (opacity 1 until 42%, 0 from 55 to 88%, period `2*--af-blink`, ease-in-out; caution bar runs it `reverse`). Not tied to `--eu-beat`; blink period comes from the `rate` prop (default 2 Hz equals a 500 ms beat). Reduced motion: all animation off, caution layer hidden.

**(f) Dependencies.** `react-dom` portal into `.eu-shell`; fixed `z-index: 2147483000`; Escape + `documentElement.style.overflow = hidden` when not contained; `data-bloom` hooks for the post layer. No libraries.

**(g) Porting: LOW.** Everything visual is CSS. JS needed only for: open/close, `duration` timer, Escape + scroll lock, writing two CSS vars, clamping rate to 3. Could be a `<dialog>`/popover plus a class. Wire default `--af-blink` to `calc(var(--eva-beat))` instead of a prop. Replace the literal theme blocks by mapping `--af-red -> --color-error`, `--af-word/--af-rule -> --color-primary`, `--af-ground/--af-ink -> --color-base-100`.

---

## 2. hex-field (EvaHexField, "A.T. Field")

Files: `hex-field.tsx`, `styles/evangelion-hex-field.css`, `theme.tsx` (`FIELD_SKIN`), `post-sync.ts`. (Deprecated alias `EvaAtFieldMonitor`.)

**(a) Purpose / props.** Live hexagonal lattice on a canvas with optional caution bands, nameplate, callout tags, alarm plate and label plate. Props: `mode` `operation|breach|spread`, `intensity` 0..100, `label` (bool), `eyebrow`, `title`, `subtitle`, `nameplate`, `bands` (`true|false|"top"|"bottom"`), `frame`, `interactive` (pointer glow, click ripples), `tags[{code,label}]`, `alarm{line,word}`, `spreadDuration`, `spreadCurve` (`linear|exponential|logistic|ease-out|fn`), `spreadLoop`, `spreadProgress`, `ariaLabel`.

**(b) CSS.** Classes: `.eu-atf`, `-band`, `-band-top`, `-band-bot`, `-nameplate`, `-stage`, `-canvas`, `-plate-outer`, `-plate-inner`, `-unit`, `-headline`, `-rule`, `-subline`, `-spread`, `-tags`, `-tag`, `-tag-code`, `-tag-label`, `-alarm`, `-alarm-line`, `-alarm-word`. Attrs: `data-mode`, `data-frame="none"`, `data-bands`. **No local custom properties**; reads `--eu-glow` (frame shadow), `--eva-mincho/-telop`, and in FUI `--fx-*`.

**(c) Colour.** Original chrome is **all literal hex/rgba**, none tokenised: frame `#e06a26` 1.5px, ground `#040807`, bands `repeating-linear-gradient(-62deg, #eaa626 0 13px, #47190d 13px 25px)` with `#f08724` borders and inset glow `rgba(240,135,36,.35)`, nameplate `#3d0e0a` with `#f08724` rings and text `#f49058` + `text-shadow rgba(240,135,36,.72)`, plate `#f08724` double frame (radius 10/6) with glow `0 0 14px rgba(240,135,36,.45)`, unit `#ff9d4c`, callout text `#ff9a4a`, tags/alarm borders `#f08724`, backgrounds `rgba(10,4,2,.62)`. Canvas colours come from `FIELD_SKIN[theme]` (fillStyle strings; bloom colours are `"r, g, b"` triples interpolated into `rgba()`).
Skin values: original = bg gradient `#08051a/#04080b/#051408`, wire `#2f3ac2 #1f6192 #1e8e62 #2ac448`, operation cells `rgba(244,102,42,.94)/(186,58,30,.72)/(96,28,18,.44)`, breach `rgba(242,50,44,.95)/(164,30,26,.76)/(76,17,17,.5)`, bloom `244,108,42` @.22 / `235,42,34` @.24, grille `[0.2,0.1]`, spread bg `#050506`.

**(d) Modern / Mono.**
- CSS (`[data-fui]`): frame, ground and glow removed; bands become a 1px hatch `repeating-linear-gradient(-62deg, var(--fx-yellow-mid) 0 1px, transparent 1px 10px)` between `--fx-line-2` rules; nameplate `--fx-card` + `--fx-yellow` text (14px, no shadow); plate `1px --fx-line-2` on `color-mix(--fx-card-2 92%, transparent)`; unit `--fx-yellow`, headline `--fx-white` 9px, subline 8px; tags/alarm borders+outline `--fx-yellow-mid`, bg `color-mix(--fx-card 78%, transparent)`.
- JS skin: modern = card-zinc ground `#18181b`, grid `#5a69c4 #4b58a8 #3f4a8f #353f7a`, operation `rgba(213,180,101,.96)/(224,54,28,.78)/(126,31,16,.55)`, breach vermilion, bloom amber @.08 / vermilion @.12, grille 0. Mono = `#171717` ground, wire greys `#6a6a6a..#464646`, operation `rgba(240,240,240,.96)/(150,150,150,.78)/(78,78,78,.6)`, breach `rgba(255,255,255,.98)...`, bloom white @.05/.08.

**(e) Rendering / animation.** Chrome = HTML/CSS; lattice = **Canvas 2D** on a rAF loop (value-noise `fbm` for spread front, pointer glow, click ripples, scanline "grille"). Paused offscreen (IntersectionObserver), when tab hidden, or reduced motion (single static frame). Registered with the bloom bridge (`registerBloomCanvas`, `markBloomCanvasDirty`) so WebGPU bloom can sample it. Not tied to `--eu-beat`.

**(f) Dependencies.** None external; `post-sync.ts` (internal), `theme.tsx` skins, `ResizeObserver`, `IntersectionObserver`.

**(g) Porting: MEDIUM.** Chrome is pure CSS and trivially themeable once the literals become tokens (primary, base-200, error). The canvas is JS (rAF, noise, ripples) and needs its skin sourced from CSS. Replace `FIELD_SKIN` with CSS custom props read by `getComputedStyle` (the waveform pattern) and re-read on theme change (MutationObserver on `[data-theme]`). Bloom uses RGB-triples; switch to `color-mix` or `globalAlpha`. A pure-CSS fallback (static hex tiling via `clip-path` / SVG pattern) is possible for a non-live decorative version, but not the spread front or ripples.

---

## 3. emergency-hex (EvaEmergencyHex)

Files: `emergency-hex.tsx`, top of `styles/evangelion-emergency.css`.

**(a)** One flat-top hexagon tile: big up-triangle, the word across the middle, big down-triangle. Props: `word` (default EMERGENCY), `size` px (width; height = sqrt3/2 w), `tone` `red|amber|grey`, `lit` (modern/mono: fill solid instead of outline), `ignite` (play strike once), `grain` (`true`=0.26, `false`, or 0..1), `decorative`.

**(b)** Classes `.eu-hex`, `-plate`, `-mark`, `-word`, `-grain`; attrs `data-tone`, `data-lit`, `data-ignite`. Local vars on `.eu-hex`: `--hex-fill #ff2214`, `--hex-strike #fff3ee`, `--hex-ink #120100`; tone overrides `amber`: fill `#ff9a1a` strike `#ffe0b0`; `grey`: fill `#9a9a9a` strike `#e6e6e6`. JS-set: `--hex-grain` (amount), `--emg-d` (strike delay, set by the wall).

**(c) Colour.** Plate `fill: var(--hex-fill)`; marks and word `fill: var(--hex-ink)`; grain overlay = tiled `feTurbulence` SVG data-URI in `mix-blend-mode: hard-light`, `opacity: var(--hex-grain)` (grey noise, so hue-neutral). All three base colours are literal hex defaults.

**(d) Modern/Mono (`[data-fui]`, all `--fx-*`).** Plate becomes outline: `fill: color-mix(--fx-red-fill 18%, transparent)`, `stroke: --fx-red` 1px @.7, `vector-effect: non-scaling-stroke`, no strike animation. `[data-lit]`: fill `--fx-red-fill 72%`, stroke opacity 1; marks outlined, filled `--fx-red` @.85 when lit; word `--fx-red` (Geist wide, weight 400, 24px) becoming `--fx-white` when lit. Grain opacity x0.6. **The `tone` prop (amber/grey) is not re-mapped in FUI**: `--hex-fill` is overridden by direct `--fx-red` reads, so tone is ignored there (limitation to note).

**(e)** Inline SVG, viewBox 200 x 173.2; polygons + `<text textLength=164>`. Animation: `eu-hex-strike` 220 ms ease-out `fill --hex-strike -> --hex-fill`, delay `--emg-d`. Original only.

**(f)** None.

**(g) Porting: LOW.** Pure SVG + CSS vars. Map `--hex-fill -> --color-error`, `--hex-ink -> --color-base-100`; add `--hex-strike`; honour `tone` in FUI by routing tone to `--eva-tone-*`.

---

## 4. emergency (EvaEmergency, full-viewport takeover)

Files: `emergency.tsx`, `styles/evangelion-emergency.css`.

**(a)** Fullscreen honeycomb wall of `EvaEmergencyHex` tiles that ignite in clusters, gutters glow dark red, then the wall pulses; a dock carries title, message, ACKNOWLEDGE. Props: `open`, `onOpenChange`, `label`, `message`, `code`, `dismissible`, `onAcknowledge`, `sound`, `seed`, `from` `scatter|right|left|center`, `igniteMs` (default 2800), `pulse` `strobe|steady|breathe|blink` (default strobe).

**(b)** Classes: `.eu-emg`, `-wall`, `-tile`, `-crt`, `-dock`, `-head`, `-jp`, `-title`, `-code`, `-msg`, `-ack`; `.eu-hex-cluster/-row` (docs). Attrs: `data-pulse`, `data-settled`, `data-ending-style`. Vars on `.eu-emg`: `--emg-gutter #5e0905`, `--emg-bloom rgba(255,64,44,.7)`, `--emg-bloom-far rgba(255,52,34,.32)`. JS-set: `--emg-full` (time to full wall + 240 ms), `--emg-d` (per-tile delay), `--emg-hi` (per-tile peak opacity). Registered property `@property --emg-dark <number>`. Reads `--eu-ink`, `--eu-beat`, `--fx-*`.

**(c) Colour (Original, literals).** Overlay `#000`; tile `drop-shadow(0 0 7px --emg-bloom) drop-shadow(0 0 30px --emg-bloom-far)`; gutter haze `radial-gradient(rgba(120,16,10,.6))` over `--emg-gutter`; CRT = scanlines `rgba(0,0,0,.08)` every 3px + vignette `rgba(0,0,0,.45)`; dock gradient to `rgba(0,0,0,.78)`; jp+title `#ff6a55`, code `#ffb3a6`, message `#ffe3dc`.

**(d) Modern/Mono.** Ground `--fx-ink`; tile glow removed (`filter: none`); wall haze `color-mix(--fx-red-fill 22%, transparent)`; CRT vignette only (`rgba(0,0,0,.5)`); dock gradient to `color-mix(--fx-ink 92%)`; jp/title `--fx-red`, code `--fx-grey`, message `--fx-white`; fonts to `--eva-wide` light/thin 11-13px. Strobe variants re-written to hairline versions (stroke 1px, `fill-opacity` driven by `--emg-dark`). `::backdrop` stays `#000` literal.

**(e) Rendering / animation.** HTML overlay + inline SVG tiles, layout computed in JS from viewport (`tileSize = clamp(vw/8.2, 96, 210)`, 5% gap, seeded `mulberry32` ignition order on a 40 ms frame grid). Animations: `eu-emg-on` (1 ms hard cut at `--emg-d`), `eu-emg-haze` (gutter), `eu-emg-dock` (220 ms), pulses **tied to `--eu-beat`**: strobe = `--eu-beat` linear toggling `--emg-dark` 0/1 (so ~2 Hz), blink = `2 * --eu-beat` steps, breathe = `4 * --eu-beat` alternate brightness 1 → .88. Ending style freezes everything lit. Reduced motion: whole wall at once, no pulse.

**(f)** `@ui-sdk/react/alert-dialog` and `button` (focus trap, top layer, Escape, scroll lock), `sfx.ts`.

**(g) Porting: MEDIUM.** The look is CSS (the strobe via `@property` is a nice pure-CSS trick; needs Safari 16.4/Chrome 85/FF 128). JS needed for: viewport honeycomb layout and per-tile delay/opacity vars (could be reduced to a fixed CSS grid + nth-child delays but loses fill-the-viewport), the dialog (use native `<dialog>.showModal()`), seeded PRNG. Colours become `--eva-alert`, `--eva-red-deep` (new), `--eva-bloom-*` (new).

---

## 5. connectors (EvaConnectors, "nerve-connector wall")

Files: `connectors.tsx`, `styles/evangelion-connectors.css` (themes: bottom section "8 CONNECTORS").

**(a)** A 1060x520-unit wall of skewed bars (seated vs severed) with amber trace wiring, labels, BORDER-LINE plate with hazard ends. Props: `value`/`defaultValue`/`onValueChange` (ids of seated bars), `sweepKey`, `sweepOnMount`, `interactive`, `variant` `slab|coupling`, `traces`, `borderLine`, `absoluteLines`, `labels` `all|codes|none`. Exports `connectorsPreset(level)` (`standby|contact|critical|berserk`), `useConnectorsAutoplay`, `CONNECTORS_*` constants.

**(b)** Classes: `.eu-cb-wrap` (scroll/drag), `-track`, `.eu-cb`, `-wall`, `-wiring`, `-trace`, `-node`, `-tx` (+`data-kind` num|note|cap|vert|code, `data-align` r|c), `-bar`, `-tab`, `-plate`, `-hz`, `-half` (`data-side` plug|socket), `-latch`. Attrs: `data-phase` sweep|done, `data-variant`, `data-engaged`, `data-flip`, `data-tone="red"` (traces), `data-dragging`. Tokens on `.eu-cb` (all Original-literal): `--cb-on #55f0b1`, `--cb-off #c8150c`, `--cb-on-edge/-off-edge/-on-core/-off-core: transparent`, `--cb-tab #e8902f`, `--cb-trace #c96f22`, `--cb-trace-red #d4180d`, `--cb-text #fb8d4a`, `--cb-plate #c8150c`; geometry `--cb-min` (track min width), `--cb-gap`, `--cb-latch-at`, `--cb-seat-ease`; per-bar JS `--cb-delay`; whole-wall `--cb-sweep`. **Registered properties** (`@property`, syntax `<color>`): `--cb-fill`, `--cb-edge`, `--cb-core`, so keyframes can interpolate/hold colours.

**(c) Colour (Original).** Wrap bg `#000`, scrollbar `#7a3a12`; bar `background-color: var(--cb-fill)` (= `--cb-off` or `--cb-on` when engaged) and glow `box-shadow 0 0 .7cqw color-mix(--cb-fill 36%, transparent)`; tab `--cb-tab` with `0 .18cqw 0 #000` underline; traces `--cb-trace` 1.4px (red 4px `--cb-trace-red`); labels `--cb-text`; plate `--cb-plate` with hazard ends `repeating-linear-gradient(-45deg, --cb-tab 0 .22cqw, --cb-plate .22cqw .44cqw)`. **Hardcoded:** focus ring `#fff`, coupling latch `#fff`, black wrap, `#000` shadow.

**(d) Modern/Mono (`[data-fui]`; same geometry, paint changes).** Tokens re-pointed: `--cb-on: color-mix(--fx-grey-mid 62%, --fx-ink)` (seated = grey), `--cb-on-edge: --fx-grey`, `--cb-off: --fx-red-fill`, `--cb-off-edge: --fx-red`, `--cb-off-core: --fx-yellow` (severed = red with yellow core), `--cb-tab: --fx-grey`, `--cb-trace: --fx-yellow-mid`, `--cb-text: --fx-yellow-mid`, `--cb-plate: --fx-ink`. Structure changes via pseudo-elements: slab goes transparent and `::before` draws a 1px-outlined capsule (`inset: 34% .1cqw`, `border-radius: 999px`, fill `--cb-fill`, border `--cb-edge`), `::after` draws the core (`--cb-core`), the tab becomes a round node with `radial-gradient(--cb-edge 0 24%, --fx-ink 30%)`; coupling halves get pill ends. Traces 1px @.45 opacity; labels wide 0.72cqw; plate becomes a white-outlined pill (`--fx-white`) with `--fx-grey-mid` hatch ends. Mono needs no extra rules (greys via `--fx-*`).

**(e) Rendering / animation.** HTML positioned in `cqw` units (`container-type: inline-size`, 1 unit = 0.1 cqw), bars `skewY`, wiring in one SVG overlay (`vector-effect: non-scaling-stroke`). Motion is stepped/CSS: sweep (`eu-cb-hold`, `step-end`, per-bar `--cb-delay` = column*230 ms + row*16 ms), click flicker (`eu-cb-seat/sever` 150 ms `step-end`), coupling join (`eu-cb-join-plug/-socket` 240 ms `cubic-bezier(.34,1.56,.64,1)`) and latch flash (`eu-cb-latch` 200 ms). Total sweep `CONNECTORS_SWEEP_MS`. Not tied to the beat. Autoplay hook: `setInterval(stepMs=60)`.

**(f)** `sfx.ts` only. Needs `@property` and `color-mix`.

**(g) Porting: MEDIUM-HIGH.** Rendering is pure CSS (+ an SVG overlay) and themes cleanly because colours already funnel through `--cb-*`. The cost is the data model: 11 column definitions, geometry constants (L=78, T=26, R=25, P=44), the wiring table (`WIRING`, traces/labels, ~130 lines) and the drag-to-scroll handler. All of that is framework-neutral TS and can be lifted verbatim. Pure CSS: all paint, sweep, flicker, latch. JS: element generation, seat/sever state, drag scroll, autoplay.

---

## 6. seven-seg / countdown digits (EvaCountdownDigits + the countdown chassis CSS)

Files: `seven-seg.tsx`; chassis CSS in `styles/evangelion.css` L399-466 and `evangelion-themes.css` L615-679 (section 5). Only the digit SVG is a React component; the chassis (`.eu-countdown-chassis`) is documented CSS composed on the docs page.

**(a)** Beveled 7-segment `MM:SS:cc` numerals (SVG, `viewBox 0 0 338 104`, skewX -5). Props: `mins`, `secs`, `centis` (strings), `className`. Chassis attrs: `data-power="external"` (default internal), `data-lit` on power box, `data-selected`/`aria-checked` on lamps.

**(b)** Classes: `.eu-7seg-on`, `.eu-7seg-off`, `.eu-countdown-chassis`, `.eu-cd-beam-top`, `-grid`, `-left`, `-head`, `-jp`, `-en`, `-svg`, `-lamps`, `-lamp`, `-lamp-bar`, `-right`, `-power-box`, `-stripes`, `-mid-plate`. Vars on chassis: `--cd-col` (active colour), `--cd-dim`, `--cd-beam` (gradient).

**(c) Colour (Original).** Internal: `--cd-col #ff2218`, `--cd-dim #4c1412`, beam `linear-gradient(90deg,#ff281e,#e81912)`. External: `#f8ee18`, `#4c420c`, beam `#ff7a14 -> #f8ee18 -> #38f078`. Hard-coded: chassis bg `#030203`, unlit segment `.eu-7seg-off #150909`, lamp bg `#060203`, lamp text `#7c1c18`, lamp bar `#1a0808`, selected lamp `#ff2218`, power box bg `#050203`, stripes `repeating-linear-gradient(-48deg, #ff2218 0 10px, #050203 10px 20px)`. Lit segments read `--cd-col`.

**(d) Modern/Mono.** `--cd-col: --fx-red` (external: `--fx-yellow`), `--cd-dim: --fx-grey-dim`, `--cd-beam: linear-gradient(90deg, col, transparent)` at 1px height @.5; off segments `--fx-off`; lamps become text over a 2px bar (`--fx-grey-dim` -> `--cd-col` when selected) with `--fx-yellow-mid` label; power box transparent w/ `--fx-grey-dim` border, lit `color-mix(--cd-col 45%)` border; stripes become a 1px hatch `repeating-linear-gradient(-48deg, --cd-col 0 1px, transparent 1px 7px)` at opacity 0/.6. Card background `--fx-card`, no border. (In mono `--fx-red` is white, so the digits are white.)

**(e)** Inline SVG polygons (7 per digit, mask table `DIGIT_MAP`). No animation. Post-layer bloom via `data-bloom` on the svg (the lit digits glow in Modern/Mono).

**(f)** None.

**(g) Porting: LOW.** Pure SVG + CSS. JS only to format digits. Original-only literals (`#150909`, `#030203`, `#7c1c18`...) should become tokens `--eva-lamp-off`, `--eva-ink`.

---

## 7. waveform (EvaWaveform, "Harmonics")

Files: `waveform.tsx`, `styles/evangelion-waveform.css`, `theme.tsx` (`HARMONICS_SKIN`).

**(a)** Animated sinusoidal "tube" scope: carrier tube, signal tube (3 colour bands), offset tube (turns to alert colour past tolerance), reference mode, rails, crosshair grid, signed tick axis; optional card header (title, subtitle, readout), legend. Props: `phase` (-50..50), `tolerance` (22), `reference`, `amplitude` (.36), `speed`, `cycles`, `paused`, `axis`, `ticks{min,max,step,format}`, `grid`, `rails`, `title`, `subtitle`, `readout`, `legend`, `header`, `colors{background,grid,carrier,signal,offset,reference,rail,scale}`, `height`, `ariaLabel`.

**(b)** Classes `.eu-wf` (`data-chrome`, `data-alert`), `-plot`, `-canvas`, `-head`, `-titles`, `-title`, `-sub`, `-readout`, `-readout-lbl`, `-readout-val`, `-legend`. **Chrome vars** on `.eu-wf`: `--wf-card #060405`, `--wf-border rgba(240,135,36,.5)`, `--wf-ink #f4e8dc`, `--wf-muted rgba(244,232,220,.62)`, `--wf-accent #f08724`, `--wf-alert #e31c18`. **Canvas vars (read by JS, not defined in CSS)**: `--wf-bg`, `--wf-grid`, `--wf-back`, `--wf-main-1/2/3`, `--wf-offset`, `--wf-offset-alert`, `--wf-ref-1/2`, `--wf-rail`, `--wf-scale`, `--wf-font` (`{wide}` placeholder). The `colors` prop is turned into the same vars inline. Precedence: prop > CSS var > theme skin.

**(c) Colour.** Chrome entirely via `--wf-*`; legend swatches use `var(--wf-main-2/…)` colour strings. Canvas via `resolveSkin()`.
Skin values: original: bg `#060405`, cross `rgba(244,232,220,.72)`, back `rgba(175,22,16,.42)`, main `rgba(72,124,255,.9) / rgba(216,78,180,.9) / rgba(248,96,36,.92)`, ref `rgba(94,227,155,.92) / rgba(50,232,216,.85)`, offset `rgba(240,110,52,.65)` / alert `rgba(227,28,24,.92)`, rail+scale `#f4e8dc` (3px), font `700 11px "Barlow Condensed"`. Modern: bg transparent, cross `rgba(159,159,169,.5)`, back `rgba(126,31,16,.5)`, main blue/vermilion/amber `rgba(90,105,196,.85) / rgba(232,68,31,.8) / rgba(213,180,101,.9)`, ref greys, offset `rgba(130,107,58,.8)` / alert `rgba(224,54,28,.95)`, rail `#8c2810` 1px, scale `#9f9fa9`, strand width 0.6, font `500 9px {wide}`. Mono: all greys, alert offset `rgba(255,255,255,.95)`.

**(d) Modern/Mono.** Modern block (`[data-theme="modern"]`, literals): card `#18181b`, border white 10%, ink `#fafafa`, muted `#9f9fa9`, accent `#d5b465`, alert `#e0361c`. Mono: card `#171717`, ink `#fff`, muted `#9c9c9c`, accent `#f2f2f2`, alert `#fff` plus `border-width: 2px` on the alert readout (weight instead of hue). `[data-fui]`: chrome padding 20/24, 1px border, `--fx-radius-card`, wide-face title 18px/600.

**(e)** **Canvas 2D**, rAF; ~96 steps per strand; ticks and numbers drawn on canvas; re-reads CSS vars about once a second (`styledAt`, 1000 ms) so a stylesheet change takes effect; paused offscreen/hidden/reduced motion (`paused`); bloom bridge. Wave drift phase uses time `t*1.55` rad/s (not tied to the beat).

**(f)** `post-sync.ts`, `theme.tsx`, IntersectionObserver, ResizeObserver.

**(g) Porting: MEDIUM, easiest of the canvases.** Already themeable from CSS vars, so drop the skin table and define `--wf-*` per daisyUI theme (or compute from `--color-primary/-error/-info`). Caveat: `getPropertyValue` returns the computed text; if tokens are `oklch()`/`color-mix()` the Canvas `fillStyle` string still works in current browsers, but `var()` strings do not (resolve first, as the code does). Pure CSS: chrome. JS: all drawing.

---

## 8. meter (EvaMeter), 9. progress (EvaProgress), 10. level-bars (EvaLevelBars)

Files: `meter.tsx`, `progress.tsx`, `level-bars.tsx`, `styles/evangelion-meter.css`; base classes in `styles/evangelion.css` L504-521; FUI in `evangelion-themes.css` L681-720.

**(a) Purpose / props.**
- Progress: determinate/indeterminate bar. `value|null`, `min`, `max`, `label`, `showValue`, `formatValue`, `tone` `mint|amber|red|grey`, `size` `sm|md|lg`, `indeterminate`, `box`.
- Meter (`<meter>` semantics): `value`, `min/max`, `low`, `high`, `optimum` (HTML meter region algorithm gives level `optimum→mint | suboptimal→amber | critical→red`), `label`, `showValue`, `formatValue`, `ticks` (`true`=10 intervals), `segments` (cells instead of bar), `tone` override, `marks` (low/high marks), `size`, `box`.
- Level bars: per-column stacked cells. `columns[{key,label,value,max,tone}]`, `segments` (8), `max`, `threshold` (columns below turn red + line), `thresholdLine`, `thresholdLabel`, `label`, `labels`, `box`.

**(b) CSS.** `.eu-mtr` (tone scope), `.eu-mtr-fill`, `-val`, `-box`, `-rail`, `-mark`, `-ticks`, `-tick`(`data-major`), `-cells`, `-cell`(`data-lit`), `-lb`, `-lb-plot`, `-lb-labels`; shared with original: `.eu-progress`, `.eu-prog-head`, `.eu-prog-track` (`data-size`, `data-indeterminate`), `.eu-prog-fill`, `.eu-life-box`, `-head`, `-segs`, `-seg` (`data-lit`, `data-bad`, `data-tone`), `-lbl`, `.eu-safety-line`, `.eu-txt-alert`. Tone tokens on `.eu-mtr`: `--mtr-mint`, `--mtr-amber`, `--mtr-red`, `--mtr-grey`, and the resolved `--mtr-c` set by `[data-tone]`.

**(c) Colour.**
- Original `.eu-mtr`: `--mtr-mint: var(--eu-mint)`, `--mtr-amber: var(--eu-accent)`, `--mtr-red: var(--eu-alert)`, `--mtr-grey: var(--eu-muted)`. (Good: tokenised.) Track `1.5px solid var(--eu-border)`, bg `var(--eu-bg)`; fill `var(--mtr-c)`. Unlit cell `color-mix(--mtr-c 12%, --eu-bg)`. Unlit life-seg is a **literal `#160a0a`**. Lit life-seg `--eu-mint`, `[data-bad]` `--eu-alert`. Safety line `2px var(--eu-alert)` + `var(--eu-alert-glow)`. Marks/ticks `--eu-ink` @.7 / `--eu-border`. Lbl `--eu-muted`, bad `--eu-alert`.
- Sizes: progress track sm 6 / md 12 / lg 18px; cells sm 6 / md 12 / lg 18 (gap 3, sm 2).

**(d) Modern/Mono (`[data-fui]`).** Tone remap: `--mtr-mint: var(--fx-yellow)` (so "mint" is **amber/gold in Modern**, light grey in Mono), `--mtr-amber: color-mix(--fx-yellow 50%, --fx-red)`, `--mtr-red: --fx-red`, `--mtr-grey: --fx-grey-mid`. Mono overrides with literals: mint `#9c9c9c`, amber `#c8c8c8`, red `#fff`, grey `#4a4a4a` (a luminance ramp, not hue). Look: track becomes a 1px-tick hairline strip (`repeating-linear-gradient(90deg, --fx-yellow-dim 0 1px, transparent 1px 10px) bottom / 100% 2px`) with a 3px fill (sm 4/2, lg 10/8); cells become outlined (`1px --fx-grey-dim`, lit `border --mtr-c` + `color-mix(--mtr-c 45%, transparent)`); life-seg lit alternates blue / blue-lit (odd cells) and bad = `--fx-red-fill` with a yellow 1px centre tick; safety line becomes `1px dashed --fx-white`; marks `1px --fx-white` @.55; ticks `--fx-grey-mid`.

**(e)** HTML/CSS only. Cells via CSS grid (`grid-auto-flow: column`). Fill `transition: width 160ms var(--eu-ease-out)`. Indeterminate: `eu-mtr-sweep` 1.4 s `cubic-bezier(.65,0,.35,1)` translating a 32% block `-100% -> 320%` (reduced motion: static @.35). Post bloom sources include `.eu-life-seg[data-lit="true"], .eu-prog-fill` automatically (hardcoded in post-engine).

**(f)** Progress and Meter wrap `@ui-sdk/react/progress` and `/meter` (Base-UI-style; supplies `role`, `aria-valuenow`, `data-indeterminate`); no other libs.

**(g) Porting: LOW.** Best candidates for pure CSS. Native `<progress>`/`<meter>` + daisyUI `progress`; segment cells and level bars are plain grids. JS only for the meter-level algorithm (small pure function, `meterLevel`) and cell counts. Map tones to `--color-success / --color-warning / --color-error / --color-neutral` or the new `--eva-tone-*`.

---

## 11. flow (EvaFlow, "Logic Flow", React Flow)

Files: `flow.tsx` (953 lines), `styles/evangelion-flow.css`.

**(a)** The show's "program logic" screen: tall register **stacks** of cells, **listing** boxes of pseudo-assembly, straight edges that go red/heavy when cells are breached; click a cell to flip it; intrusion motion (strike, packets, scan-line). Props: `graph` (nodes: `type "stack"` with `cells[{id,label,state}]`, `tags`, `banner`, `size md|lg`; `type "listing"` with `lines`, `seed`, `sections`; links with `weight` 1-3), `breached`/`defaultBreached`/`onBreachedChange`, `interactive`, `edgeBreach` `both|either|source`, `controls`, `height` (560), `phoneFit`, plus any `<ReactFlow>` prop.

**(b)** Classes: `.eu-flow` (root), `-stack` (`data-size`, `data-hot` none|all), `-body`, `-gutter`, `-column`, `-tag`, `-rows`, `-row` (`data-state` ok|breach), `-row-gutter`, `-cell`, `-label`, `-label-anchor`, `-name`, `-banner(-word/-sub)`, `-listing` (`data-state`), `-listing-title/-main/-side/-box`, `-section(-label/-row)`, `-lines(-roll)`, `-line`, `-port`, `-handle`, `-edge` (`data-weight`, `data-state`), `-packet` (`data-dir`), `-controls`; React Flow overrides `--xy-*`. Vars on `.eu-flow` (Original literals): `--eu-flow-mint #93eeb1`, `-mint-ink #8eeab0`, `-mint-line #86e3a8`, `-mint-glow rgba(110,255,170,.6)`, `-red #e23a2b`, `-red-ink #e0473a`, `-red-line #c9352a`, `-red-glow rgba(255,60,40,.5)`, `-face` (type font), `-strike #fff`, `-scan 10ms`; JS-set geometry `--eu-flow-pitch`, `-gap`, `-gutter`, `-cellw`, `-side`, `-line`, `-count`, `-travel`, per-line `--l`.

**(c) Colour (Original).** Black ground `#010302` + radial `rgba(40,90,60,.07)`, CRT vignette `::after rgba(0,0,0,.3)`, `filter: blur(.35px)` on the viewport (analogue softness). Cells `--eu-flow-mint` + glow; breach cells `--eu-flow-red`; text/outlines `--eu-flow-mint-ink/-line` with `text-shadow`/`box-shadow` of `--eu-flow-mint-glow`; edges `--eu-flow-mint-line` 1.4px (weight 2/3 = 2.4/3.6), breach `--eu-flow-red-line` 4px (+5/6.5); controls bg literal `#010302`. Hardcoded: `rgba(110,255,170,.18/.15/.06)` inset glows, `rgba(255,60,40,.18)`, `#fff` strike.

**(d) Modern/Mono (`[data-fui]`; only `--fx-*`).** `--eu-flow-face: var(--eva-wide)`; ground `--fx-plate`, text `--fx-grey`; vignette and blur removed; frames 1px `--fx-line-2`, no glow; cells become `--fx-off` with inset 1px `--fx-grey-dim`; breach cell `--fx-red-fill` + inset `--fx-red` + a 3px `--fx-yellow` left tick; labels `--fx-grey-mid` 6.5px wide tracked; breach label `--fx-yellow`; names `--fx-white` uppercase 10px; banner `--fx-grey-mid` weight 300; edges `--fx-grey-mid` 0.8/1/1.3px, breach `--fx-red` 1.2/1.8px; strike `--fx-white`; controls `--fx-card-2` with `--fx-line-2` border. Listing breach: box `--fx-frame-mid`, lines `--fx-red-fill`, title `--fx-red`; fall animation from `--fx-grey-dim`.

**(e)** React Flow (DOM nodes + SVG edges) with custom nodes. Motion (all stepped/linear, off under reduced motion): `eu-flow-strike` 50 ms `steps(1)`, `eu-flow-frame-hit` 100 ms, `eu-flow-packet` (dashed stroke race, `--eu-flow-travel` default 200 ms), `eu-flow-scan` (`--eu-flow-count * --eu-flow-scan` linear), `eu-flow-roll` (`steps(12)`), `eu-flow-line-fall` (1 ms steps, delayed per line by `--l * --eu-flow-scan`). Not tied to the beat.

**(f)** **`@xyflow/react`** (plus its `base.css`), React. `@layer xyflow` is relied on so the module's CSS wins without `!important`.

**(g) Porting: HIGH.** React Flow cannot run in Ember. What is portable: all node/cell/listing markup is plain CSS-positioned HTML (the stack/listing layouts are pure CSS driven by the geometry vars), edges are straight SVG lines, the motion is pure CSS. What must be rebuilt: pan/zoom/drag/fitView, handle resolution for edge endpoints, selection. Options: use `@xyflow/system` (framework-agnostic) or implement static layout + CSS `transform` pan/zoom, edges as SVG lines from known cell coordinates. Theming is easy: collapse `--eu-flow-*` to 4 tokens (ok-line, ok-glow, breach-line, breach-glow) fed from `--eva-mint`/`--eva-alert`.

---

## 12. system-map (EvaSystemMap)

Files: `system-map.tsx` (1408 lines), `styles/evangelion-system-map.css`.

**(a)** Extendable system diagram after the three-computer decision screen: flat cut-corner slabs filled by status, thick bars as links, centre plate, file block, kanji verdict plates; failed node snaps every touching bar. Props: `nodes[{id,label,code,kind,status ok|warn|fail|offline|idle,verdict approve|reject|pending,group,hub,value,meta}]`, `links[{from,to,status,label,weight 1|2|3}]`, `groups`, `center`, `plate{code,lines,title,result{label,tone}}`, `layout` `auto|triad|clusters|ring`, `selected/defaultSelected/onSelect`, `compact`, `animate`, `minScale` (.62), `aria-label`.

**(b)** Classes `.eu-sysmap`, `-svg`, `.eu-sm-group-frame/-label`, `-bar` (`data-state` ok|warn|severed), `-trace`, `-packet`, `-link-label`, `-slab` (`data-status`, `data-selected`), `-slab-shape/-label/-value`, `-breach`, `-core` (+`-shape/-label`), `-verdict` (`data-verdict`), `-verdict-mark`, `-file`, `-title-jp`, `-result` (`data-tone`); `data-layout`. Vars on `.eu-sysmap`: `--sm-frame #f08724`, `--sm-ink #060405`, `--sm-ok #5ee39b`, `--sm-ok-ink #04140a`, `--sm-warn #f2b01e`, `--sm-warn-ink #1d1200`, `--sm-fail #d6221a`, `--sm-fail-ink #2c0402`, `--sm-fail-block #7d0c07`, `--sm-idle #9cc8f2`, `--sm-idle-ink #0a1a33`, `--sm-off #140b09`, `--sm-off-line #6b3a14`, `--sm-off-ink rgba(244,232,220,.42)`, `--sm-select #f4e8dc`; per-text `--fs` (font size in drawing units).

**(c) Colour (Original).** Status fills: ok `--sm-ok`, warn `--sm-warn`, fail `--sm-fail`, idle `--sm-idle`, offline `--sm-off` (dashed `--sm-off-line`); frame `--sm-frame` 3px (triad) / 2px; text uses matching `*-ink`; selection `--sm-select`. **Hardcoded (not variables):** bar fills `#5a2a06` (ok), `#2e2000` (warn), severed stroke `#ff5a3c`, group frame `rgba(240,135,36,.32)` dashed.

**(d) Modern/Mono (`[data-fui]`; `--fx-*`, plus a mono block).** Font `--eva-geist`, text size x0.84; slabs `--fx-card-2` with `--fx-line-2` 1px; warn `--fx-yellow-dim`/`--fx-yellow`; fail `--fx-red-fill`/`--fx-red` with white text; idle `--fx-card` + `--fx-blue` stroke, text `--fx-blue-lit`; offline `--fx-ink` dashed `--fx-grey-dim`; bars non-triad ok `--fx-grey-mid`, warn `--fx-yellow-mid`, severed `--fx-red`; packets `--fx-yellow`; core plate `--fx-ink` + `--fx-yellow` stroke; breach blocks `--fx-red` @.35; select `--fx-white`. **Mono** (`[data-theme="mono"]` literals): fail slab/bar/verdict fills `#cfcfcf` with `#fff` stroke and `#0a0a0a` text; breach blocks `#0a0a0a` @.55.

**(e)** One inline SVG (no canvas). Layout algorithms in TS (triad, clusters, ring). Motion by rAF + `performance.now()`: packets step along live bars; a slab whose status changed flickers between old and new fill (stepped, never eased). Pauses offscreen (IntersectionObserver), hidden tab, reduced motion, or `animate=false`. Not tied to `--eu-beat`.

**(f)** None (`sfx.ts` for click). No ResizeObserver; it relies on SVG `viewBox` and a CSS `min-width` (`vb.w * minScale`).

**(g) Porting: MEDIUM-HIGH.** Rendering is pure SVG + CSS and already themeable via `--sm-*`, so Ember work is a straight template port. Cost is the 1400-line geometry/layout code (portable TS, framework-free) and the rAF packet/flicker loop. Pure CSS: all paint and states. JS: layout, packet animation (could be SMIL/CSS `offset-path` in a simplified version).

---

## 13. topo-map (EvaTopoMap, 3D contour map)

Files: `topo-map.tsx` (4281 lines), `styles/evangelion-topo-map.css` (766 lines).

**(a)** Interactive 3D topographic contour map: contour isolines, signal spikes with a 3D gauge, draped zones (circle/radial/polygon), markers with tooltips, stacked layers, camera presets, fullscreen. Surfaces: real DEM tiles (`geo`, Terrarium/Mapbox), `tiles` grid, procedural `custom` (seeded ridged fBm + features), `heightmap`, 2D matrix, sampler fn, `"flat"`. Props (selected): `surface`, `elevationRange`, `unit`, `resolution` (196), `contourLevels` (22), `step`, `relief`, `waterLevel`, `spikes`, `zones`, `showZones`, `markers`, `showMarkers`, `showLabels`, `tooltip`, `selectedMarkerId`, `layers`, `layerGap`, `frame`, `view`/`defaultView` (`3d|top|low|stack`), `yaw`, `pitch`, `autoRotate`, `interactive`, `header`, view switcher, fullscreen.

**(b)** Root `.eu-tm` with `--tm-bg #040605`, `--tm-border var(--eu-border)`, `--tm-border-soft`, `--tm-accent var(--eu-accent)`, `--tm-ink var(--eu-ink)`, `--tm-muted`, `--tm-mint var(--eu-mint, #4ff588)`, `--tm-blue var(--eu-blue)`, **`--tm-yellow #f5c82e` (literal)**, `--tm-red var(--eu-alert)`. Classes: `.eu-tm-head/-jp/-title/-sub`, `-views`, `-floating-views`, `-view-btn`, `-fs-btn`, `-fs-dialog`, `-stage`, `-canvas`, `-fallback`, `-hud`, `-leader-svg/-path`, `-route-tag`, `-layer-legend/-item/-swatch`, `-hotspot` (+`-brackets`), `-callout` (+`-head/-name/-tag/-meta/-detail`), `-ruler`, `-readouts`, `-readout-row/-k/-v/-bar`, `-telemetry`, `-foot`, `-badge`; `data-tone` red|blue|yellow|amber|mint. Local `--b` (bracket colour), `--lc` (legend swatch).

**(c) Colour.** DOM chrome tokenised via `--tm-*`, which default to the shell tokens (so it inherits Original/Modern/Mono automatically through `--eu-*`). Literals: `--tm-yellow`, `rgba(6,8,6,.84)` and `rgba(4,6,5,.72/.86/.9)` panel glass, hover `rgba(240,135,36,.14)` (Original amber, **wrong in other themes unless overridden**), callout tag ink `#060405`, `rgba(0,0,0,.95)` text shadows, `box-shadow rgba(0,0,0,.86)`, white `rgba(255,255,255,.04)` bar track. WebGL colours come from `TOPO_SKIN[theme]` in JS (hex strings parsed to vec3).
Skin values: original bg `#020503`, contour low/high/major `#29d960 / #8cffb3 / #62ff96`, heat `#421104 / #d95614 / #ffb648`, tones red `#ff2d20`, blue `#1da8ff`, yellow `#ffd028`, amber `#f08724`, mint `#52ff8e`; modern bg `#121215`, lines `#3a66cc / #6da0ff / #5e92ff`, heat `#291810 / #a85624 / #e3be68`, tones `#e84125 / #4f7bf5 / #e8c44a / #d5b465 / #74c9a0`; mono bg `#121212`, lines `#7c7c7c / #f4f4f5 / #d4d4d4`, tones `#fff / #b8b8b8 / #dcdcdc / #ccc / #a3a3a3`. Each skin also has a `carto` block (bed dark/mid/bright, micro/primary/index/vein lines, glow, regTick, `grainTint` rgb, `params [vein, glow, grain, pad]`).

**(d) Modern/Mono (CSS).** Modern `[data-fui] .eu-tm`: `--tm-bg #121215`, border white 14%/8%, accent `#d5b465`, ink `#f4f4f5`, mint `#98a6f0` (indigo, not mint), blue `#6e7ee0`, yellow `#e8c44a`, red `#e84125`; header/footer `rgba(24,24,28,.92)`; Geist faces; pressed view button `rgba(213,180,101,.16)` + 1px inset amber. Mono: `--tm-bg #121212`, accent/ink `#f4f4f5`, mint `#d4d4d4`, blue `#e5e5e5`, yellow `#dcdcdc`, red `#fff`, pressed button solid `#f4f4f5` on `#121212`, callout tag white on `#121212`, readout values `#f4f4f5`. **All literal hex, not `--fx-*`.**

**(e)** **WebGL2 via three.js** (`WebGLRenderer`, custom GLSL `SURFACE_VERT/FRAG` shaders for contours, zones, spikes, grain), plus an HTML/SVG HUD overlay with projected labels and leader lines. `setClearColor(skin.bg)`. rAF loop, paused offscreen/reduced motion; eruption curve for spikes (~195 ms, sampled in JS); `autoRotate`; bloom bridge via `data-bloom` on the canvas. Fullscreen via `@ui-sdk` Dialog (`transition 160 ms ease-out`). Not tied to the beat.

**(f)** **`three`**, `@ui-sdk/react/dialog`, `post-sync`, `sfx`; network fetch of DEM tiles (AWS Terrarium) for `geo`.

**(g) Porting: HIGH.** 4281 lines, shader programs, DEM decoding, three.js scene management. HUD/DOM is CSS and straightforward. Recommended: port only the "flat/custom surface + contours" subset or keep it as an optional lazy-loaded island; define a ~12-colour CSS-var skin (`--eva-topo-*`) read on theme change instead of the 3 hard-coded skins. Pure CSS: header, view buttons, badges, legend, callouts, readouts, ruler. Needs JS/WebGL: the map itself.

---

## 14. area-chart (EvaAreaChart)

Files: `area-chart.tsx` (exports shared `linePath`, `niceMax`, `Pt`, tone types), `styles/evangelion-area-chart.css`.

**(a)** shadcn-style area chart card (natural monotone / linear / step; stacked; expanded 100%; axes; legend; tooltip; range toggle). Props: `data`, `xKey`, `series[{key,label,tone amber|red|blue|mint|grey}]`, `curve`, `stacked`, `expanded`, `axes`, `legend`, `height`, `title`, `titleJp`, `description`, `footer`, `footerNote`, `ranges[{label,points}]`, `formatX`, `formatY`. Colours **come from tones, never props**.

**(b)** Classes `.eu-ac`, `-head`, `-title`, `-jp`, `-desc`, `-ranges`, `-range` (`aria-pressed`), `-plot`, `-grid`, `-tick`, `-series` (`data-tone`), `-area`, `-line`, `-cursor`, `-tip` (+`-x`, `-row`), `-legend`, `-foot`, `-foot-main/-note`, `-gallery`. Vars on `.eu-ac`: tones `--ac-amber #f08724`, `--ac-red #e3241b`, `--ac-blue #5a69c4`, `--ac-mint #55f0b1`, `--ac-grey #8a8f99`; `--ac-fill .34`, `--ac-line-w 1.8px`, `--ac-glow drop-shadow(0 0 4px rgba(240,135,36,.55))`, `--ac-card #050403`, `--ac-border #7a3a12`, `--ac-grid rgba(240,135,36,.18)`, `--ac-tick #c9742e`, `--ac-ink #f6c08a`, `--ac-muted #b06a33`, `--ac-tip rgba(12,5,2,.94)`; resolved `--tone` per series (`[data-tone]` incl. legend `i` swatches and cursor circles).

**(c) Colour.** Wholly tokenised through `--ac-*` / `--tone`. Hardcoded: active range button text `#120802`.

**(d) Modern / Mono (`[data-theme="modern"]` / `"mono"`, literal blocks, not `--fx-*`).** Modern: amber `#d5b465`, red `#e0361c`, blue `#5a69c4`, **mint `#6fcf97`**, grey `#71717b`, fill .4, line 2px, glow none, card `#18181b`, border white 10%, grid white 8%, tick/muted `#9f9fa9`, ink `#fafafa`, tip `#09090b`, padding 24. Mono: amber `#f2f2f2`, red `#9c9c9c`, blue `#6a6a6a`, mint `#c4c4c4`, grey `#5f5f5f`, fill .3, card `#171717`, ink `#fff`. `[data-fui]`: grid solid (not dashed), wide-face title, active range = `--ac-ink` on `--ac-card`.

**(e)** Plain SVG generated in React (monotone-cubic Fritsch-Carlson path, band paths for stacking); width from `ResizeObserver`; hover cursor/tooltip via pointer events. CSS-only paint. No continuous animation.

**(f)** None.

**(g) Porting: LOW-MEDIUM.** Path math (`monotonePath`, `bandPath`, `niceMax`) is portable TS; markup and theming are trivial. Could the chart be done in pure CSS? No (needs computed paths), but it needs no canvas.

---

## 15. bar-chart (EvaBarChart) and 16. line-chart (EvaLineChart)

Files: `bar-chart.tsx` (527), `line-chart.tsx` (288), `styles/evangelion-charts.css`. Both reuse `.eu-ac` card, tooltip, legend and `--ac-*` tokens from the area chart. **One markup, two readings** chosen by theme CSS (Original and FUI show/hide different SVG groups with `display: none/revert`).

**(a) Purpose / props.**
- Bar: `data`, `xKey`, `series` (stacked, tones default mint,blue,amber,red), `highlight[]` (columns drawn as amber capsule stacks in Original), `warn`, `alert` (column total thresholds: amber, then red; Mono: brighter), `spike` (columns slam up left-to-right ~300 ms, white strike on impact, live jitter, alert columns flash; `false` draws the calm scale), `spikeScale` (2.8), `status[{label,value,tone amber|red|mint}]`, `tags[]`, `axes`, `legend`, `height` (240), `title`, `titleJp`, `description`, `footer(/Note)`, `ranges`, `formatX/Y`.
- Line: `data`, `xKey`, `series`, `curve`, `limit`, `alarm[]` (words shown when a value reaches the limit; default "NEAR LIMIT","DANGER"), `status`, `ticks` (6), `max`, `dots`, `legend`, `height` (260), titles, footer, formats.

**(b)** Shared vars on `.eu-bc, .eu-lc` (Original): `--ac-card #000`, `--ac-border #2c1606`, **`--chart-amber #ffa31a`, `--chart-red #ff3b28`, `--chart-mint #5cf2b4`**. Per-bar gradient stops `--top`/`--low` set by `[data-tone]` (original): mint `#a7ee3a/#1fb3a3`, blue `#5f7cff/#24317e`, amber `#ffb43a/#c46a0c`, red `#ff5a3c/#8e1a0c`, grey `#b4b8bf/#4f535a`. Strike `--eu-bc-strike #fff`. Classes: `.eu-chart-status`, `-tags`, `.eu-bc-step/-bar/-cap/-hover/-guides/-ruler/-axis/-impact/-ceiling/-rise/-stop-top/-stop-low/-plate`, `.eu-lc-line/-dot/-cols/-cross/-ruler/-floor/-limit/-ylabel/-row/-alarm`. JS-set: `--i`, `--j`, `--k` (stagger indices). Attr: `data-spike`, `data-level` warn|alert, `data-tone`, `data-hit`.

**(c) Colour (Original).** Title/status/tags in thick (3px/2.5px) rounded outline boxes in `--chart-amber` (red/mint per `data-tone`) with glow `text-shadow rgba(255,140,20,.55)` and `box-shadow rgba(255,140,20,.3)`; `eu-chart-status li` glow computed with `color-mix(--c ...)`. Bars: SVG `linearGradient` per tone (stops are CSS-coloured via `.eu-bc-stop-top{stop-color:var(--top)}`), `drop-shadow(rgba(150,240,80,.28))` (alert `rgba(255,70,40,.45)`), capsules `--chart-amber` + glow, mint ruler `--chart-mint`, ceiling `--chart-red`. Lines: stroke `--tone` + `drop-shadow(color-mix(--tone 70%))`; mint column rules `--chart-mint`; amber ruler and floor; limit `--chart-red` dashed 6 6; alarm boxes red 3px with `rgba(255,50,30,.7)` glow and `rgba(0,0,0,.7)` bg. **Hardcoded:** all of the above `rgba(255,140,20,..)`, `rgba(150,240,80,..)`, `rgba(92,242,180,..)` glow colours and `--top/--low` hexes.

**(d) Modern/Mono (`[data-fui]`).** `--chart-amber/-red/-mint` re-aliased to `--ac-amber/-red/-mint`. Titles lose boxes (plain `--ac-ink`), desc `--ac-muted`; status lines become 1px chips `--ac-border` with a 6px dot `--c`; bars: plate/ruler hidden, separate bars `fill: var(--tone)` growing `eu-bc-grow` 600 ms `cubic-bezier(.23,1,.32,1)`; tone map to `--ac-*`; `data-level warn/alert` -> `--ac-amber/--ac-red`. **Mono overrides with literals:** mint `#6f6f6f`, blue `#474747`, warn `#c8c8c8`, alert `#fff`. Lines: plain 2px (`stroke-width 2`, no filter), dots hollow (`fill --ac-card`, stroke `--tone`), limit `--ac-red` dashed 4 4, alarm becomes a small chip `color-mix(--ac-red 14%, --ac-card)`.

**(e)** SVG (React-generated geometry; rAF only for the bar `spike` sequence: `SPIKE_RISE 150 ms`, `SPREAD 150 ms`, `STRIKE 40 ms`, `JITTER 83 ms` tick, deterministic `jitter()`); CSS transitions for rest settling (`y/height 260 ms linear + i*6 ms`). Keyframes: `eu-chart-on` (hard visibility cut with stagger `500ms + i*650ms`), `eu-bc-alarm` (500 ms linear, 100% -> .28 opacity: **this is the beat, hard-coded 500 ms**), `eu-bc-rise` (1.5 s `steps(10)`), `eu-lc-draw` (1.8 s, stroke-dashoffset, stagger `k*300ms`), `eu-lc-blink` (1 s `steps(1)`, starts 1.8 s), `eu-bc-grow` (FUI). Post bloom via `data-bloom` on the svg.

**(f)** None (shares area-chart helpers).

**(g) Porting: MEDIUM.** The dual-reading CSS (display toggling) is the unusual part; in Ember simplify to one reading per theme via a `data-style` attribute or render the Original plate only when the theme asks for it. All tones are CSS-var driven. JS: geometry, spike sequence (could be a CSS transition with staggered `--i`; the strike/ceiling logic needs JS). Replace the 500 ms literal in `eu-bc-alarm` with `var(--eva-beat)`.

---

## 17. sync/* (EvaSyncBlock, EvaScope, EvaPhasePlot, EvaOffsetStrips, EvaStatTile, EvaStatusPlate, model.ts)

Files: `sync/index.ts`, `sync/{sync-block,scope,phase-plot,offset-strips,stat-tile,status-plate}.tsx`, `sync/model.ts` (610 lines), `styles/evangelion-sync.css`.

**(a)** Phase-synchronisation dashboard from composable parts sharing one clock/model.
- `EvaStatTile`: labelled readout (`label`, `labelJp`, `value`, `unit`, `caption`, `tone` `default|ok|warn|alert`).
- `EvaStatusPlate`: state badge (`tone` `neutral|ok|warn|alert`, `label`, `labelJp`, `live` role=status). Defaults STANDBY/NOMINAL/WARNING/ALERT.
- `EvaPhasePlot`: phase convergence; one lead per channel bending to its offset against a limit band. `caption`, `captionJp`, `unit`, `showLabels`, `showScale`, `showLimit`.
- `EvaScope`: reference scope; reference sine fixed, channels slide when drifting, alarm plate when out. `caption`, `captionJp`, `unit`, `showReference`, `showGrid`, `showScale`, `alarm`, `alarmJp`.
- `EvaOffsetStrips`: offset history strips with per-channel value and stepped tag. `caption`, `showLabels`, `showValues`, `showTags`, `showTimeAxis`, `tags` wording.
- `EvaSyncBlock`: reference composition (header + plate + 4 tiles + plot beside scope + strips). `channels`, `scenario` `locked|drifting|lost`, `duration`, `offsets` (controlled), `threshold` (30°), `range` (90°), `frequency`, `history` (12 s), `paused`, `spread`, `onStateChange`, `title`, `source`, `meta`, per-section `show*`.
- Model: `useSyncModel(channels, opts)` returns `reading` (React state few Hz + on state change) and `subscribe(fn)` (every frame). States `lock|drift|out` with hysteresis (drift past half the threshold).

**(b)** Classes: `.eu-sync`, `-sync-part` (any part standalone), `-head`, `-title(-jp)`, `-source`, `-meta`, `-plate`, `-readouts`, `-ro` (`-k`,`-v`,`-sub`), `-scroll`, `-plots`, `-svg`, `-cap(-jp)`, `-lbl`, `-num`, `-unit`, `-axis`, `-tick`, `-band`, `-limit`, `-scope(-bg/-frame)`, `-grid`, `-ref`, `-trace`, `-fan(-row)`, `-end`, `-hist`, `-strip`, `-zero`, `-edge`, `-now`, `-val`, `-row`, `-tag(-jp)`, `-alarm`, `-phase`. Attrs `data-tone`, `data-state` lock|drift|out, `data-zero`, `data-out`, `data-compact`. Vars on `.eu-sync` and every `.eu-sync-part`: `--sy-frame var(--eu-accent,#f08724)`, `--sy-frame-soft rgba(240,135,36,.34)`, `--sy-grid rgba(240,135,36,.2)`, `--sy-ink #f4e8dc`, `--sy-muted rgba(244,232,220,.58)`, `--sy-bg #060405`, `--sy-ref #f4e8dc`, `--sy-lock #f3d76a`, `--sy-drift #f08724`, `--sy-out #e31c18`, `--sy-out-ink #3a0603`, `--sy-mint #5ee39b`, `--sy-band rgba(94,227,155,.1)`, `--sy-band-edge rgba(94,227,155,.55)`, faces `--sy-label`, `--sy-num`, `--sy-mono`, `--sy-jp`.

**(c) Colour.** Everything via `--sy-*` (good). State ramp: lock trace `--sy-lock` (pale yellow), drift `--sy-drift` (amber), out `--sy-out` (red, heavier stroke 1.3 -> 1.5 -> 1.8); in-band limit band mint at 10% fill / 55% edge; plate ok `--sy-mint`, warn `--sy-drift`, alert solid `--sy-out` with `--sy-out-ink` text. Only literal: `!important` fills on text. Original is flat, no glow.

**(d) Modern/Mono.** Modern (`[data-fui]`): `--sy-frame: --fx-grey`, `-frame-soft: --fx-line-2`, `-grid: --fx-line`, `-ink: --fx-white`, `-muted: --fx-grey`, `-bg: --fx-card`, `-ref: --fx-blue-lit`, `-lock: --fx-yellow-mid`, `-drift: --fx-yellow`, `-out: --fx-red`, `-out-ink: --fx-ink`, `-mint: --fx-grey`, `-band: --fx-off`, `-band-edge: --fx-grey-mid`; Geist faces; 1px hairlines; the title loses its outline box. Mono (literals): `--sy-ref #8a8a8a`, `-lock #5f5f5f`, `-drift #b4b4b4`, `-out #fff`, `-out-ink #0a0a0a`, reference stroke 2.6, out strokes heavier (**escalation = brightness + weight**).

**(e)** Inline SVG on a shared 1000-unit scale (plot 470 + gap + scope 480; strips 1000, re-laid at 1 unit/px under 560 px: `data-compact`), HTML head/readouts. One rAF model clock; paths are written straight to SVG attributes via `subscribe` (not through React). Stops when offscreen/hidden; reduced motion draws still frames. Motion tied to beat: `.eu-sync-scope[data-state=out] .eu-sync-alarm` and `.eu-sync-row[data-state=out] .eu-sync-tag` blink `calc(var(--eu-beat,500ms) * 2) steps(1,end)` (100% -> 22% opacity).

**(f)** None. (Model is framework-neutral apart from React hooks; `vnoise` helper local.)

**(g) Porting: StatTile and StatusPlate LOW (pure CSS/markup; map to daisyUI `stat` and `badge`). Scope/PhasePlot/OffsetStrips MEDIUM (SVG + path generation + subscribe loop). Model MEDIUM (portable TS, replace hooks by a service/class).** Tokens already complete; map `--sy-*` to `--eva-*` (`--sy-mint`→success, `--sy-drift`→primary, `--sy-out`→error).

---

## 18. post/* (EvaPostLayer: WebGPU bloom / grain / vignette) and post-sync.ts

Files: `post/post-layer.tsx`, `post/post-engine.ts` (1520 lines), `post/shaders/*.wgsl` (not read), `post-sync.ts`, post-layer CSS in `styles/evangelion-themes.css` L896-959.

**(a)** Page-wide "photographed monitor" look for Modern and Mono only (never Original). Anything marked `data-bloom` glows. Mode `modern` = `{knee [.12,.6], chroma .15, gain 1.35, fringe .012}`, `mono` = `{knee [.38,.9], chroma 1, gain 1.1, fringe 0}`. Grain amount 0.04 @ 24 fps, 5 blur levels, up to 16 canvas quads. Props: `EvaPostLayer theme`; provider `EvaPostProvider{enabled, defaultEnabled, onEnabledChange}`; key `P` toggles; `?post=0|off` disables; cookie `eva-post`; `[data-bloom-cover]` lifts into fullscreen overlays; `[data-bloom-occlude]` / `.eu-topbar` occlude.

**(b)** Mounted elements: `.eu-post` (absolute, `overflow: clip`), `.eu-post-light` (canvas, `mix-blend-mode: screen`, z-index 60), `.eu-post-vignette` (fixed radial gradient, black alpha .026→.24 from 35% to 100%), `.eu-post-grain` (fixed, `inset -128px`, tiled 256px PNG baked once, `will-change: transform`). `data-ready` shows them; hidden in print. Bloom sources in engine: `[data-bloom], .eu-life-seg[data-lit="true"], .eu-prog-fill`; SVG shapes rasterised, canvases uploaded GPU-to-GPU, boxes contribute background/border.

**(c) Colour.** None of its own except neutral black vignette; it samples whatever the instruments paint (reads `getComputedStyle` for fills, opacity chain, border-radius).

**(d)** Modern vs Mono differ only by the `LOOK` constants (mono adds chroma 1 = grey bloom). Original: component CSS glow instead.

**(e)** **WebGPU** (via `vgpu`), WGSL shaders (prefilter, down-sample, combine, light, canvas-prefilter), half-res bloom; zero-GPU CSS vignette + grain layers. Falls back silently to no post on missing WebGPU/device loss.

**(f)** `vgpu` (WebGPU wrapper), `navigator.gpu`, `MutationObserver`, rAF; `post-sync.ts` coordinates canvases (hex-field, waveform, topo-map).

**(g) Porting: HIGH for bloom, LOW for vignette and grain.** Pure-CSS substitutes: vignette is already a CSS `radial-gradient` (reuse verbatim); grain can be a static tiled SVG `feTurbulence` data-URI (the one in emergency-hex) with `mix-blend-mode`; bloom approximated with `filter: drop-shadow`/`box-shadow` using `--eva-glow` on marked elements (which is exactly what Original does). Real bloom needs JS/WebGPU: make it an optional island.

---

## 19. Cross-cutting: reusable tokens and patterns

### 19.1 Tone vocabulary (one meaning, eight spellings)

| Meaning | Names used | Original colour | Modern | Mono |
|---|---|---|---|---|
| nominal / seated / lock / ok | mint, ok, lock, ok | `#5ee39b`/`#55f0b1`/`#5cf2b4` (three slightly different mints!) | meters: **gold** (`--fx-yellow`); charts `#6fcf97`; shell `--eu-mint` = grey `#9f9fa9`; sync lock `--fx-yellow-mid` | greys `#9c9c9c`/`#c4c4c4`/`#6f6f6f` |
| warning / drift / amber | amber, warn, drift, yellow | `#f08724` (UI), `#f2b01e` (sysmap), `#f5c82e`/`#ffd028` (topo), `#f8ee18` (countdown external) | `#d5b465`, `#e8c44a` | `#e9e9e9`, `#c8c8c8`, `#b4b4b4` |
| alarm / severed / out / breach | red, alert, fail, out, severed, breach | `#e31c18`, `#e3241b`, `#d6221a`, `#ff3b28`, `#ff2218`, `#e23a2b`, `#c8150c`... | `#e0361c`, `--fx-red-fill #7e1f10` | **white** `#fff`, fill `#8c8c8c`/`#cfcfcf` |
| second series / idle / info | blue, idle | `#4c96ff`, `#5a69c4`, `#9cc8f2`, `#1da8ff` | `#5a69c4` / `#8f9bdc` | `#7a7a7a`/`#b4b4b4` |
| neutral / off | grey, offline, off | `#8a8f99`, `#6b3a14` | `#71717b`, `#1f1f23` | `#5f5f5f`, `#1a1a1a` |

Observation: **Mono is not "desaturated Modern"**; it is a luminance ramp where alarm = brightest white (`--fx-red: #fff`) plus heavier stroke/border weight. Any component that encodes severity by colour must also encode it by weight/brightness in Mono (they do: sync strokes 1.3/1.5/1.8, alert readout 2px border, bar chart warn `#c8c8c8` / alert `#fff`).

Tone sets by component: gauge `mint|amber|red|grey`; area/bar/line series `amber|red|blue|mint|grey`; chart status `amber|red|mint`; topo `red|blue|yellow|amber|mint`; hex tile `red|amber|grey`; stat tile `default|ok|warn|alert`; status plate `neutral|ok|warn|alert`; sync state `lock|drift|out`; system map status `ok|warn|fail|offline|idle`, bar `ok|warn|severed`, verdict `approve|reject|pending`; flow `ok|breach`; countdown power `internal|external`; connectors `seated|severed`.

### 19.2 Sizes
Only gauges expose `sm|md|lg` (track 6/12/18, cells 6/12/18; FUI 4/8/14 hairline). Everything else is fixed or container-scaled (`cqw/cqh` in connectors and alert-flash; viewBox units in sync and system-map; `--fs` in system-map). Flow has `size md|lg` on stacks.

### 19.3 Hazard stripes
| Where | Angle / pitch | Colours |
|---|---|---|
| `.eu-alert-hazard` (`evangelion.css` L188) | -45deg 8/8 px | `--eu-alert` / `#060405` |
| `.eu-dialog-hazard` (L754) | -45deg 12/12 px | `--eu-alert` / `#060405` |
| hex-field bands | -62deg 13/12 px | `#eaa626` / `#47190d` |
| countdown power box `.eu-cd-stripes` | -48deg 10/10 px | `#ff2218` / `#050203` |
| connectors plate end `.eu-cb-hz` | -45deg .22cqw | `--cb-tab` / `--cb-plate` |
| FUI re-draw (all) | same angle, **1px line / 6-9px gap** | `--fx-red`, `--cd-col`, `--fx-yellow-mid`, `--fx-grey-mid` on transparent |
Pattern: `repeating-linear-gradient(<angle>, A 0 w, B w 2w)`; Modern/Mono always thin the stripe to a 1px hatch on transparent. Needs vars: angle, pitch, two colours.

### 19.4 Segment lamps
`.eu-life-seg` (level bars), `.eu-mtr-cell` (meter), `.eu-cd-lamp-bar` (countdown), `.eu-7seg-on/off`, flow cells `.eu-flow-cell`, connector bars. Contract: unlit = tint of the colour over the background (`color-mix(--mtr-c 12%, --eu-bg)` or a literal very dark red `#160a0a/#1a0808/#150909`); lit = solid. FUI: unlit = 1px outline `--fx-grey-dim`, lit = `color-mix(<tone> 38-45%, transparent)` + solid border; level-bar lit cells alternate blue / blue-lit by `:nth-child(odd)`.

### 19.5 Glow and the beat
- Glow (Original): literal `box-shadow/text-shadow/drop-shadow` per component in the component's own colour, plus `--eu-glow` / `--eu-alert-glow` on shells and frames. FUI: all none; replaced by post-layer bloom on `data-bloom` elements. A switch `[data-halation="off"]` kills CSS glow.
- Beat: `--eu-beat 500ms`, alarm blink periods are `1x`, `2x` or `4x` beat; hard stop at 3 flashes/s. Components with their own literal 500 ms/1 s that should read the beat: bar-chart `eu-bc-alarm`, line-chart `eu-lc-blink`, alert-flash `rate`.
- Stepped, never eased: `steps(1,end)` for blink, strike, flicker, sweep; ease-out only for entering/pressing (`--eu-ease-out`).

---

## 20. Recommended NEW CSS variables for the daisyUI themes

Existing in `vars.css`: `--eva-beat`, `--eva-ease-out`, `--eva-mint`, `--eva-alert`, `--eva-alert-lift`, `--eva-blue`, `--eva-glow`, `--eva-alert-glow`, `--eva-border`, `--eva-border-soft`, `--eva-muted`, `--eva-card-2` (modern/mono), `--eva-red-fill` (modern/mono), type faces, label metrics, `--eva-frame`. Note `--eva-card-2` and `--eva-red-fill` are **not defined for eva-original**; the components need them in all three.

Add to **each of the three theme blocks** (values: original / modern / mono):

**Data tones (replaces `--eu-mint`, `--ac-*`, `--mtr-*`, `--chart-*`, `--sm-*`, `--sy-*`, `--tm-*`, `--fx-yellow/-red/-blue/-grey`)**
- `--eva-tone-mint` `#5ee39b / #6fcf97 / #9c9c9c` (decide the shell "mint" separately from data mint; the reference has both)
- `--eva-tone-amber` `#f08724 / #d5b465 / #e9e9e9`
- `--eva-tone-yellow` `#f8ee18 / #e8c44a / #dcdcdc` (countdown external, topo yellow, warn)
- `--eva-tone-red` `#e31c18 / #e0361c / #ffffff`
- `--eva-tone-blue` `#4c96ff / #5a69c4 / #7a7a7a`
- `--eva-tone-grey` `#8a8f99 / #71717b / #5f5f5f`
- `--eva-tone-*-ink` (text on a filled tone): `#060405 / #09090b / #0a0a0a` (replaces `--sm-*-ink`, `--sy-out-ink`, `--hex-ink`, `--af-ink`)
- `--eva-tone-*-dim` (mid) and `--eva-tone-*-deep` ramps for amber, red, (`--fx-yellow-mid/-dim`, `--fx-frame-mid/-dim`): `--eva-amber-mid`, `--eva-amber-dim`, `--eva-red-fill` (exists), `--eva-red-deep` (`#6f0d08 / #7a2213 / #525252`; alert-flash rail, emergency gutter `#5e0905`)
- `--eva-blue-lit` (`#8f9bdc` / `#b4b4b4`)

**Surfaces and lines**
- `--eva-ground` (deepest black: `#060405 / #09090b / #0a0a0a`; replaces `--af-ground`, `--sm-ink`, `--fx-ink`, `--fx-plate`)
- `--eva-plate` (instrument glass: `#040807`, `#010302`, `#030203`, `#18181b`, `#171717`)
- `--eva-lamp-off` (unlit cell/segment: `#160a0a` / `#1f1f23` / `#1a1a1a`)
- `--eva-line`, `--eva-line-2` (hairlines, = `--eva-border-soft`/`--eva-border` in modern/mono; in original use primary @24%/50%, already there)
- `--eva-grid` (chart grid: primary @18% / white 8%)
- `--eva-radius-card`, `--eva-radius-chip` (0 / 0 / 0 for cards; 6px chips in FUI charts; 8px outline boxes in Original charts)

**Hazard**
- `--eva-hazard-a`, `--eva-hazard-b`, `--eva-hazard-angle` (-45deg), `--eva-hazard-pitch` (8px original, 7px FUI), `--eva-hazard-line` (`auto` original, `1px` FUI)

**Glow / bloom / effects**
- `--eva-bloom-near`, `--eva-bloom-far` (emergency tile `rgba(255,64,44,.7)/(255,52,34,.32)`; none in FUI)
- `--eva-glow-text` (text-shadow in Original; `none` in FUI)
- `--eva-strike` (the white flash: `#fff`)
- `--eva-vignette` alpha (0 original or CRT .3-.45; modern .24)
- `--eva-scanline` (`rgba(0,0,0,.08)`)
- `--eva-halation: 1|0` (maps `[data-halation="off"]`)
- `--eva-blur-soft` (flow viewport `.35px` original / 0)

**Beat**
- Keep `--eva-beat`; add `--eva-blink-rate` fallback for alert-flash default; document 3 Hz cap.

**Canvas / WebGL skins (read via `getComputedStyle`, like `--wf-*` already does)**
- waveform: `--wf-bg --wf-grid --wf-back --wf-main-1/2/3 --wf-offset --wf-offset-alert --wf-ref-1/2 --wf-rail --wf-scale --wf-font` (already variables; just define per theme or derive from tones)
- hex-field: `--eva-field-bg-0/1/2`, `--eva-field-wire-0..3`, `--eva-field-hot`, `--eva-field-mid`, `--eva-field-low`, `--eva-field-breach-hot/-mid/-low`, `--eva-field-bloom-op`, `--eva-field-bloom-br` (as full colours, not rgb triples), `--eva-field-wire-w`, `--eva-field-wire-a`, `--eva-field-grille`
- topo-map: `--eva-topo-bg --eva-topo-floor --eva-topo-line-low/-high/-major --eva-topo-grid-major/-tick --eva-topo-frame --eva-topo-heat-low/-mid/-high --eva-topo-stack-grid`, tones via `--eva-tone-*`, `carto` block (`bed-dark/-mid/-bright`, `line-micro/-primary/-index/-vein`, `glow`, `reg-tick`, `grain`)

**Component pass-through convention (keep, it works):** every instrument defines its local vars (`--af-*`, `--cb-*`, `--sm-*`, `--sy-*`, `--ac-*`, `--wf-*`, `--tm-*`, `--mtr-*`, `--eu-flow-*`, `--cd-*`) at its root with defaults of `var(--eva-*)` (not literals), and **no per-theme selector in the component CSS at all**. The three theme blocks then set the `--eva-*` tokens once. Only genuine structural differences (capsule connectors, hairline hazard, outlined cells, bar vs plate chart) stay as `[data-theme^="eva-"]:not([data-theme="eva-original"])` rules.

---

## 21. Hardcoded colours that will break theming (must be tokenised on port)

Reference file : offenders

- `styles/evangelion-hex-field.css`: **every** colour in the Original chrome is a literal (`#e06a26 #040807 #f08724 #eaa626 #47190d #3d0e0a #f49058 #ff9d4c #ff9a4a`, `rgba(240,135,36,..)`, `rgba(10,4,2,.62)`, `rgba(14,6,3,.56)`). `theme.tsx FIELD_SKIN` hex/rgba (and `"r, g, b"` triple strings).
- `styles/evangelion.css` countdown block: `#030203 #150909 #060203 #7c1c18 #1a0808 #ff2218 #050203 #4c1412 #f8ee18 #4c420c #ff281e #e81912 #ff7a14 #38f078`; hazard `#060405`, `#ff2218`; life-seg unlit `#160a0a`; `body:has(.eva-root) #060405/#f4e8dc/#f08724`.
- `styles/evangelion-emergency.css`: `--hex-*` defaults, `--emg-gutter #5e0905`, `--emg-bloom*` rgba, `#000` overlay and `::backdrop` (also in FUI), `#ff6a55 #ffb3a6 #ffe3dc`, `rgba(120,16,10,.6)`, scanline/vignette black alphas.
- `styles/evangelion-alert-flash.css`: literal re-definitions of the whole `--af-*` set for modern and mono (two full copies of hex); selector uses `[data-theme="modern"]` rather than `[data-fui]`.
- `styles/evangelion-connectors.css`: `--cb-*` Original hex (`#55f0b1 #c8150c #e8902f #c96f22 #d4180d #fb8d4a`), wrap bg `#000`, scrollbar `#7a3a12`, focus ring `#fff`, tab underline `#000`, latch `#fff`.
- `styles/evangelion-flow.css`: all `--eu-flow-*` Original hex/rgba, ground `#010302`, controls `#010302`, inset glows `rgba(110,255,170,..)`, `rgba(255,60,40,..)`, strike `#fff`.
- `styles/evangelion-system-map.css`: `--sm-*` hex, plus **non-variable** `#5a2a06`, `#2e2000`, `#ff5a3c`, `rgba(240,135,36,.32)`; mono failure block `#cfcfcf #fff #0a0a0a` as raw hex.
- `styles/evangelion-charts.css`: `--chart-amber/-red/-mint`, `--top/--low` gradient hexes per tone, glow `rgba(255,140,20,..) rgba(255,150,20,..) rgba(150,240,80,..) rgba(92,242,180,..) rgba(255,70,40,..) rgba(255,50,30,..)`, `#000`, `#2c1606`, `#fff` strike, Mono tone literals `#6f6f6f #474747 #c8c8c8 #fff`.
- `styles/evangelion-area-chart.css`: both modern and mono as literal blocks (`[data-theme]`, not `--fx-*`); `#120802` active range text.
- `styles/evangelion-waveform.css`: modern and mono literal blocks; `theme.tsx HARMONICS_SKIN` fallbacks.
- `styles/evangelion-meter.css`: Mono literal ramp `#9c9c9c #c8c8c8 #ffffff #4a4a4a`.
- `styles/evangelion-sync.css`: Original `--sy-*` hex/rgba; Mono block `#8a8a8a #5f5f5f #b4b4b4 #fff #0a0a0a`.
- `styles/evangelion-topo-map.css` + `topo-map.tsx`: `--tm-yellow #f5c82e`, hover `rgba(240,135,36,.14)` (stays Original-amber in every theme unless overridden), glass `rgba(6,8,6,.84) rgba(4,6,5,.72/.86/.9) rgba(24,24,28,.92) rgba(18,18,22,.9)`, callout tag ink `#060405`, all Modern/Mono hex (`#121215 #d5b465 #98a6f0 #6e7ee0 #e8c44a #e84125 #f4f4f5 #d4d4d4 #e5e5e5 #dcdcdc #121212`), `TOPO_SKIN` (about 60 hex strings), `--font-geist-sans` var.
- `styles/evangelion-themes.css` (shell level): `body:has(.eu-shell[data-fui]) background #09090b`, `#0a0a0a`, mono `--eu-blue #b4b4b4`, mono `rgba(242,242,242,.7)`, `.eu-post-vignette` black stops, `box-shadow rgba(0,0,0,.75)`.
- JS: `FIELD_SKIN`, `HARMONICS_SKIN`, `TOPO_SKIN`, `GRAIN_URL` data URI (grey, fine), `post-engine` `LOOK` constants (fine, not colour).

Also these structural traps:
1. **`[data-fui]` selectors** (`modern+mono`) exist in 12 files; porting must preserve "two themes share a rule, mono re-defines the tokens".
2. **Different spellings for "mint"** in the same theme (shell `--eu-mint` grey in modern vs data `#6fcf97` vs meters gold). Pick one rule: data mint is `--eva-tone-mint`; shell success is `--color-success`.
3. **Components that ignore `tone` in FUI** (emergency-hex `amber/grey`).
4. **`@property` registered colours/numbers** (connectors `--cb-fill/-edge/-core`, emergency `--emg-dark`): required for keyframe-driven colour interpolation; keep or replace with class toggling.
5. **`getComputedStyle` + Canvas** colour strings must be literal colours (no `var()`); `color-mix()` and `oklch()` work in current engines for `fillStyle` but not in all gradient/`rgba(${r,g,b})` string-building code (hex-field, post bloom triples).
6. **Re-reading vars**: only waveform re-reads CSS vars (every ~1 s); hex-field and topo-map must be told when `data-theme` changes (observe the attribute).
7. **Font swaps change geometry** (Geist is wider than Barlow Condensed): FUI shrinks type in the system map (x0.84), cd lamps (8px), hex-field headline (9px). Keep size tokens per theme.

---

## 22. Porting summary matrix

| Component | Renders with | JS required for | Porting | Notes |
|---|---|---|---|---|
| alert-flash | HTML/CSS (cq units, mask) | open/duration/Esc, 2 vars | Low | already tokenised `--af-*` |
| hex-field | HTML chrome + Canvas 2D | lattice, noise, ripples, skin | Medium | chrome literals to tokens |
| emergency-hex | SVG + CSS | none | Low | tone ignored in FUI |
| emergency | HTML + SVG + CSS (`@property`) | layout, seeded delays, dialog | Medium | uses `--eu-beat` |
| connectors | HTML (cqw) + SVG + CSS (`@property`) | data model, drag, state | Medium-High | paint is pure CSS |
| seven-seg / countdown | SVG + CSS | digit formatting | Low | chassis literals |
| waveform | HTML + Canvas 2D | drawing | Medium | already `--wf-*` driven |
| meter / progress / level-bars | HTML/CSS | `meterLevel`, cell counts | Low | native `<meter>`/`<progress>` |
| flow | React Flow (DOM+SVG) + CSS | pan/zoom/drag/edges | High | needs React Flow replacement |
| system-map | SVG + CSS | layout + rAF packets | Medium-High | `--sm-*` ready |
| topo-map | WebGL2 (three.js) + HTML HUD | everything map | High | optional island |
| area-chart | SVG | path math, hover | Low-Medium | `--ac-*` ready |
| bar-chart / line-chart | SVG + CSS | geometry, spike sequence | Medium | dual-reading CSS |
| sync stat-tile / status-plate | HTML/CSS | none | Low | |
| sync scope / plot / strips / block / model | SVG + rAF | model clock, path writes | Medium | `--sy-*` ready |
| post (bloom/grain/vignette) | WebGPU + CSS | bloom | High (bloom) / Low (vignette, grain) | optional; Original has none |

Pure CSS candidates: alert-flash look, emergency-hex, meters/progress/level-bars, countdown digits chassis, connector paint and sweep, stat tile/status plate, hazard bands, vignette, chart skins, hex-field chrome. Needs JS: canvas drawing (hex-field, waveform), WebGL (topo-map), React Flow, system-map layout/packets, sync model, emergency wall layout, bar-chart spike, bloom.
