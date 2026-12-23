#!/bin/sh
# Drives .github/workflows/ci.yml from a throwaway clone of HEAD. See features/ci.md.
#   ci.sh pass     every step's own command exits 0
#   ci.sh pages    both workflows' subpath check passes, and fails on a root-absolute asset
#   ci.sh breaks   each check's command exits non-zero when its check fails
#   ci.sh nogpu    the demo tests pass with Chrome denied the GPU, as on the runner
#   ci.sh grey     progress.mjs allows 1 per channel on Original's translucent grey, no more
#   ci.sh spikes   the Spikes toggle test fails when the switch does nothing, with and without the GPU
#   ci.sh block    the demo tests outlast a 60 s busy main thread; a crash or a hang still fails
#   ci.sh clone    a fresh clone installs, serves with `pnpm start` and passes `pnpm test`
set -eu
mode=${1:?usage: ci.sh pass|pages|breaks|clone|nogpu|grey|spikes|block}
root=$(cd "$(dirname "$0")/../../.." && pwd)
tmp=$(mktemp -d)
server=
chrome=
cleanup() {
  [ -z "$server" ] || kill -- "-$server" 2>/dev/null || true
  [ -z "$chrome" ] || { pkill -9 -f "$chrome" || true; rm -rf "$chrome"; }
  rm -rf "$tmp"
}
trap cleanup EXIT
fail() { echo "FAIL $*"; exit 1; }

git clone -q "$root" "$tmp/repo"
cd "$tmp/repo"
wf=.github/workflows/ci.yml

# the command of the workflow step with this name, so the drive cannot drift from CI
step() {
  cmd=$(awk -v want="- name: $1" '
    index($0, want) && substr($0, index($0, want)) == want { found = 1; next }
    found && $1 == "run:" { sub(/^ *run: */, ""); print; exit }
  ' "$wf")
  [ -n "$cmd" ] || fail "$wf has no step '$1' with a run line"
  printf '%s' "$cmd"
}

install() {
  # an empty store: nothing from earlier installs on this machine
  pnpm install --frozen-lockfile --store-dir "$tmp/store" >"$tmp/install.log" 2>&1 ||
    { cat "$tmp/install.log"; fail 'pnpm install --frozen-lockfile'; }
  echo 'ok   pnpm install --frozen-lockfile'
}

CHECKS='Lint|Types|Token contract|Gap check|Docs check|Demo tests|Build for Pages|Subpath check'

case $mode in
pass)
  [ -f "$wf" ] || fail "no $wf"
  [ ! -e demo-app/.github ] || fail 'demo-app/.github is still there'
  grep -Eq '^  pull_request:' "$wf" || fail 'no pull_request trigger'
  grep -Eq '^    branches: \[main\]' "$wf" || fail 'no push trigger for main'
  grep -q 'pnpm/action-setup' "$wf" || fail 'pnpm is not set up'
  ! grep -Eq '^ +version:' "$wf" || fail 'a pnpm version is pinned beside packageManager'
  echo 'ok   one root workflow, on pull requests and main, pnpm from packageManager'
  c=$(step Install); sh -ec "$c" >"$tmp/out" 2>&1 || { cat "$tmp/out"; fail "$c"; }
  echo "ok   Install: $c"
  IFS='|'; for name in $CHECKS; do
    unset IFS
    c=$(step "$name")
    sh -ec "$c" >"$tmp/out" 2>&1 || { tail -60 "$tmp/out"; fail "$name: $c"; }
    echo "ok   $name: $c"
  done
  echo 'ci pass: ok'
  ;;
