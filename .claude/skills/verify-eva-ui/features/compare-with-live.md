# Compare a component

The default check renders the local reference CSS beside the compiled theme. The live page is a manual eye check.

## Sub-features

- `styles-local` computed styles of the reference CSS and the compiled theme, including keyboard focus and reduced motion, for the components in `fixtures/style/parts.mjs`.
- `shots` manual screenshots of the demo and the live page, desktop and 390px touch.
- `styles` manual computed styles, keyboard focus outline and reduced-motion behaviour, part by part, against the live page.
- `fonts` every font family the demo section uses has loaded (the manual screenshot run).
- `offline` the demo requests nothing from another host (the manual screenshot run).

## How to get to it (user POV)

- Local check: nothing to open. `pnpm check:styles` builds a throwaway page from `fixtures/style/parts.mjs`.
- Demo: the component's section on its gallery page.
- Live: `https://www.ff.bio/ui/evangelion/components/<name>` with `?theme=original|modern|mono`.

## Driving the local style check

Preconditions: Chrome. No network.

```sh
pnpm check:styles
pnpm check:styles button
pnpm check:styles button --update
pnpm check:styles sync-block offset-strips
pnpm check:styles phase-plot scope
pnpm check:styles topo-map
pnpm check:styles system-map
node scripts/check-gaps.mjs
```

