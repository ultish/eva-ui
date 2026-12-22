# Logic Flow interaction

Dragging, selection, deletion, keyboard and zoom on Logic Flow, as React Flow behaves on the live page.

## Driving it

Needs Chrome. Each script starts its own server on a free port and stops it.

```sh
set -eu
pnpm install --offline --frozen-lockfile
node scripts/flow-interaction.mjs
log="${YAGURA_EVIDENCE:-$(mktemp -d)}/flow-interaction.tap"
EVA_TEST_FILTER='flow interaction' pnpm --dir demo-app test >"$log" 2>&1 || { cat "$log"; exit 1; }
grep -E '^(not ok|# (pass|fail))' "$log"
grep -Eq '^# fail +0$' "$log"
grep -Fxq '# ok' "$log"
```

Expect exit status 0, `flow-interaction: ok` after one `ok` line per check (touch drag at 390x844 without page scroll; mouse drag at 1440; click, Meta-click (Control off a Mac), raised selection, a flip that selects nothing, Shift box, Backspace; zoom limits; Tab to off-screen focus with no frame scroll; Space-drag on the still example, which ignores the rest; accessibility attributes), then `# fail 0`.
