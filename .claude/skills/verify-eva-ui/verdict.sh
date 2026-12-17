#!/bin/sh
# Proves that `pnpm screenshots` decides pass or fail by itself, without the
# live site: it passes with www.ff.bio unresolvable, then fails on a broken style.
set -eu
cd "$(dirname "$0")/../../.."
out=${YAGURA_EVIDENCE:-$(mktemp -d)}
tmp=$(mktemp -d)
css=packages/eva-daisyui/src/components.css
charts=packages/eva-daisyui/src/charts.css
cp "$css" "$tmp/components.css"
cp "$charts" "$tmp/charts.css"
trap 'cp "$tmp/components.css" "$css"; cp "$tmp/charts.css" "$charts"; rm -rf "$tmp"' EXIT
trap 'exit 1' INT TERM

chrome=${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}
printf '#!/bin/sh\nexec "%s" "--host-resolver-rules=MAP www.ff.bio ~NOTFOUND" "$@"\n' "$chrome" >"$tmp/chrome"
chmod +x "$tmp/chrome"
export CHROME_PATH="$tmp/chrome"

pnpm screenshots button --out "$out/clean" >"$tmp/clean.log" 2>&1 ||
  { cat "$tmp/clean.log"; echo 'verdict: the unchanged button did not pass'; exit 1; }
echo 'ok   button passes without the live site'

# every gallery component has saved live values (or a saved "no live page")
missing=
for name in $(grep -rhoE '<Specimen[[:space:]]+@name="[a-z0-9-]+"|^[[:space:]]+@name="[a-z0-9-]+"' demo-app/app | sed 's/.*@name="//; s/"$//' | sort -u); do
  [ -s "baselines/$name/live.json" ] || missing="$missing $name"
done
[ -z "$missing" ] || { echo "verdict: no saved live values for:$missing"; exit 1; }
echo 'ok   every gallery component has saved live values'
pnpm screenshots badge --out "$out/badge" >"$tmp/badge.log" 2>&1 ||
  { cat "$tmp/badge.log"; echo 'verdict: badge did not pass without the live site'; exit 1; }
echo 'ok   badge, with no built-in parts, passes without the live site'

# a part that is the same element as another still gets its focus ring
pnpm screenshots topo-map --out "$out/topo" >"$tmp/topo.log" 2>&1 ||
  { cat "$tmp/topo.log"; echo 'verdict: topo-map did not pass'; exit 1; }
rings=$(grep -A40 '^## eva-[a-z]* [0-9]* \.eu-tm-view-btn\[aria-pressed="true"\]$' "$out/topo/topo-map/styles.txt" | grep 'focus: live=' || true)
[ -n "$rings" ] || { echo 'verdict: no focus lines for the pressed view button'; exit 1; }
! echo "$rings" | grep -q 'not reachable' ||
  { echo "verdict: the pressed view button was given no focus ring: $rings"; exit 1; }
echo 'ok   the pressed view button has its focus ring measured'

# a blinking part reads the same whatever phase the blink is in: this one is
# stopped in its dim half, so a read of it where it stands is wrong every time
printf '\n@media (prefers-reduced-motion: no-preference) { @layer utilities.eva { .eu-lc-alarm span { animation-delay: -750ms !important; animation-play-state: paused !important; } } }\n' >>"$charts"
pnpm screenshots line-chart --out "$out/blink" >"$tmp/blink.log" 2>&1 ||
  { cat "$tmp/blink.log"; echo 'verdict: line-chart failed with its alarm in the dim half'; exit 1; }
! grep -q 'alarm | opacity' "$tmp/blink.log" &&
  ! grep -q '^[!~] opacity: live=1 | demo=0.25' "$out/blink/line-chart/styles.txt" ||
  { echo 'verdict: the blinking alarm was read mid-blink'; exit 1; }
cp "$tmp/charts.css" "$charts"
echo 'ok   a blinking part is read at a fixed time'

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
