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

# Local reference CSS against the compiled theme. No request to www.ff.bio.
pnpm check:styles

node scripts/popups.mjs --no-shots --out "$out/popups" | tee "$out/popups.txt"
[ "$(tail -n 1 "$out/popups.txt")" = 'popups: ok' ] || exit 1
# only check lines, step lines, the output directory and the verdict
other=$(grep -v -e '^ok ' -e '^step: ' -e '^popups: ok$' "$out/popups.txt" || true)
[ "$other" = "$out/popups" ] || { echo "popups printed: $other"; exit 1; }
# SKILL.md lists every gallery page
routes=$(sed -n "s/.*route: '\([a-z-]*\)'.*/\1/p" demo-app/app/pages.ts)
[ -n "$routes" ] || { echo 'no routes read from demo-app/app/pages.ts'; exit 1; }
for route in $routes; do
  grep -q "\`/$route\`" .claude/skills/verify-eva-ui/SKILL.md ||
    { echo "SKILL.md does not list the /$route page"; exit 1; }
done
node scripts/phone.mjs
if [ -n "$server" ]; then
  curl -fsS "http://127.0.0.1:$port/" >/dev/null || { echo 'the dev server that was running is gone'; exit 1; }
  echo 'ok   the dev server that was running is still up'
fi
echo "evidence in $out"
echo 'verify-eva-ui: ok'
