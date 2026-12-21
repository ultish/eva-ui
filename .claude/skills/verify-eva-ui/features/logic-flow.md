# Logic Flow

The standalone Ember rendering test imports `EvaFlow` and `EVA_FLOW_SAMPLE` from
`eva-ember-flow`. It mounts the sample in QUnit without an Instruments page.

Install with the frozen workspace lockfile. Run the focused test in Chrome through
Testem, which chooses a free port and stops the server when it finishes.

```sh
set -eu
pnpm install --frozen-lockfile
log="${YAGURA_EVIDENCE:-$(mktemp -d)}/logic-flow.tap"
EVA_TEST_FILTER='Integration | Component | flow' pnpm --dir demo-app test >"$log" 2>&1 ||
  { cat "$log"; exit 1; }
cat "$log"
grep -Eq '^ok .*flow.*the sample graph draws its six nodes, 90 cells and seven links' "$log"
for theme in eva-original eva-modern eva-mono; do
  grep -Eq "^ok .*flow.*all seven SVG links meet their named endpoints in $theme$" "$log"
done
for name in \
  'cell clicks report breaches without bubbling to node selection' \
  'both tracks edge breaches while listing lines keep their identity' \
  'either tracks edge breaches while listing lines keep their identity' \
  'background pan and zoom change the camera before FIT restores it'; do
  grep -Eq "^ok .*flow.*$name$" "$log"
done
grep -Eq '^# pass +8$' "$log"
grep -Eq '^# fail +0$' "$log"
grep -Fxq '# ok' "$log"
grep -Fxq 'progress: ok' "$log"
grep -F -- '- [ ] Logic Flow (' PLAN.md
! grep -Eq '^- \[x\] Logic Flow \(' PLAN.md
```

The render test checks six nodes, 90 cells, seven SVG links, two listings and the
stack names, address tags and banner letters. In each theme, the geometry test
reads the SVG endpoints in screen coordinates and compares them with the named
cell rows, labels and listing ports. It checks the midpoint of the two strokes
for the double link. Each endpoint must be within one CSS pixel of its anchor.

The control tests bind `@breached` and feed the ids from `@onBreachedChange`
back into the component. Clicking a flippable cell updates its switch and
leaves the node unselected. Ordinary node clicks still bubble. For
`@edgeBreach="both"` an edge requires two breached endpoints. With
`@edgeBreach="either"` one endpoint is enough. Adding a listing port id
breaches its listing while preserving the existing line elements. Clearing the
ids restores Q-prog and leaves the fixed trace listing breached.

The camera test drags the background 45 pixels right and 25 pixels down at
the fitted scale. Zoom In multiplies the scale by 1.2 and Zoom Out reverses
the step. After zooming in again, FIT restores the initial translation and
scale. The test also uses the camera returned by `@onInit` to fit DMA alone.
DMA must be centered in the frame, and the reported zoom must match the
rendered scale.

Expect eight passing tests, `progress: ok`, and the unchecked Logic Flow entry
in `PLAN.md`. The test layout comes from
`demo-app/tests/integration/flow-layout.css`.

## Instruments

Run the focused gallery acceptance tests from the built demo in Testem.

```sh
set -eu
pnpm install --offline --frozen-lockfile
log="${YAGURA_EVIDENCE:-$(mktemp -d)}/logic-flow-gallery.tap"
EVA_TEST_FILTER='Acceptance | flow' pnpm --dir demo-app test >"$log" 2>&1 ||
  { cat "$log"; exit 1; }
cat "$log"
grep -Eq '^# pass +6$' "$log"
grep -Eq '^# fail +0$' "$log"
grep -Fxq 'progress: ok' "$log"
```

Expect six passing tests. They open Instruments and check the two examples,
cell clicks, the KRsys intrusion, listing identity, PURGE, and FIT.

## Ownership

- U124 owns the Instruments examples, theme CSS, motion proof and visual oracle.
- U54 owns node dragging, selection, deletion, keyboard navigation and the Logic Flow item in `PLAN.md`.
