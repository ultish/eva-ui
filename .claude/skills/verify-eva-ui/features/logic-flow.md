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
grep -Eq '^# pass +4$' "$log"
grep -Eq '^# fail +0$' "$log"
grep -Fxq '# ok' "$log"
grep -Fxq 'progress: ok' "$log"
```

The render test checks six nodes, 90 cells, seven SVG links, two listings and the
stack names, address tags and banner letters. In each theme, the geometry test
reads the SVG endpoints in screen coordinates and compares them with the named
cell rows, labels and listing ports. It checks the midpoint of the two strokes
for the double link. Each endpoint must be within one CSS pixel of its anchor.

Expect four passing tests and `progress: ok`. The rendering tests import
`demo-app/tests/integration/flow-layout.css` for their layout.

## Ownership

- U144 owns breach updates and camera controls.
- U124 owns the Instruments examples, theme CSS, motion proof and visual oracle.
- U54 owns node dragging, selection, deletion, keyboard navigation and the Logic Flow item in `PLAN.md`.
