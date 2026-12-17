#!/bin/sh
# Proves that `pnpm screenshots` decides pass or fail by itself, without the
# live site: it passes with www.ff.bio unresolvable, then fails on a broken style.
set -eu
cd "$(dirname "$0")/../../.."
out=${YAGURA_EVIDENCE:-$(mktemp -d)}
tmp=$(mktemp -d)
css=packages/eva-daisyui/src/components.css
cp "$css" "$tmp/components.css"
trap 'cp "$tmp/components.css" "$css"; rm -rf "$tmp"' EXIT
trap 'exit 1' INT TERM

chrome=${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}
printf '#!/bin/sh\nexec "%s" "--host-resolver-rules=MAP www.ff.bio ~NOTFOUND" "$@"\n' "$chrome" >"$tmp/chrome"
chmod +x "$tmp/chrome"
export CHROME_PATH="$tmp/chrome"

pnpm screenshots button --out "$out/clean" >"$tmp/clean.log" 2>&1 ||
  { cat "$tmp/clean.log"; echo 'verdict: the unchanged button did not pass'; exit 1; }
echo 'ok   button passes without the live site'

printf '\n@layer utilities.eva { .btn { letter-spacing: 7px !important; } }\n' >>"$css"
code=0
pnpm screenshots button --out "$out/broken" >"$tmp/broken.log" 2>&1 || code=$?
cat "$tmp/broken.log"
[ "$code" -eq 1 ] || { echo "verdict: broken style exited $code, expected 1"; exit 1; }
grep -q '^! .*letterSpacing: .*demo=7px$' "$tmp/broken.log" ||
  { echo 'verdict: the broken letter-spacing is not reported'; exit 1; }
other=$(grep '^! ' "$tmp/broken.log" | grep -v -e 'letterSpacing: ' -e ' width: ' || true)
[ -z "$other" ] || { echo "verdict: unrelated differences reported: $other"; exit 1; }
echo 'ok   a broken style fails and prints only its differences'
echo 'verdict: ok'