pages)
  # the line number of the first line matching $2 inside job $1 of $wf
  in_job() {
    awk -v head="  $1:" -v want="$2" '
      $0 == head { job = 1; next }
      job && /^  [^ #]/ { job = 0 }
      job && index($0, want) { print NR; exit }
    ' "$wf"
  }
  [ -n "$(in_job pages '- name: Subpath check')" ] || fail "$wf has no job 'pages' with a 'Subpath check' step"
  [ -z "$(in_job ci 'pages')" ] || fail "$wf: the 'ci' job builds or checks Pages too"
  echo "ok   $wf runs the subpath check in a job of its own"
  wf=.github/workflows/pages.yml
  built=$(in_job build '- name: Build')
  checked=$(in_job build '- name: Subpath check')
  uploaded=$(in_job build 'actions/upload-pages-artifact')
  [ -n "$built" ] && [ -n "$checked" ] && [ -n "$uploaded" ] && [ "$built" -lt "$checked" ] && [ "$checked" -lt "$uploaded" ] ||
    fail "$wf: the build job does not run Build, then Subpath check, then the upload"
  step 'Subpath check' | grep -q -- '--dist demo-app/dist' || fail "$wf: the check does not drive the built demo-app/dist"
  echo "ok   $wf checks demo-app/dist after the build and before the upload"
  c=$(step Install); sh -ec "$c" >"$tmp/out" 2>&1 || { cat "$tmp/out"; fail "$c"; }
  base=$(awk '$1 == "EVA_BASE_PATH:" { print $2 }' "$wf")
  [ "$base" = /eva-ui/ ] || fail "$wf: EVA_BASE_PATH is '$base'"
  # subpath <workflow> <build step>: the workflow's build and check commands, output in $tmp/out
  subpath() {
    wf=.github/workflows/$1
    build=$(step "$2")
    check=$(step 'Subpath check')
    # pages.yml gives the base path as the step's env, ci.yml in the command
    if [ "$1" = pages.yml ]; then build="EVA_BASE_PATH=$base $build"; fi
    sh -ec "$build" >"$tmp/build.log" 2>&1 || { tail -40 "$tmp/build.log"; fail "$1: $build"; }
    sh -ec "$check" >"$tmp/out" 2>&1
  }
  for pair in 'ci.yml:Build for Pages' 'pages.yml:Build'; do
    w=${pair%%:*}
    subpath "$w" "${pair#*:}" || { grep -v '^ok' "$tmp/out" | tail -30; fail "$w: the subpath check exits non-zero"; }
    grep -qx 'pages-check: ok' "$tmp/out" || { tail -30 "$tmp/out"; fail "$w: no 'pages-check: ok'"; }
    echo "ok   $w: exit 0, $(grep -c '^ok' "$tmp/out") ok lines, pages-check: ok"
  done
  demo=demo-app/app/components/topo-map-demo.gts
  sed "s|asset('topo/heightmap.png')|'/topo/heightmap.png'|" "$demo" >"$tmp/demo" && cp "$tmp/demo" "$demo"
  ! git diff --quiet "$demo" || fail 'the heightmap path was not changed'
  for pair in 'ci.yml:Build for Pages' 'pages.yml:Build'; do
    w=${pair%%:*}
    if subpath "$w" "${pair#*:}"; then fail "$w: exit 0 with a root-absolute heightmap"; else code=$?; fi
    line=$(grep -m1 '^FAIL .*404 http://[^ ]*/topo/heightmap\.png' "$tmp/out") ||
      { grep -v '^ok' "$tmp/out" | tail -30; fail "$w: no FAIL line naming /topo/heightmap.png"; }
    echo "ok   $w, root-absolute heightmap: exit $code, $(printf '%s' "$line" | cut -c1-200)"
  done
  echo 'ci pages: ok'
  ;;
breaks)
  install
  # expect_fail <step> <text the output must hold, so it failed for this reason>
  expect_fail() {
    c=$(step "$1")
    if sh -ec "$c" >"$tmp/out" 2>&1; then fail "$1 exited 0 on a broken tree: $c"; else code=$?; fi
    grep -q -- "$2" "$tmp/out" || { tail -40 "$tmp/out"; fail "$1 failed without '$2'"; }
    echo "ok   $1 exits $code: $(grep -m1 -- "$2" "$tmp/out" | sed 's/^[[:space:]]*//' | cut -c1-110)"
    git checkout -q . && git clean -fdq
  }
  echo 'const ciBreakUnused = 1;' >demo-app/app/ci-break.js
  expect_fail Lint no-unused-vars
  echo "export const ciBreak: number = 'x';" >packages/eva-ember/src/ci-break.ts
  expect_fail Types TS2322
  cat >demo-app/tests/unit/ci-break-test.ts <<'TEST'
