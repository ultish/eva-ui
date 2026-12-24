# eva-ui as a whole

A fresh checkout installs, passes its tests, lint, types and token contract, matches the committed style oracle, and its popups work from the mouse and the keyboard.

## Sub-features

- `build-and-tests` install, demo tests, `pnpm --dir demo-app lint` (JavaScript, CSS, templates, formatting, types), `pnpm lint:types`, contract check.
- `styles` `pnpm check:styles`: reference CSS against the compiled theme. See [compare-with-live.md](compare-with-live.md).
- `popups-keyboard` popups open by mouse and keyboard, without gallery screenshots.
- `states` `node scripts/states.mjs`: hover on buttons, connector bars, System Map slabs and core, Logic Flow controls, Topo Map view and fullscreen buttons and markers, chart plots (tooltip) and Hex Fields (glow under the pointer), and the open accordion, collapsible, emergency takeover and Topo Map fullscreen, in all three themes. It ends `states: ok`.
- `phone` no demo page is wider than a 390px touch screen.
- `serial` the three browser scripts run the themes in parallel; `--serial` runs them one at a time (see below).

- `awake` on macOS `prove.sh` holds the display awake until it ends ([SKILL.md](../SKILL.md), "Keep the display awake").
- `fresh-clone` a new clone installs from the lockfile, serves the demo with `pnpm start` and passes `pnpm test`.

## Driving a fresh clone

It clones `HEAD`, so commit first, and installs with an empty pnpm store.

```sh
sh .claude/skills/verify-eva-ui/ci.sh clone
```

Expect `ok` lines for the removed `demo-app/.github` and the two ticked PLAN.md entries, `pnpm install --frozen-lockfile`, `pnpm start serves the demo`, the test counts with `# skip  0` and `# fail  0`, `ok   pnpm test`, then `ci clone: ok` and exit 0.

## How to get to it (user POV)

- Open the demo (`SKILL.md`, Launch) and go to Actions for the buttons.

## Driving it with prove.sh

Preconditions: Chrome. No access to `www.ff.bio`. No server needs to be running, and one that is running is left alone. The script holds its own extra dev server up while popups run, to prove that.

```sh
sh .claude/skills/verify-eva-ui/prove.sh
```

Expect, in order, and exit status 0:

- the awake tests (`node --test scripts/awake.test.mjs`) report `fail 0`;
- the demo tests report `# fail  0` and end `# ok`;
  They include `Acceptance | touch behaviour`, which fails when a pressable control on a demo page (connector bars and `.btn` among them) loses `touch-action: manipulation` or the transparent tap highlight;
