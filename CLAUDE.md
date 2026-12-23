# eva-ui

Port of EVA-UI (Evangelion component library, React/shadcn, MIT) to **Ember + Tailwind v4 + daisyUI v5**. pnpm workspace.

## Read first

- `PLAN.md`: **the single task list.** Tick items there and nowhere else.
- `docs/DESIGN-SYSTEM.md`: Eva tokens with values per theme, the Eva-to-daisyUI mapping, a styling cookbook. Read before writing any CSS.
- `docs/THEME-GUIDE.md`: what each theme (original, modern, mono) looks like, and the widget-by-widget map.
- `docs/COVERAGE.md`: daisyUI and Eva component matrix (a snapshot, not a task list).
- `docs/COMPONENT-DOCS.md`: how to add a component detail page. Run `pnpm docs:write` after changing a documented signature. `pnpm check:docs` fails for any public component, service, modifier or gallery specimen with no page.
- The API of each component is in `packages/<pkg>/docs/<slug>.md` (generated; not repeated here or in the READMEs).
- [eva-ui verification guide](.claude/skills/verify-eva-ui/SKILL.md)
- `docs/analysis/*`: exact source values (Original, Modern/Mono, instruments, daisyUI v5). Ground truth; look values up here, don't guess.
- `reference/evangelion-react/`: read-only copy of the MIT React source. Never edit.

## Layout

- `packages/eva-daisyui`: CSS only. `vars.css` (Eva tokens per theme), `themes.css` (daisyUI keys), `components.css` (Original + shared overrides), `modern.css` (Modern + Mono structure), `fonts.css`.
- `packages/eva-ember`: v2 addon. The `theme` service (`data-theme`, persistence, `?theme=`) and the `range-fill` modifier. Built by `pnpm install` and by the demo's scripts.
- `packages/eva-ember-post`: optional WebGPU bloom, grain and vignette (`EvaPostLayer`, the `eva-post` service). Nothing in `packages/` depends on it.
- `demo-app`: Vite Ember app, a gallery of every component in all three themes.
- Planned: `eva-ember-flow`, `eva-ember-topo`'s Topo Map (see `PLAN.md`).

## Commands

```sh
pnpm install                 # repo root, once
cd demo-app && pnpm start    # dev server (add --port 4300 to pin)
cd demo-app && pnpm build    # static build to demo-app/dist
pnpm check:styles            # repo root: reference CSS vs compiled theme, all three themes, 1440 and 390. No network.
pnpm check:contract          # repo root: validates the Eva-token to daisyUI mapping. Run after ANY edit in packages/eva-daisyui/src
pnpm screenshots button      # manual eye check vs the live page (docs/SCREENSHOTS.md). Not for an agent loop.
node scripts/popups.mjs      # repo root: popups and keyboard use (modal to input clear button) in all three themes (needs Chrome)
```

## Rules (non-negotiable)

1. **Eva's own variables are the design system** (`--eu-*`, `--fx-*`). **Invent no colour, variant, or hover state Eva doesn't define.** Hover exists on buttons only.
2. **daisyUI keys are defined by function**, not by matching hex. Slots Eva lacks (`secondary`, `accent`, `warning`) alias `primary` at the daisyUI level. `success` is `--eu-mint` (grey in Modern and Mono, as in Eva). Mapping tables: `docs/DESIGN-SYSTEM.md` §2-3.
3. **No literals in components.** Components read `--eu-*` or the `--color-*` keys. `--fx-*` is read only in `modern.css` (Modern/Mono structure). The only allowed hex are Eva's own hardcodes (listed in DESIGN-SYSTEM §4).
4. **No CDN, ever.** The target runs air-gapped. Fonts and every dependency come from npm and are bundled (`@fontsource`).
5. **Modern and Mono are structurally different from Original, not recoloured**: underline-only fields, selected = type colour, no glow, 1px hairlines, bare badges. Mono is Modern with grey tokens (alarm is white). Write the shared structure once in `modern.css` under `:is([data-theme="eva-modern"], [data-theme="eva-mono"])`.
6. **Match the reference styles, not your memory.** `pnpm check:styles` compares computed styles of `reference/evangelion-react/styles` with the compiled theme, in all three themes, at 1440 and at 390. It does not fetch ff.bio. Run it after a CSS change. `pnpm screenshots` is the manual eye check against the live page. Past mistakes came from assuming (tick vs square checkbox, blue "secondary" button, mono body font).
7. **Verify visually.** After CSS changes, look at the demo in the browser in all three themes (set `document.documentElement.dataset.theme`). Passing the contract check is not enough.

## daisyUI v5 mechanics that bite

- Our overrides live in `@layer utilities.eva`, imported **after** `@plugin "daisyui"`. It beats daisyUI's nested layers and loses to Tailwind utility classes.
- Some daisyUI properties sit outside its nested layers and can't be beaten from a sublayer: `.alert` border width/colour (drive via `--alert-border-color` + a local `--border`; `!important` only if unavoidable), `.join-item` borders (local `--border` on `.join`), `.kbd` shadow. Full list: `docs/analysis/daisyui-v5.md` §2.3.
- Setting a state variable (`--btn-bg`, `--input-color`) in our layer kills daisyUI's hover/active/checked rewrites of it. Re-declare those states yourself.
- daisyUI's range fill is a thumb box-shadow and can't be thinner than the thumb. We draw it on the track from `--eva-pct`, kept in sync by the `range-fill` modifier (`packages/eva-ember`).
- Never use `none` for a variable that is comma-combined into `box-shadow`; use `0 0 0 0 transparent`.

## Conventions

- Instrument components keep Eva's per-component local variables (`--af-*`, `--cb-*`, `--wf-*`, ...), with defaults pointing at `--eu-*` tokens, and no per-theme selectors except for genuine structure.
- Canvas / WebGL components resolve colours with `getComputedStyle` on their root and re-read on `data-theme` change.
- Scratch files go in the session scratchpad, not the repo. Don't commit build output or `.env.local`.