import { module, test } from 'qunit';

module('ci-break', function () {
  test('fails', function (assert) {
    assert.strictEqual(1, 2, 'ci-break assertion');
  });
});
TEST
  export EVA_TEST_FILTER=ci-break
  expect_fail 'Demo tests' 'not ok .*ci-break'
  unset EVA_TEST_FILTER
  themes=packages/eva-daisyui/src/themes.css
  sed 's/--color-primary: var(--eu-[a-z0-9-]*);/--color-primary: #123456;/' "$themes" >"$tmp/themes" && cp "$tmp/themes" "$themes"
  expect_fail 'Token contract' 'contract: FAILED'
  awk '/^## H\. / { h = 1 } h && !gone && /^\| [a-z]/ && !/^\| component/ { gone = 1; next } 1' docs/COVERAGE.md >"$tmp/coverage" && cp "$tmp/coverage" docs/COVERAGE.md
  expect_fail 'Gap check' 'gap with no row'
  sed 's|/\*\* The measured value.*\*/||' packages/eva-ember/src/components/meter.gts >"$tmp/meter" && cp "$tmp/meter" packages/eva-ember/src/components/meter.gts
  expect_fail 'Docs check' 'has no description'
  echo 'ci breaks: ok'
  ;;
clone)
  [ ! -e demo-app/.github ] || fail 'demo-app/.github is still there'
  grep -q '^- \[x\] Ember tests for components; contract check in CI' PLAN.md || fail 'PLAN.md: CI entry not ticked'
  grep -q '^- \[x\] Clean-clone check' PLAN.md || fail 'PLAN.md: clean clone entry not ticked'
  echo 'ok   demo-app/.github is gone and PLAN.md ticks both entries'
  install
  port=$(node -e "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
  set -m
  (cd demo-app && exec pnpm start --host 127.0.0.1 --port "$port" --strictPort) >"$tmp/start.log" 2>&1 &
  server=$!
  set +m
  until curl -fsS "http://127.0.0.1:$port/" >"$tmp/index.html" 2>/dev/null; do
    kill -0 "$server" 2>/dev/null || { cat "$tmp/start.log"; fail 'pnpm start exited'; }
    sleep 1
  done
  grep -Fq '<title>DemoApp</title>' "$tmp/index.html" || fail 'pnpm start served something else'
  curl -fsS "http://127.0.0.1:$port/app/app.ts" >/dev/null || fail 'the app entry does not compile'
  echo 'ok   pnpm start serves the demo'
  kill -- "-$server"; server=
  (cd demo-app && pnpm test) >"$tmp/test.log" 2>&1 || { tail -60 "$tmp/test.log"; fail 'pnpm test'; }
  grep -E '^# (tests|pass|skip|fail) ' "$tmp/test.log"
  grep -q '^# skip  0' "$tmp/test.log" || fail 'tests were skipped'
  tail -n 1 "$tmp/test.log" | grep -qx 'progress: ok' || fail 'no progress: ok'
  echo 'ok   pnpm test'
  echo 'ci clone: ok'
  ;;
grey)
  install
  # painted <label> <pass|fail> <theme> [colour]: run progress.mjs, with the grey it
  # reads in that theme replaced by the colour when one is given
  painted() {
    if [ -n "${4:-}" ]; then
      sed "s/bar\.colour,/(theme === '$3' ? '$4' : bar.colour),/" scripts/progress.mjs >"$tmp/progress" && cp "$tmp/progress" scripts/progress.mjs
      grep -q -- "'$4'" scripts/progress.mjs || fail 'the colour was not injected into progress.mjs'
    fi
    if node scripts/progress.mjs >"$tmp/out" 2>&1; then got=pass; code=0; else code=$?; got=fail; fi
    line=$(grep "$3 grey fill" "$tmp/out") || { cat "$tmp/out"; fail "$1: no grey fill line"; }
    [ "$got" = "$2" ] || { cat "$tmp/out"; fail "$1: expected $2, progress.mjs exited $code"; }
    # a failing run must fail on this grey and nothing else
    [ "$got" = pass ] || grep -qx "progress: 1 failed: $3 grey fill" "$tmp/out" || { cat "$tmp/out"; fail "$1: failed for another reason"; }
    echo "ok   $1: exit $code, $line"
    git checkout -q .
  }
  painted 'as committed' pass eva-original
  vars=packages/eva-daisyui/src/vars.css
  sed 's/--eu-muted: rgba(244, 232, 220, 0\.62)/--eu-muted: rgba(244, 232, 220, 0.60)/' "$vars" >"$tmp/vars" && cp "$tmp/vars" "$vars"
  ! git diff --quiet "$vars" || fail 'the alpha in vars.css was not changed'
  painted 'alpha 0.62 changed to 0.60' fail eva-original
  painted 'Original 1 off, as on Linux' pass eva-original 153,145,137
  painted 'Original 2 off' fail eva-original 153,145,136
  painted 'Modern 1 off' fail eva-modern 113,113,122
  painted 'Mono 1 off' fail eva-mono 74,74,73
  echo 'ci grey: ok'
  ;;
