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
grep -Eq '^# fail +0$' "$log"
grep -Fxq '# ok' "$log"
grep -Fxq 'progress: ok' "$log"
```

The render test checks six nodes, 90 cells, seven SVG links, two listings and the
stack names and banner tags. Expect Testem to report zero failures and the
existing progress check to print `progress: ok`.

## Ownership

- U144 owns breach updates and camera controls.
- U124 owns the Instruments examples, theme CSS, motion proof and visual oracle.
- U54 owns node dragging, selection, deletion, keyboard navigation and the Logic Flow item in `PLAN.md`.
