#!/bin/sh
# Proves eva-ui from a fresh checkout. See features/eva-ui.md.
set -eu
cd "$(dirname "$0")/../../.."
out=${YAGURA_EVIDENCE:-$(mktemp -d)}

pnpm install --frozen-lockfile
pnpm --dir demo-app test
pnpm --dir demo-app lint:types
node packages/eva-daisyui/scripts/check-contract.mjs

# A dev server of this checkout, as `pnpm start` leaves running. The browser
# scripts must work beside it and leave it alone.
log=$(mktemp)
port=$(node -e "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
(cd demo-app && exec node_modules/.bin/vite --host 127.0.0.1 --port "$port" --strictPort) >"$log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true; rm -f "$log"' EXIT
until curl -fsS "http://127.0.0.1:$port/" >/dev/null 2>&1; do
  if ! kill -0 "$server" 2>/dev/null; then
    # one you started earlier already holds the lock, which tests the same thing
    grep -q 'another Vite dev' "$log" || { cat "$log"; exit 1; }
    server=
    break
  fi
  sleep 1
done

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
if [ -n "$server" ]; then
  curl -fsS "http://127.0.0.1:$port/" >/dev/null || { echo 'the dev server that was running is gone'; exit 1; }
  echo 'ok   the dev server that was running is still up'
fi
echo "evidence in $out"
echo 'verify-eva-ui: ok'