spikes)
  install
  export EVA_TEST_FILTER='topo map geo gallery'
  demo=demo-app/app/components/topo-region-demo.gts
  # gallery <label> <pass|fail>
  gallery() {
    if (cd demo-app && CI=true pnpm test) >"$tmp/test.log" 2>&1; then got=pass; else got=fail; fi
    [ "$got" = "$2" ] || { grep -A8 '^not ok' "$tmp/test.log" | head -40; tail -20 "$tmp/test.log"; fail "$1: expected $2, got $got"; }
    if [ "$got" = fail ]; then
      # it must fail on the off state of the switch and nothing else
      grep -q '^# fail  1' "$tmp/test.log" && grep -q 'Spikes off draws no spike' "$tmp/test.log" ||
        { grep -A8 '^not ok' "$tmp/test.log" | head -40; fail "$1: failed for another reason"; }
    fi
    echo "ok   $1: $got, $(grep -E '^# (tests|fail) ' "$tmp/test.log" | tr -s ' \n' ' ')$(grep -m1 -o 'Spikes off draws no spike ([0-9]* pixels)' "$tmp/test.log" || true)"
  }
  for gpu in 'GPU' 'no GPU'; do
    if [ "$gpu" = 'no GPU' ]; then
      sed "s/'--headless',/'--headless', '--disable-gpu',/" demo-app/testem.cjs >"$tmp/testem" && cp "$tmp/testem" demo-app/testem.cjs
      grep -q -- "--disable-gpu" demo-app/testem.cjs || fail 'the flag was not added to testem.cjs'
    fi
    gallery "$gpu, as committed" pass
    sed "s/return this\.off\.has('spikes') ? \[\] : this\.onPatch(SPIKES);/return this.onPatch(SPIKES);/" "$demo" >"$tmp/demo" && cp "$tmp/demo" "$demo"
    ! git diff --quiet "$demo" || fail 'the Spikes switch was not disconnected'
    gallery "$gpu, Spikes switch does nothing" fail
    git checkout -q "$demo"
  done
  echo 'ci spikes: ok'
  ;;