- Ends with `styles: ok` and exit status 0. It exits 1 when a computed value differs from `fixtures/style/oracle/<component>.json`.
- It exits 1 with `no oracle` until you run `--update` for a new component.
- Three headless Chromes run at once, one per theme, each with two iframes (reference CSS and compiled demo CSS). `--serial` (or `EVA_SERIAL=1`) runs one browser at a time and takes well over twice as long. Themes `eva-original`, `eva-modern`, `eva-mono`, viewports 1440 and 390 with touch. Focus comes from real Tab presses. Reduced motion is emulated, and the resting read is pinned to `prefers-reduced-motion: no-preference`.
- `--update` rewrites the oracle and prints each gap in background colour and image, `color`, top border colour and width, radius, type (with `line-height`), padding, sizes (`min-height`, box height, and a part's `width`, `height` or `min-width`), `display`, opacity, shadow, focus, transform, `cursor`, `white-space`, row and column gap, `user-select`, touch action and tap highlight, press scale, transition and reduced motion. A gap is a difference to explain. The check itself fails only when a later run drifts from the committed oracle.
- Covered now: `button`, `badge`, the form controls, and `alert`, `hazard`, `progress`, `tooltip`, `toast`, `dialog`, `alert-dialog`, `popover`, `dropdown`, `tabs`, `accordion`, `collapsible`, `card`, `table`, `stat`, `kbd`, `navbar`, `link`, `divider`, `toggle-group` (`docs/COVERAGE.md` §G), and the instruments `alert-flash`, `emergency-hex`, `emergency`, `countdown`, `connectors`, `sync-block`, `offset-strips`, `scope`, `phase-plot`, `topo-map`, `flow`, and the static parts of `meter`, `level-bars`, `stat-tile`, `status-plate`, `hex-field`, `waveform` (the two canvases are read by box only, their drawing is `scripts/canvases.mjs`), and the static parts of `area-chart`, `bar-chart`, `line-chart`, and `system-map` (§H; `node scripts/check-gaps.mjs` fails when a gap those oracles hold has no row there, or a row's gap is gone). The whole run takes about two and a quarter minutes with 52 components (131s and 137s measured; mouse press and reduced motion dominate, and a loaded machine takes longer). The script stops itself after a limit that it prints first, `step: time limit <n>s`: 180s plus 18s for each selected component, three times that with `--serial` (52 components: 1116s, serial 3348s; one: 198s, serial 594s). `--deadline <seconds>` replaces it. `node --test scripts/style-limit.test.mjs` ends `fail 0` and holds these numbers, without Chrome. It prints nothing new for long stretches, so do not stop it early. `yagura evidence run` stops a command at 300s by default, which holds a parallel run on a quiet machine; give it `--timeout 1500` (`--timeout 3000` with `--serial`) so that a loaded one can finish. Naming components (`pnpm check:styles topo-map`) takes seconds. Parts with no counterpart in the reference are frozen, not compared, and the gaps left are listed with reasons in `docs/COVERAGE.md` §F. Add a component by appending to `fixtures/style/parts.mjs` (the class names have to appear in that file, or daisyUI omits the component CSS), then `--update`.
- Before `compare` it prints one `time <phase>` line each for reading styles, Tab focus, mouse press, mouse hover and reduced motion: `total` is the sum over the six theme and width runs (themes run side by side), `longest run` the slowest single run. The presses run in a second tab whose pages hold only the components with press parts, so a press costs the same however many other components are selected. `settle()` must not wait on scroll-driven animations (they never finish, and each wait cost the full 1s cap).
- The reference page loads `evangelion-connectors.css`, which also holds Eva's phone and touch rules for tables, segmented controls and tabs, so those parts are read with them.
- Both sides use the demo's bundled `@fontsource` faces. The reference variables are bound in `fixtures/style/reference-fonts.css`. A computed family name is what is compared. The loaded-face check stays in `pnpm screenshots`.

Button matches the reference on colour, padding, border, type, shadow, focus and reduced motion (`transitionDuration` `0s` on both). Two differences are frozen in the oracle:

- Resting transition: the reference `.eu-btn` animates `transform` for `0.1s`. The demo animates `scale` plus filter, background, colour and border.
- `userSelect`: the reference computes `auto`, the demo `none` (daisyUI's).

Badge differs only in `rowGap` and `columnGap`: `normal` in the reference, `8px` in the demo (daisyUI's). `docs/COVERAGE.md` §F has the reason.

The form parts also read pseudo-elements, the range's shadow-tree track and thumb (through DevTools), fixed box sizes, and `scale` while the mouse holds a pressable part (`press`, `pressReduced`).

The sync fixtures read a two-column plot grid at 1440px and a one-column grid with an 18px row gap at 390px. The standalone strips are 716px wide in the desktop pass and 342px wide in the compact pass. Both passes record the paint of the threshold edges, paired history strokes, and NOW tick and label. The [rendering tests](eva-ui.md) check the geometry and clip bindings in the Ember component.

The Phase Plot oracle reads the captions, channel labels, leads and endpoints in lock, drift and out, the limit band and edge, the axis, ticks and scale numbers. `pnpm check:styles phase-plot scope` checks both standalone instruments and ends `styles: ok`; `node --test scripts/check-gaps.test.mjs` ends `fail 0` and holds that a missing or stale Phase Plot or Scope row is rejected.

The Topo Map oracle reads the matrix, flat datum, zone labels and layer legend at both widths in all three themes. The matrix fixture includes the pinned callout and right-edge ruler. The flat fixture includes the canvas box over which WebGL draws the level grid and frame. The legend fixture reads the panel and an item, swatch and label in each swatch tone. The status fixture reads the load status line. Further specimens read the header strip and badges, the readout panel, footer, fallback and the fullscreen dialog with its backdrop. The zones fixture reads a label in each of the five tones; the [rendering tests](eva-ui.md) read the zone tint itself. After updating the oracle, run `node scripts/check-gaps.mjs`. It ends with `gaps: ok` when every emitted gap has a reason in §H of `docs/COVERAGE.md` and every row still matches a gap.

### The check ends after its verdict

Run it alone: it edits the button oracle, puts it back, and shares the style build directory.

```sh
node --test scripts/check-styles.test.mjs
git diff --exit-code -- fixtures/style/oracle/button.json
```

- Ends with `pass 8`, `fail 0` and exit status 0, in under two minutes. Output is piped.
- With every font response held back 300ms (`scripts/slow-fonts.mjs`), the six static parts still end `styles: ok`: each theme waits for its own fonts before anything is read. `FONT_DELAY=<ms>` changes the delay, and `node --import ./scripts/slow-fonts.mjs scripts/check-styles.mjs` runs the whole check that way.
- In the default and `--serial` modes, three runs of `button` each end with `styles: ok` as the last line and exit 0 within 10 seconds of it, and so does one run with a live child process left open.
- `button` prints `step: time limit 198s`, and `594s` with `--serial`. With `--deadline 0.5` it exits 1 with `check-styles: deadline of 0.5s passed during step: <step>`.
- With that child open, a drifted oracle still prints `styles: failed` with its differences and exits 1, and `--update` writes the oracle back byte for byte and exits 0.

### Static gauges, Hex Field and Waveform

The six static fixtures pass, their gaps are documented, and moving the Hex Field plate in the compiled CSS fails in every theme and width. The block edits `packages/eva-daisyui/src/instruments.css` and restores it on exit, so run it alone.

```sh
set -eu
out=${YAGURA_EVIDENCE:-$(mktemp -d)}
six='meter level-bars stat-tile status-plate hex-field waveform'
css=packages/eva-daisyui/src/instruments.css
pnpm check:styles $six | tee "$out/six.log"
test "$(tail -n 1 "$out/six.log")" = 'styles: ok'
node scripts/check-gaps.mjs
cp "$css" "$out/instruments.css.orig"
trap 'cp "$out/instruments.css.orig" "$css"' EXIT
test "$(grep -c 'bottom: 9%;' "$css")" = 1
sed 's/bottom: 9%;/bottom: 50%;/' "$out/instruments.css.orig" >"$css"
if pnpm check:styles hex-field >"$out/mutated.log" 2>&1; then echo 'the mutation passed'; exit 1; fi
cat "$out/mutated.log"
for theme in original modern mono; do
  for width in 1440 390; do
    grep -q "^hex-field eva-$theme $width plate-outer demo bottom\$" "$out/mutated.log"
  done
done
cp "$out/instruments.css.orig" "$css"
pnpm check:styles hex-field | tee "$out/restored.log"
test "$(tail -n 1 "$out/restored.log")" = 'styles: ok'
git diff --exit-code -- "$css"
```

- Ends with `styles: ok` and exit status 0. `gaps: ok` is printed on the way. `mutated.log` holds `styles: failed` with a `hex-field eva-<theme> <width> plate-outer demo bottom` line for all six theme and width pairs.

### Area, Bar and Line charts

The three chart fixtures pass, their gaps are documented, and one drifted rule per chart fails in every theme and width. The block edits `packages/eva-daisyui/src/charts.css` and restores it on exit, so run it alone.

```sh
set -eu
out=${YAGURA_EVIDENCE:-$(mktemp -d)}
charts='area-chart bar-chart line-chart'
css=packages/eva-daisyui/src/charts.css
pnpm check:styles $charts | tee "$out/charts.log"
test "$(tail -n 1 "$out/charts.log")" = 'styles: ok'
node scripts/check-gaps.mjs
cp "$css" "$out/charts.css.orig"
trap 'cp "$out/charts.css.orig" "$css"' EXIT
for rule in 'gap: 18px;' 'stroke-dasharray: 0 10;' 'stroke-width: 1.6;'; do
  test "$(grep -c "$rule" "$css")" = 1
done
sed -e 's/gap: 18px;/gap: 19px;/' -e 's/stroke-dasharray: 0 10;/stroke-dasharray: 0 11;/' \
  -e 's/stroke-width: 1.6;/stroke-width: 1.7;/' "$out/charts.css.orig" >"$css"
# one component a run: the failure list stops after 40 lines
for drift in 'area-chart legend columnGap' 'bar-chart guide strokeDasharray' 'line-chart col strokeWidth'; do
  set -- $drift
  if pnpm check:styles "$1" >"$out/$1-mutated.log" 2>&1; then echo "the $1 mutation passed"; exit 1; fi
  for theme in original modern mono; do
    for width in 1440 390; do
      grep -q "^$1 eva-$theme $width $2 demo $3\$" "$out/$1-mutated.log"
    done
  done
done
cp "$out/charts.css.orig" "$css"
pnpm check:styles $charts | tee "$out/charts-restored.log"
test "$(tail -n 1 "$out/charts-restored.log")" = 'styles: ok'
git diff --exit-code -- "$css"
```

- Ends with `styles: ok` and exit status 0. `gaps: ok` is printed on the way. Each `<chart>-mutated.log` holds `styles: failed` with its drifted line for all six theme and width pairs.
- A chart fixture is one specimen card per state with many marked elements, not one card per part: about 190 separate cards made the page reload at 390px pass puppeteer's 30s limit.

### System Map

The fixture passes, its gaps are documented, and one drifted rule fails in every theme and width. The block edits `packages/eva-daisyui/src/system-map.css` and restores it on exit, so run it alone.

```sh
set -eu
out=${YAGURA_EVIDENCE:-$(mktemp -d)}
css=packages/eva-daisyui/src/system-map.css
pnpm check:styles system-map | tee "$out/sysmap.log"
test "$(tail -n 1 "$out/sysmap.log")" = 'styles: ok'
node scripts/check-gaps.mjs
cp "$css" "$out/system-map.css.orig"
trap 'cp "$out/system-map.css.orig" "$css"' EXIT
test "$(grep -c 'overflow-x: auto;' "$css")" = 1
sed 's/overflow-x: auto;/overflow-x: scroll;/' "$out/system-map.css.orig" >"$css"
if pnpm check:styles system-map >"$out/sysmap-mutated.log" 2>&1; then echo 'the mutation passed'; exit 1; fi
for theme in original modern mono; do
  for width in 1440 390; do
    grep -q "^system-map eva-$theme $width root-triad demo overflowX\$" "$out/sysmap-mutated.log"
  done
done
cp "$out/system-map.css.orig" "$css"
pnpm check:styles system-map | tee "$out/sysmap-restored.log"
test "$(tail -n 1 "$out/sysmap-restored.log")" = 'styles: ok'
git diff --exit-code -- "$css"
```

- Ends with `styles: ok` and exit status 0. `gaps: ok` is printed on the way. `sysmap-mutated.log` holds `styles: failed` with a `root-triad demo overflowX` line for all six theme and width pairs.
- A part with `states` in `parts.mjs` is also read while the mouse is over it (`hover`) and while Tab has focused it (`focused`), on a descendant shape.

### Logic Flow

Run the Flow comparison and regenerate the oracle with the same browser.

```sh
set -eu
out=${YAGURA_EVIDENCE:-$(mktemp -d)}
pnpm check:styles flow --update >"$out/flow-update.log" 2>&1 ||
  { cat "$out/flow-update.log"; exit 1; }
test "$(tail -n 1 "$out/flow-update.log")" = 'styles: ok'
git diff --exit-code -- fixtures/style/oracle/flow.json
pnpm check:styles flow >"$out/flow-styles.log" 2>&1 ||
  { cat "$out/flow-styles.log"; exit 1; }
cat "$out/flow-styles.log"
test "$(tail -n 1 "$out/flow-styles.log")" = 'styles: ok'
node scripts/check-gaps.mjs >"$out/flow-gaps.log"
cat "$out/flow-gaps.log"
grep -q '^gaps: ok ' "$out/flow-gaps.log"
```

The fixture waits for finite motion to finish before it reads the breached
cell. Its settled paint differs from the white strike frame. It compares
both cell states, the stack frame and tag rule, three weights of each edge
state, listing paint and timing, and the controls. The gap validator checks
that each Flow property difference has a reason in `docs/COVERAGE.md` §H and
that each documented property still differs.

## Driving the manual live comparison

Preconditions: Chrome and network access to `www.ff.bio`. This is for a person looking. Leave it out of `prove.sh` and out of an agent loop.

```sh
DIR="${YAGURA_EVIDENCE:-$(mktemp -d)}"
pnpm screenshots button --out "$DIR"
```

- Ends with `screenshots: ok` and exit status 0. It exits 1 if a part's selector matches nothing on either side, a demo font never loads, or the demo requests another host.
- `$DIR/button/styles.txt` has one `## <theme> <width> <part>` section per theme, width (1440, 390) and part. `!` marks a line where live and demo differ.
- `## <theme> 390 media` must say `pointer:coarse=true max-width:600px=true` for both sides, or the touch pass tested nothing.

For `area-chart`, `bar-chart` and `line-chart`, `$DIR/<name>/cards.txt` compares every card, not only the first match of each part. Each section heading gives `differences=<n>`; explain every `!` line. These are the expected ones. A count or a line that does not fit this table is a difference to look into.

| chart | theme | `differences` at 1440 | at 390 | expected lines |
|---|---|---|---|---|
| area | original | 0 | 0 | none |
| area | modern, mono | 3 | 0 | card0 title block, title and description 336px wide, live 329 (text width) |
| bar | original | 5 | 5 | li margin |
| bar | modern, mono | 16 | 8 | li margin, status chips, JP title |
| line | original | 0 | 0 | none |
| line | modern, mono | 5 | 48 | 1440: status chips. 390: chip wrap |

- **li margin:** live has a `margin` of `4px 0px 0px` on the second `li` of the last bar card's `.eu-chart-tags`, so that card and its tags are 4px taller and the chip sits 4px lower. The margin comes from the live docs page's own stylesheet, not the component.
- **status chips:** each text run in a chip is up to about 2px wider or narrower on the demo, so the chips' `box` and the status list's `margin-left` shift by a few pixels.
- **JP title:** the first bar card's `.eu-ac-jp` starts 4px later on the demo (text width of the title before it).
- **chip wrap (visible):** on the line chart at 390px in Modern and Mono, the Link monitor card's two status chips wrap onto two lines on the demo and stay on one line live. The demo card is 509px tall, live 481, and everything below the chips sits 28px lower. Live has only 0.5px spare on that line.

In the text-width cases the computed font size, weight and letter-spacing match and only widths differ. The likely cause is that the demo bundles `@fontsource` Geist Sans and the live site ships its own Geist build (not proved by swapping the font).

For `hex-field` and `waveform`, run both comparisons and then the canvas check:

```sh
DIR="${YAGURA_EVIDENCE:-$(mktemp -d)}"
pnpm screenshots hex-field --out "$DIR" && pnpm screenshots waveform --out "$DIR" && node scripts/canvases.mjs --out "$DIR"
```

It ends with `canvases: ok` and exit status 0. It checks, in all three themes, that at 390px both components are as tall as live when given live's width; that the Original glow equals live's loaded without `?post=0`; that both canvases move, hold still under reduced motion, and repaint on a theme change without a reload; and that `styles.txt` has no `!` line other than these:

- `fontFamily`: fallback names differ; the nameplate is live's `mincho`, the demo's Shippori Mincho.
- `width`: the demo column is wider at 390px, and bundled Geist sets some text a few px wider or narrower.
- `boxShadow` on `.eu-atf` in Original: live is loaded with `?post=0`, which drops the glow.
- `height` at 390 on `.eu-atf`, `.eu-atf-stage` (the stage keeps its aspect ratio in a wider column) and the Original `.eu-wf` card (live's header wraps in its narrower column).

In Modern and Mono the Waveform card's title is about 4px wider with bundled Geist, so at exactly live's width the demo's readout wraps under the title while live has under 3px to spare; `canvases.mjs` gives the demo card those 4px.

These components have their parts built in (the `PARTS` table in `scripts/screenshots.mjs`): `button`, `area-chart`, `bar-chart`, `line-chart`, `hex-field`, `waveform`, `connectors`, `meter`, `level-bars`, `phase-plot`, `scope`, `offset-strips`, `sync-block`, `system-map`, `topo-map`, `stat-tile` and `status-plate`. Flow also has an entry for settled cells and edges, stack frames and tags, listings, and the gallery controls. For any other component, name one pair of selectors:

```sh
pnpm screenshots badge --out "$DIR" --live '.eu-badge' --demo '.badge'
```

`--demo` is searched inside the component's demo section, `--live` inside the live page. Without them you get screenshots and font checks but no `styles.txt`.

## Dialog timing and button motion

```sh
node scripts/motion.mjs
```

Ends with `motion: ok` and exit status 0, in about 90s. In all three themes it prints one `ok` line for how long `dialog` and `alert-dialog` animate on opening and closing (live: 140ms; `none` under reduced motion), and for the transition and press (held width over rest width, so `transform` and `scale` both count) of the primary, emergency and disabled buttons, at rest and held. The press must equal live: 0.970 for enabled buttons, with or without reduced motion. Under reduced motion the transition must equal live too. Without it the demo keeps its own colour ease, which live does not have.

## Emergency takeover

The takeover shows nothing until it is raised, so it has its own script:

```sh
DIR="${YAGURA_EVIDENCE:-$(mktemp -d)}"
node scripts/emergency.mjs --out "$DIR"
```

- Ends with `emergency: ok` and exit status 0.
- For all three themes at 1440px and 390px touch it raises each of the three live triggers on both sides and compares every part's computed style (strobe lit and dark), the tile layout and ignition delays, and reduced motion. On the demo it also checks that Tab stays on ACKNOWLEDGE, and that Escape and ACKNOWLEDGE (click or tap) close it, unlock scrolling and return focus to the trigger.
- `$DIR/emergency/styles.txt` lists every check; `!` lines are differences. Expected differences are not listed: ACKNOWLEDGE's noise, shadow and (outside reduced motion) transition, and dock text boxes within 8px in Modern and Mono. `<theme>-<width>-<demo|live>-<lit|dark>.png` are the open takeover.

## Gotchas

- A `!` line is not a failure by itself. Decide whether it is a defect.
- A `note: <theme> <demo|live> page is laid out <n>px wide, not 390px: it overflows` line means that side's `-390` shots and `390` styles are of an `<n>px` layout, zoomed out, even though `390 media` still says `max-width:600px=true`. Do not take them as true 390px. It does not fail the run.
- For `dialog`, `alert-dialog`, `popover` and `tooltip`, look at the `-open` shots. The script fails if the mouse does not reach the trigger, but it does not check that the component opened.
- Live pages are loaded with `?post=0` (no bloom, grain or vignette).
- Sizes differ when the two pages use different label text; compare height, padding and type before width.
- Some live entries are under `/blocks/`, and some demo components (`menu`) have no live page.

For `connectors`, `pnpm screenshots connectors --out "$DIR"` ends with `screenshots: ok`. The wall is sized in `cqw`, so every size differs in proportion to the column width (live 716px, demo 976px at 1440; 302/324px against 342px at 390). The only `!` lines are those widths and heights, the sizes and `boxShadow`/`lineHeight`/`letterSpacing` that scale with them, and `fontFamily` fallback names and `fontWeight` 460 against 400 on the section's inherited body text. Any `!` on a colour, `opacity`, `border*`, `backgroundColor` or `focus` line is a defect.
