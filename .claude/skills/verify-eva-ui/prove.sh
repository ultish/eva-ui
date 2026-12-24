#!/bin/sh
# Proves eva-ui from a fresh checkout. See features/eva-ui.md.
#   prove.sh                     run what the change against the base branch affects
#   prove.sh --all               run every step in full
#   prove.sh --components a,b    run those components, ignoring the diff
#   prove.sh --base <ref>        diff against that ref instead of origin/main
# Install, the scope test, the gap tests, the awake tests, lint, types, the contract check, the gap
# check, the docs tests and the docs check always run. The plan, with the reason for
# every skipped step, is printed after install, before every other step; every step
# prints its time.
set -eu
cd "$(dirname "$0")/../../.."
out=${YAGURA_EVIDENCE:-$(mktemp -d)}
# A sleeping display stops headless Chrome drawing: on macOS hold it awake until
# this shell ends, however it ends. Its output is closed off from the caller's pipe.
if command -v caffeinate >/dev/null; then
  caffeinate -d -w $$ </dev/null >/dev/null 2>&1 &
fi

scope=
while [ $# -gt 0 ]; do
  case $1 in
    --all) scope="$scope --all" ;;
    --components) scope="$scope --components $2"; shift ;;
    --base) scope="$scope --base $2"; shift ;;
    *) echo "usage: prove.sh [--all | --components a,b] [--base <ref>]"; exit 2 ;;
  esac
  shift
done

timings=
step() { # step <label> <command...>: runs it and records how long it took
  label=$1; shift
  echo "== $label"
  t0=$(date +%s)
  "$@" || { echo "FAILED: $label after $(($(date +%s) - t0))s"; exit 1; }
  timings="$timings
  $label: $(($(date +%s) - t0))s"
}

step install pnpm install --frozen-lockfile
# the plan: what changed, what runs, what is skipped and why (on stderr); variables on stdout
# shellcheck disable=SC2086
plan=$(node scripts/scope.mjs --sh $scope) || exit 1
eval "$plan"
step 'scope test' node --test scripts/scope.test.mjs
step 'gap tests' node --test scripts/check-gaps.test.mjs
step 'awake tests' node --test scripts/awake.test.mjs

# the demo tests; TESTS_FILTER (a QUnit filter) limits them to some modules
if [ "$RUN_TESTS" = 1 ]; then
  export EVA_TEST_FILTER=$TESTS_FILTER
  step 'demo tests' pnpm --dir demo-app test
else
  echo "== skipped demo tests"
fi
step lint pnpm --dir demo-app lint
step types pnpm --dir demo-app lint:types
step contract node packages/eva-daisyui/scripts/check-contract.mjs
# every gap the style oracle records for the instruments has a reason in docs/COVERAGE.md, and the reverse
step gaps node scripts/check-gaps.mjs
# generated component docs are current and described (features/component-docs.md)
step 'docs tests' node --test scripts/docs.test.mjs
step docs node scripts/docs.mjs check

server=
if [ "$RUN_POPUPS" = 1 ]; then
  # A dev server of this checkout, as `pnpm start` leaves running. The popups
  # script must work beside it and leave it alone.
  log=$(mktemp)
  port=$(node -e "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
  (cd demo-app && exec node_modules/.bin/vite --host 127.0.0.1 --port "$port" --strictPort) >"$log" 2>&1 &
  server=$!
  trap 'kill "$server" 2>/dev/null || true; rm -f "$log"' EXIT
  until demo_html=$(curl -fsS "http://127.0.0.1:$port/" 2>/dev/null); do
    if ! kill -0 "$server" 2>/dev/null; then
      # one you started earlier already holds the lock, which tests the same thing
      grep -q 'another Vite dev' "$log" || { cat "$log"; exit 1; }
      server=
      break
    fi
    sleep 1
  done
  if [ -n "$server" ]; then
    printf '%s\n' "$demo_html" | grep -Fq '<title>DemoApp</title>' ||
      { echo 'the dev server did not return the demo index'; exit 1; }
  fi
fi

# Local reference CSS against the compiled theme. No request to www.ff.bio.
if [ "$RUN_STYLES" = 1 ]; then
  # shellcheck disable=SC2086
  step 'style check' pnpm check:styles $STYLES_ARGS
else
  echo "== skipped style check"
fi

popups() {
  # shellcheck disable=SC2086
  node scripts/popups.mjs $POPUPS_ARGS --no-shots --out "$out/popups" | tee "$out/popups.txt"
  [ "$(tail -n 1 "$out/popups.txt")" = 'popups: ok' ] || return 1
  # only check lines, step lines, the output directory and the verdict
  other=$(grep -v -e '^ok ' -e '^step: ' -e '^popups: ok$' -e 'the page reloaded under the check, checking it again$' -e '^     vite[ :]' "$out/popups.txt" || true)
  [ "$other" = "$out/popups" ] || { echo "popups printed: $other"; return 1; }
}
if [ "$RUN_POPUPS" = 1 ]; then step popups popups; else echo "== skipped popups"; fi
# hover and the open states popups.mjs does not drive; runs whenever popups does
if [ "$RUN_POPUPS" = 1 ]; then step states node scripts/states.mjs; else echo "== skipped states"; fi

# SKILL.md lists every gallery page
routes=$(sed -n "s/.*route: '\([a-z-]*\)'.*/\1/p" demo-app/app/pages.ts)
[ -n "$routes" ] || { echo 'no routes read from demo-app/app/pages.ts'; exit 1; }
for route in $routes; do
  grep -q "\`/$route\`" .claude/skills/verify-eva-ui/SKILL.md ||
    { echo "SKILL.md does not list the /$route page"; exit 1; }
done

if [ "$RUN_PHONE" = 1 ]; then
  # shellcheck disable=SC2086
  step phone node scripts/phone.mjs $PHONE_ARGS
else
  echo "== skipped phone width"
fi
if [ -n "$server" ]; then
  current_html=$(curl -fsS "http://127.0.0.1:$port/") &&
    [ "$current_html" = "$demo_html" ] && kill -0 "$server" ||
    { echo 'the dev server that was running no longer serves the demo index'; exit 1; }
  echo 'ok   the dev server that was running is still up'
fi
echo "step times:$timings"
echo "evidence in $out"
echo 'verify-eva-ui: ok'