nogpu)
  install
  sed "s/'--headless',/'--headless', '--disable-gpu',/" demo-app/testem.cjs >"$tmp/testem" && cp "$tmp/testem" demo-app/testem.cjs
  grep -q -- "--disable-gpu" demo-app/testem.cjs || fail 'the flag was not added to testem.cjs'
  # progress.mjs launches its own browser, after testem
  sed "s/{ channel: 'chrome' }/{ channel: 'chrome', args: ['--disable-gpu'] }/" scripts/progress.mjs >"$tmp/progress" && cp "$tmp/progress" scripts/progress.mjs
  grep -q -- "--disable-gpu" scripts/progress.mjs || fail 'the flag was not added to progress.mjs'
  (cd demo-app && CI=true pnpm test) >"$tmp/test.log" 2>&1 ||
    { grep -A8 '^not ok' "$tmp/test.log" | head -60; tail -20 "$tmp/test.log"; fail 'pnpm test without a GPU'; }
  grep -E '^# (tests|pass|skip|fail) ' "$tmp/test.log"
  grep -q '^# skip  0' "$tmp/test.log" || fail 'tests were skipped'
  tail -n 1 "$tmp/test.log" | grep -qx 'progress: ok' || fail 'no progress: ok'
  grep -E 'grey fill' "$tmp/test.log"
  echo 'ci nogpu: ok'
  ;;
block)
  install
  mkdir -p demo-app/tests/unit
  # in this throwaway clone only: never commit a test that blocks
  cat >demo-app/tests/unit/zz-block-test.ts <<'TEST'
import { module, test } from 'qunit';

// testem's iframe must have its socket open before the thread is blocked
const connected = () => new Promise((resolve) => setTimeout(resolve, 3000));
const busy = (ms: number) => {
  const end = performance.now() + ms;
  while (performance.now() < end);
};

module('zz-block', function () {
  test('blocks the main thread for 60 s', async function (assert) {
    await connected();
    busy(60_000);
    assert.ok(true);
  });
  test('runs after the block', function (assert) {
    assert.ok(true);
  });
});