- `progress: ok`, the last line of the demo tests: `scripts/progress.mjs` measures the track, fill and grey of the daisyUI progress bars from screenshot pixels in all three themes, one `ok` line each;
- `pnpm --dir demo-app lint` exits 0: no line from it reports a problem, under any of its five `[lint:*]` prefixes;
- `contract: ok (…)`;
- `gaps: ok (…)`, from `scripts/check-gaps.mjs`;
- `docs: ok`, after the docs check's tests. Any `no page yet:` line is a failure ([component-docs.md](component-docs.md));
- `styles: ok`;
- `popups: ok`, after the check lines described in [popups-and-keyboard.md](popups-and-keyboard.md). prove.sh passes `--no-shots`, so there are no gallery PNGs;
- `states: ok`, after one `ok` line for each hover and open check in each theme (prove.sh runs it whenever it runs popups);
- `phone: ok`, after one `ok` line for each page in each theme;
- `ok   the dev server that was running is still up` (absent if a server you started earlier already held vite's lock);
- `verify-eva-ui: ok`.

Step times depend heavily on load: on a busy machine the style check alone takes minutes, and popups can fail with a puppeteer `Navigation timeout`, or a 20s wait for `html[data-theme=…]` (then run popups alone with `--serial`, below). Give `yagura evidence run` `--timeout 1500`, as SKILL.md says. prove.sh passes only when popups prints `popups: ok` last, so a step that throws (a puppeteer `Navigation timeout`, say) fails it.

The style oracle is `fixtures/style/oracle/*.json`, already in the repo. prove.sh writes the popups log to `$YAGURA_EVIDENCE` (or a new temporary directory, printed at the end).

## Scoping: run only what the change affects

`prove.sh` diffs the working tree against the base (`git merge-base HEAD origin/main`) and runs only the Chrome steps the change affects. Install, the scope test, the gap check's tests (`scripts/check-gaps.test.mjs`), the awake tests (`scripts/awake.test.mjs`), lint, types, the contract check, the gap check (`scripts/check-gaps.mjs`), the docs check's tests (`scripts/docs.test.mjs`) and the docs check (`scripts/docs.mjs check`) always run. After install, and before every other step, it prints the plan: each changed file and where it was attributed (the list stops at the first file that makes everything run, which is named on the `everything runs:` line), then `RUN` or `SKIP` for demo tests, style check, popups and phone, with the reason. Each step prints its time, and the last lines list them.

```sh
sh .claude/skills/verify-eva-ui/prove.sh                      # what the diff affects
sh .claude/skills/verify-eva-ui/prove.sh --all                # every step in full: use before you hand off, and after any doubt
sh .claude/skills/verify-eva-ui/prove.sh --components select,tooltip   # name them, ignore the diff
sh .claude/skills/verify-eva-ui/prove.sh --base origin/other  # diff against another ref
node scripts/scope.mjs                                        # only print the plan (JSON; --sh for shell variables)
```

How a change is attributed (`scripts/scope.mjs`, tested by `node --test scripts/scope.test.mjs`):

- A changed rule in `components.css` or `modern.css` goes to every component whose fixture markup (`fixtures/style/parts.mjs`) uses a class in the rule's selector. A rule with no such class (`:root`, `[data-theme]`, `@keyframes`, a class no fixture uses) is not attributable: everything runs. Whitespace and comment changes select nothing.
- `vars.css`, `themes.css`, every other stylesheet, `parts.mjs`, `scripts/`, `testem.cjs`, `prove.sh`, app components, lockfile or any file not listed here: everything runs.
- An oracle file runs its component. A gallery page template runs its page and the components on it. A demo test file runs only its own modules. Docs run nothing.
- No change against the base also runs everything.
- A scoped demo test run keeps the modules that look at every component (gallery, touch, fonts), plus the modules that name the component as a string or `data-component`.

Run each step alone, by hand, for names:

| step | alone | names |
|---|---|---|
| demo tests | `EVA_TEST_FILTER='/^(?:Acceptance \| popups)/i' pnpm --dir demo-app test` | a QUnit filter (module name prefix) |
| style check | `pnpm check:styles select tooltip` | component names (`pnpm check:styles` lists them) |
| popups | `node scripts/popups.mjs select modal` | a step (`modal tooltip dropdown select widgets editor`) or a component that has one (`dialog tooltip dropdown select alert-dialog popover toast choices input markdown-editor`) |
| phone width | `node scripts/phone.mjs forms actions` | a page (`index actions forms feedback data navigation instruments`) or a component on one |

For the sync instruments, run the gallery, rendering and model tests together:

```sh
EVA_TEST_FILTER='/^(?:Acceptance \| instruments|Integration \| sync|Unit \| sync model)/i' pnpm --dir demo-app test
```

Expect `# fail  0`, `# ok` and `progress: ok`. The gallery test drives Scenario in Sync Block and Offset Strips. The rendering tests share a model between the two, switch Original, Modern and Mono in place, and check that an explicit offset change redraws the history once under reduced motion. They also check that changes to scenario and spread move the rendered NOW point within and across a 50ms sample boundary. At 716px and 342px they read both threshold edges in each row and sample each history stroke's computed clip region on either side of both edges. The NOW tick matches the earlier time ticks in all three themes.

For Topo Map, run the browser tests for the local elevation matrix, the flat datum ruler, the draped zones the stacked layers and the loaded surfaces:

```sh
EVA_TEST_FILTER='Integration | Component | topo map' pnpm --dir demo-app test
```

Expect `# fail  0`, `# ok`, and `progress: ok`. The matrix's Northeast High and Southwest Low callouts report +0.25, -0.25 at 1,400M and -0.25, +0.25 at -200M. The ruler spans those two elevations. The flat datum test checks the marker-derived range, the default range, and the explicit range override.

The geographic placement tests (`topo map geo placement`) check that lat/lng markers report the plane position they were computed from, at the centre and off it, and that lat/lng spikes and zones (polygon points, km radius) draw where the same plane-space ones do. The gallery tests (`topo map geo gallery`) drive the "Region map": choosing a region changes terrain and overlays, each toggle removes only its own content, covered coordinates recentre it, and invalid or uncovered ones show an alert, keep the map and request no tile. `node scripts/popups.mjs widgets` works the selector (by its accessible name), every toggle and the form with real key presses in all three themes, ending `popups: ok`.

The zone tests read the drawn pixels. A polygon, a circle and a stepped radial tint the terrain inside their own outline and nowhere else. `@showZones` and `@showLabels` are switched separately: labels off keeps the tint, zones off removes both. A changed zone moves its tint and its label, a peak lifts the label, and an orbit moves it. The red tone is red in Original and Modern and grey in Mono. The gallery's "Draped zones" map shows POLYGON, CIRCLE and RADIAL. Leaving the gallery must request no more frames and delete every WebGL buffer, program and zone texture, with every context lost.

The layer tests also read pixels. A heatmap, contours and a grid stack in that order below the top of the STACK view (ELV 24°; 3D with layers is ELV 26°), and the legend lists them top first. Hiding one removes its colour and its legend line, `@showLabels` off removes the legend only, and hiding all of them restores the single-surface framing. Replacing the layers leaves the count of live WebGL buffers and programs unchanged, and leaving deletes them all. The gallery's "Stacked layers" map shows INDEX GRID, ISOLINES and THERMAL with STACK pressed.

The surface tests decode generated grayscale, Terrarium and Mapbox images to known elevations, stitch tiles by row and column, check `@onSurfaceLoad` and `@onSurfaceError`, hold images back to prove a superseded or removed load calls nothing, and load the gallery's "Heightmap surface", "Geo surface" and "Stitched tiles" maps in all three themes with every request on the page's own origin.

A scoped style check does not read the other components' oracle files, so a change that breaks another component's style is not seen. That is the price of scoping; `--all` reads everything. Use `--all` when the change touches theme variables or shared code (the plan already does), when a scoped run is green but the page looks wrong, and before the last hand-off.

For the canvas instruments that pause offscreen (Topo Map, the shared canvas loop through Waveform, and System Map), run the batched visibility tests. One observer callback carries several entries and the newest decides:

```sh
EVA_TEST_FILTER='Integration | visibility batch' pnpm --dir demo-app test
```

Expect `# tests 7`, `# fail  0`, `# ok` and `progress: ok`.

## Parallel themes and `--serial`

`pnpm check:styles`, `node scripts/popups.mjs` and `node scripts/phone.mjs` run the three themes at once, one headless Chrome each; the checks inside a theme stay in order. Each prints its result lines in theme order, so the pass/fail lines are the same however the themes ran. Only the `step:` lines interleave.

On a loaded machine, where three Chromes make timing-based checks flaky, run the themes one at a time. The style check gives a serial run a longer limit by itself ([compare-with-live.md](compare-with-live.md)):

```sh
pnpm check:styles --serial
node scripts/popups.mjs --no-shots --serial
node scripts/phone.mjs --serial
EVA_SERIAL=1 sh .claude/skills/verify-eva-ui/prove.sh   # the same for every script prove.sh runs
```

Proof: `node scripts/themes-parallel.mjs phone popups` runs each script by default and with `--serial`, then expects exit 0 from both, a peak of 3 Chrome browsers by default and 1 with `--serial`, and identical result lines. It ends `themes-parallel: ok`. It takes about as long as both modes together, about four minutes. It also accepts `check-styles`, but that one prints `time <phase>` lines that differ between the modes, so the proof reports its lines as different.

## Gotchas

- The demo tests check structure, computed styles and loaded fonts in headless Chrome. They do not compare with the live site and cannot use `:hover` or the select picker. Parts in a browser shadow tree, such as a progress fill, are measured from pixels by `scripts/progress.mjs`.
- `WARN components.css: literal #0000` above `contract: ok` is expected.
- `pnpm install` builds the four addons (`eva-ember`, `eva-ember-flow`, `eva-ember-topo`, `eva-ember-post`); after editing one's source, build it again before a browser check.

## Logic Flow package and harness

Run this check from the repository root. The frozen install and Rollup build
must exit zero. Both `lint:types` commands must pass, and the last command
must print the ticked Logic Flow entry.

```sh
set -eu
pnpm install --frozen-lockfile
pnpm --filter eva-ember-flow build
pnpm --filter eva-ember-flow lint:types
pnpm --dir demo-app lint:types
grep -F -- '- [x] Logic Flow (' PLAN.md
```

The [standalone Logic Flow harness](logic-flow.md) covers the exported sample
and its link geometry. That page lists the behavior, gallery and node interaction
checks and their owners.

## Every browser script ends itself

Every script in `scripts/` that launches Chrome ends a passing run with an explicit exit, from the write callback of its last output, so piped output is complete and a helper Chrome leaves behind cannot keep it alive. The drives are `exits.sh` ([component-docs.md](component-docs.md), "A passing run exits at once"): `pages-check` in [pages.md](pages.md), `progress` and `flow-motion` (passing and failing) in [logic-flow.md](logic-flow.md), `first-visit`, `bundle-size` and `fresh-app` in [packages.md](packages.md). Together:

```sh
sh .claude/skills/verify-eva-ui/exits.sh all
```

Expect exit 0, one `10s after the last line:` line per run, and `exits: ok` last. Needs Chrome and the npm registry. `screenshots.mjs`, `controls.mjs`, `canvases.mjs`, `emergency.mjs` and `motion.mjs` load the live page and are not driven: read their last lines.

The other scripts that need only this checkout (about 10 minutes, set by `reduced-motion.mjs`, which runs beside the others; 566 s measured at a load average of 4 to 14):

```sh
sh <<'EOF'
pnpm install --offline --frozen-lockfile >/dev/null || exit 1
exits=.claude/skills/verify-eva-ui/exits.sh
logs=$(mktemp -d)
pnpm --dir demo-app build >"$logs/build" 2>&1 || { cat "$logs/build"; exit 1; }
one() {
  name=$1; shift
  if sh $exits 0 "$name: ok" node scripts/$name.mjs "$@" >"$logs/$name" 2>&1; then r=pass; else r=FAIL; fi
  echo "$r $(grep '^== ' "$logs/$name" | tail -n 1)"
  [ $r = pass ] || { tail -n 30 "$logs/$name"; : >"$logs/failed"; }
}
one reduced-motion &
slow=$!
one flow-interaction
one phone
one post
one states
one theme-switcher --out "$logs/shots"
one a11y
one class-names --out "$logs/class-names-shots"
one docs-nav --out "$logs/docs-nav-shots"
one docs-width --out "$logs/docs-width-shots"
wait $slow
test ! -e "$logs/failed" && echo 'rest: ok'
EOF
```

Expect exit 0, a `pass` line for each of the ten scripts, and `rest: ok` last.
