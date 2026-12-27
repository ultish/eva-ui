# Eva for Ember + daisyUI v5: plan and task list

**This is the single task list.** Tick items here and nowhere else.
Reference docs (not task lists): `docs/DESIGN-SYSTEM.md` (tokens, Eva-to-daisyUI mapping, cookbook), `docs/THEME-GUIDE.md` (per-theme rules, component map), `docs/COVERAGE.md` (daisyUI/Eva component matrix), `docs/analysis/*` (source analyses).

Port of EVA-UI (https://www.ff.bio/ui/evangelion/, MIT, React 19 / shadcn registry) to Ember. Read-only React source: `reference/evangelion-react/`.

## Constraints and decisions

- Ember + Tailwind v4 + daisyUI v5. **No CDN anywhere** (air-gapped): fonts via `@fontsource`, every dependency from npm.
- Full conversion: all 42 Eva components. Anything daisyUI lacks becomes an Ember addon.
- Your four addons (choices-ember, glide-data-grid-ember, floating-ember, milkdown-ember) appear in the demo, themed Eva.
- Eva's own variables (`--eu-*`, `--fx-*`) are the design system. daisyUI keys are defined **by function** from them (contract: `docs/DESIGN-SYSTEM.md`, enforced by `pnpm check:contract`). **Invent no colour Eva lacks.** Extra daisyUI slots alias `primary`. `success` = `--eu-mint` (grey in Modern/Mono).
- Match Eva everywhere: hover on buttons only; page font telop (Original) / Geist (Modern, Mono); bloom/grain/vignette live in the optional post package; Original's unused red/episode-bw/sound-only palettes are not shipped.
- Verify each component against the **live Eva page** in all three themes, not just the source CSS.

## Packages (pnpm workspace, `~/Developer/eva`)

| package | contents |
|---|---|
| `eva-daisyui` | CSS only: 3 themes, Eva tokens, bundled fonts, daisyUI overrides, addon integration CSS |
| `eva-ember` | light custom components + theme service + range-fill modifier |
| `eva-ember-flow` | Logic Flow (port on `@xyflow/system`) |
| `eva-ember-topo` | Topo Map (three.js) + System Map |
| `eva-ember-post` | optional WebGPU bloom/grain/vignette |
| `demo-app` | Vite Ember app showing everything, every theme |

---

## Phase 1: theme foundation (done)

- [x] Workspace, demo app (Vite Ember, Tailwind v4, daisyUI v5), bundled fonts
- [x] Source analyses (Original, Modern/Mono, instruments, daisyUI v5) and `THEME-GUIDE.md`
- [x] `vars.css`: Eva tokens verbatim for the 3 themes; `themes.css`: daisyUI keys by function; contract check script
- [x] Overrides for btn, badge, card, alert, input, textarea, select, checkbox, radio, toggle, range, progress, tab, table, tooltip, collapse, menu
- [x] Modern/Mono structural layer (`modern.css`): underline fields, bare badges, rail alerts, selected-as-type, frameless table, accordion bar, switch slab, slider, progress
- [x] Verified in browser: Original, Modern, Mono (gallery); compared with live Eva: button (Modern), checkbox (Original)
- [x] Pushed to GitHub (`ultish/eva-ui`, `main`)

## Phase 1b: finish and verify the daisyUI layer

- [x] Put these on the demo page: modal, dropdown, kbd, stat, navbar, divider, link, file-input, join, fieldset
- [x] Exercise popups in all 3 themes: modal open, dropdown open, tooltip on hover, select list
- [x] Compare each widget side by side with its **live Eva page** in all 3 themes and fix differences: toast (the last one)
- [x] The same for the form controls: button, toggle group, badge, checkbox, radio, switch, slider, progress, input, textarea, select (`scripts/controls.mjs` prints demo and live computed styles side by side)
- [x] Compared with live Eva and fixed: accordion, alert, alert dialog, card (base), collapsible, dialog, popover, table, tabs, tooltip
- [x] Original alert emergency: red/black hazard stripe rail (Modern/Mono: 1px hatch)
- [x] Original/Modern focus rings and keyboard states checked (2px ink / 1px accent); Mono follows Modern
- [x] Decide for daisyUI components Eva lacks (loading, skeleton, steps, timeline, breadcrumbs, avatar, indicator, status, rating, swap, filter, list, stack, drawer, dock, hero, ...): style from the guide's rules, or leave themed-by-colour only (decided: THEME-GUIDE D7)
- [x] Mono: confirm severity-by-weight rules on widgets that use red/alarm (alert, alert dialog, table badges, buttons, progress match live: alarm white, nominal grey)

## Phase 2: Eva widgets that need new classes or markup

CSS in `eva-daisyui`; Ember wrappers in `eva-ember` where behaviour is needed.

- [x] Toast (stack, slide-in, mint/emergency variants)
- [x] Popover positioning with floating-ember (styles for popover and Alert Dialog done: `.eva-popover`, `.modal-box.eva-emergency`)
- [x] Segmented control (`.eva-seg`)
- [x] Toggle Group (`btn` + `aria-pressed`, separate buttons with a 6px gap)
- [x] Card variants: episode, monolith (outlined numerals), chamber (clipped vote card): `.card.eva-card-*`
- [x] Accordion columns (`.eva-accordion`: number, kanji caption, chevron); Collapsible header (`.eva-collapsible`)
- [x] Hazard bar as a standalone utility (`.eva-hazard`); Japanese caption `.eva-jp`
- [x] Input group with clear button; field label pattern
- [x] Badge Eva aliases (`badge-nominal`, `badge-emergency`, `badge-monolith`)
- [x] Scaffold `eva-ember` v2 addon (shape of floating-ember); move `range-fill` modifier in; theme service (`data-theme`, persistence, `?theme=`)
- [ ] Sound effects (`sfx.ts` equivalent), optional

## Phase 3: theme your four addons (integration CSS + demo sections)

- [x] choices-ember: map `--choices-*` to Eva tokens; select list = Eva select content (`integrations/choices.css`)
- [x] floating-ember: tooltip/popover surfaces per the floating-surface spec (`integrations/floating.css`)
- [x] milkdown-ember: editor body, headings, code, selection (`integrations/milkdown.css`)
- [x] glide-data-grid-ember: canvas colours read from computed Eva tokens; re-read on theme change; header = Eva table header (`demo-app/app/components/eva-grid.gts`; move it to `eva-ember`)
- [x] Demo page sections for all four in all 3 themes

## Phase 4: instrument components (`eva-ember`), simplest first

For each: port markup/animation, local vars default to Eva tokens (no literals), verify against live page in 3 themes.

- [x] Alert Flash
- [x] Emergency Hex
- [x] Countdown (7-seg + chassis)
- [x] Meter, Level Bars (progress tones/sizes)
- [x] Stat Tile, Status Plate
- [x] Area Chart
- [x] Bar Chart, Line Chart
- [x] Hex Field (A.T. field; canvas skin from tokens, observe theme change)
- [x] Waveform (Harmonics)
- [x] Emergency (full-viewport takeover)
- [x] Scope, Phase Plot, Offset Strips, Sync Block (+ sync model: `SyncModel`, `syncPreset`)
- [x] Connectors

## Phase 5: heavy components

- [x] System Map (`eva-ember-topo`: `EvaSystemMap`, `SystemMapCascade`, `systemMapTriad` / `Kubernetes` / `Fleet` / `Fail`)
- [x] Topo Map (`eva-ember-topo`: `EvaTopoMap`, three.js from npm, skin from `--tms-*` tokens, fullscreen dialog)
- [x] Logic Flow (`eva-ember-flow`, port on `@xyflow/system`)

## Phase 6: finish

- [x] `eva-ember-post` (WebGPU bloom/grain/vignette; halation off in Mono; "Post FX" switch in the demo)
- [x] Demo app: one page per component group, theme switcher with `?theme=`, all four of your addons
- [x] Ember tests for components; contract check in CI (`.github/workflows/ci.yml`; `check:styles` stays a macOS run)
- [x] The `/eva-ui/` subpath check (`scripts/pages-check.mjs`) runs on every pull request, and the Pages workflow runs it on the build before uploading it
- [x] Accessibility pass (keyboard, focus, reduced motion): `scripts/a11y.mjs`, `scripts/reduced-motion.mjs`, `docs/COVERAGE.md` §I
- [x] READMEs, licence notices (Eva is MIT; credit it)
- [ ] Publish setup: public npm, from `.github/workflows/release.yml` on a `v*` tag. 0.0.1 of all five was published by hand. Open: add the trusted publisher of each package on npmjs.com. Owner: the developer
- [x] Bundle size check (Shippori Mincho kanji chunks): `docs/BUNDLE-SIZE.md`

## Housekeeping

- [x] Check scripts give the same answer on a loaded machine: `post.mjs` and `phone.mjs` page loads are bounded by their deadline only; `popups.mjs` reads the pressed scale after the transition ends
- [x] Clean-clone check: `git clone`, `pnpm install`, `pnpm start` in `demo-app`, `pnpm test`
- [ ] Create a yagura project on the `eva-ui` environment, run `yagura env doctor eva-ui`. Open: the project and environment are in use; the developer has to confirm and close this
- [ ] Fill the `publish` answer in the `eva-ui` yagura environment once packages are ready (and add any internal npm mirror as a value). Owner: the developer
- [ ] Decide whether to keep `reference/` in the repo (licence notice) or move it out. Owner: the developer
- [ ] Stop the demo dev server left running on port 4300 when done reviewing. Owner: the developer