module('zz-hang', function () {
  test('never gives the main thread back', async function (assert) {
    await connected();
    busy(Infinity);
    assert.ok(true);
  });
});
TEST
  (cd demo-app && pnpm --filter eva-ember --filter eva-ember-flow --filter eva-ember-topo --filter eva-ember-post build &&
    node ../scripts/docs.mjs build && pnpm exec vite build --mode development) >"$tmp/build.log" 2>&1 ||
    { tail -40 "$tmp/build.log"; fail 'the test build'; }
  echo 'ok   test build with the zz-block and zz-hang tests'
  # testem puts Chrome's profile under TMPDIR, so this path marks our processes
  # and nobody else's. Short, for the length limit on Chrome's socket path.
  chrome=$(mktemp -d /tmp/evaXXXXXX)

  # start <filter>: testem in the background, output in $tmp/out
  start() {
    began=$(date +%s)
    (cd demo-app && TMPDIR=$chrome EVA_TEST_FILTER=$1 exec node_modules/.bin/testem ci --port 0) >"$tmp/out" 2>&1 &
    run=$!
  }
  show() { grep -E '^(ok|not ok|# (tests|pass|fail|skip))|Browser (timeout|exited)' "$tmp/out" | tail -30; }
  # finish <cap>: wait for it, at most <cap> seconds; sets code and took
  finish() {
    while kill -0 "$run" 2>/dev/null; do
      [ $(($(date +%s) - began)) -lt "$1" ] || { kill -9 "$run"; show; fail "testem still running after ${1}s"; }
      sleep 1
    done
    if wait "$run"; then code=0; else code=$?; fi
    took=$(($(date +%s) - began))
  }
  no_chrome() {
    n=0
    while pgrep -f "$chrome" >/dev/null; do
      n=$((n + 1))
      [ "$n" -lt 10 ] || { pgrep -fl "$chrome" | cut -c1-200; fail "$1: a Chrome process is left behind"; }
      sleep 1
    done
  }
  names() { sed -n 's/^ok [0-9]* .* ms\] - //p' "$tmp/out" | sort; }

  modules='topo map geo'
  start "/$modules/"
  finish 300
  [ "$code" = 0 ] || { show; fail "the $modules modules alone"; }
  names >"$tmp/alone"
  [ -s "$tmp/alone" ] || fail "no test matches $modules"

  start "/$modules|zz-block/"
  finish 400
  [ "$code" = 0 ] || { show; fail "a 60 s block: testem exited $code after ${took}s"; }
  names >"$tmp/blocked"
  { cat "$tmp/alone"; printf '%s\n' 'zz-block: blocks the main thread for 60 s' 'zz-block: runs after the block'; } | sort >"$tmp/want"
  diff "$tmp/want" "$tmp/blocked" || fail 'a 60 s block: the tests counted differ'
  count=$(wc -l <"$tmp/want" | tr -d ' ')
  grep -qx "# tests $count" "$tmp/out" && grep -qx "# pass  $count" "$tmp/out" && grep -qx '# skip  0' "$tmp/out" ||
    { show; fail "a 60 s block: expected $count tests, all passed, none skipped"; }
  no_chrome 'a 60 s block'
  echo "ok   a 60 s block: exit 0 after ${took}s, $count tests, each once ($(wc -l <"$tmp/alone" | tr -d ' ') from $modules, 2 from zz-block)"

  cp demo-app/testem.cjs "$tmp/testem"
  sed '/socket_heartbeat_timeout/d' "$tmp/testem" >demo-app/testem.cjs
  start "/$modules|zz-block/"
  finish 400
  [ "$code" != 0 ] || { show; fail 'a 60 s block without the setting passed'; }
  grep -q 'Browser timeout exceeded: 10s' "$tmp/out" || { show; fail 'a 60 s block without the setting failed for another reason'; }
  no_chrome 'without the setting'
  echo "ok   the same without socket_heartbeat_timeout: exit $code after ${took}s, Browser timeout exceeded: 10s"
  cp "$tmp/testem" demo-app/testem.cjs

  # crash <label> <process pattern>: SIGKILL it while the page is stuck
  crash() {
    start zz-hang
    sleep 12
    pids=$(pgrep -f -- "$2") || { show; fail "$1: no process to kill"; }
    killed=$(date +%s)
    kill -9 $pids
    finish 120
    after=$(($(date +%s) - killed))
    [ "$code" != 0 ] && [ "$after" -le 30 ] || { show; fail "$1: exit $code, ${after}s after the kill"; }
    reason=$(grep -m1 -oE 'Browser (timeout exceeded: [0-9]+s|exited unexpectedly)' "$tmp/out") || { show; fail "$1: no browser error"; }
    no_chrome "$1"
    echo "ok   $1: exit $code, ${after}s after the kill, $reason, no Chrome left"
  }
  crash 'Chrome killed' "$chrome"
  crash 'the tab crashed (renderers killed)' "type=renderer.*$chrome"

  # 155 s: 25 to the next ping, 120 for its answer, 10 for a reconnect
  start zz-hang
  finish 240
  [ "$code" != 0 ] && [ "$took" -ge 120 ] && [ "$took" -le 175 ] || { show; fail "a hang: exit $code after ${took}s"; }
  grep -q 'Browser timeout exceeded: 10s' "$tmp/out" || { show; fail 'a hang failed for another reason'; }
  no_chrome 'a hang'
  echo "ok   a page that never answers: exit $code after ${took}s (limit 155s after the hang), no Chrome left"
  echo 'ci block: ok'
  ;;
*) fail "unknown mode $mode" ;;
esac
