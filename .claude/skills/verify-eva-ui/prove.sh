#!/bin/sh
# Proves eva-ui from a fresh checkout. See features/eva-ui.md.
set -eu
cd "$(dirname "$0")/../../.."
out=${YAGURA_EVIDENCE:-$(mktemp -d)}

pnpm install --frozen-lockfile
pnpm --dir demo-app test
pnpm --dir demo-app lint:types
node packages/eva-daisyui/scripts/check-contract.mjs

pnpm screenshots button --out "$out"
for theme in eva-original eva-modern eva-mono; do
  for shot in demo live demo-390 live-390; do
    test -s "$out/button/$theme-$shot.png" || { echo "missing $theme-$shot.png"; exit 1; }
  done
done
count() {
  found=$(grep -c "$1" "$out/button/styles.txt" || true)
  [ "$found" -eq "$2" ] || { echo "styles.txt: $found lines match '$1', expected $2"; exit 1; }
}
# 3 themes x 2 widths x 6 button parts
count '^## eva-[a-z]* [0-9]* \(primary\|secondary\|nominal\|emergency\|monolith\|disabled\)$' 36
count '^[ !] height: live=.*px | demo=.*px$' 36
count '^[ !] focus: live=.*| demo=' 36
count '^[ !] reducedMotion: live=.*| demo=' 36
count 'demo=pointer:coarse=true max-width:600px=true$' 3

node scripts/popups.mjs --out "$out/popups"
echo "evidence in $out"
echo 'verify-eva-ui: ok'
