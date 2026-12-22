#!/bin/sh
# Proves that scripts/a11y.mjs notices a missing focus rule: in a throwaway copy
# of HEAD it removes Original's ring, then expects the check to fail on it.
#   sh scripts/a11y-mutation.sh
dir=$(mktemp -d) || exit 2
git archive HEAD | tar -x -C "$dir" || exit 2
cd "$dir" || exit 2
pnpm install --offline --frozen-lockfile >/dev/null || exit 2
rule=':focus-visible { outline: 2px solid var(--eu-ink); outline-offset: 2px; }'
css=packages/eva-daisyui/src/components.css
grep -qF "    $rule" "$css" || { echo "the rule to remove is not in $css"; exit 2; }
grep -vxF "    $rule" "$css" >"$css.cut" && mv "$css.cut" "$css"
out=$(node scripts/a11y.mjs navigation)
status=$?
printf '%s\n' "$out" | grep -v '^step' | head -20
echo "a11y.mjs without the rule exited $status"
[ "$status" -eq 1 ] && printf '%s\n' "$out" | grep -q '^FAIL eva-original .*ring is'
