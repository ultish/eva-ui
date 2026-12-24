#!/bin/sh
# Proves what scripts/popups.mjs and scripts/theme-switcher.mjs notice, and what
# they put up with: in a throwaway copy of HEAD it breaks, slows or reloads the
# demo, then expects the check to fail or pass.
#   sh scripts/demo-check-mutation.sh <case> [ref]
# Pass (a busy machine or a reloading dev server): popups-reload,
# popups-reload-tooltip, popups-reload-widgets, popups-reload-on-screenshot,
# switcher-slow, switcher-reload, switcher-reload-on-screenshot.
# Fail: popups-stuck and popups-stuck-dropdown (a popup that never opens),
# switcher-ring (no focus ring),
# popups-reload-always and switcher-reload-always (every attempt is reloaded
# under), popups-never and switcher-never (a page that never loads).
# With <ref>, that ref's script is run against the same demo first; on the
# cases where the current one must pass, it must fail.
case_=${1:?usage: sh scripts/demo-check-mutation.sh <case> [ref]}
ref=$2
case $case_ in
  popups-*) script=popups ;;
  switcher-*) script=theme-switcher ;;
  *) echo "unknown case: $case_"; exit 2 ;;
esac
dir=$(mktemp -d) || exit 2
trap 'rm -rf "$dir"' EXIT
git archive HEAD | tar -x -C "$dir" || exit 2
if [ -n "$ref" ]; then git show "$ref:scripts/$script.mjs" >"$dir/scripts/$script-ref.mjs" || exit 2; fi
cd "$dir" || exit 2
pnpm install --offline --frozen-lockfile >/dev/null || exit 2

# adds a script to the demo's page, ahead of the app
inject() {
  SCRIPT=$1 node -e '
    const fs = require("node:fs");
    const file = "demo-app/index.html";
    const html = fs.readFileSync(file, "utf8");
    if (!html.includes("<head>")) process.exit(2);
    fs.writeFileSync(file, html.replace("<head>", () => `<head><script>${process.env.SCRIPT}</script>`));
  ' || { echo "cannot add a script to demo-app/index.html"; exit 2; }
}
# adds a middleware to the demo's dev server
serve() {
  MIDDLEWARE=$1 node -e '
    const fs = require("node:fs");
    const file = "demo-app/vite.config.mjs";
    const config = fs.readFileSync(file, "utf8");
    const at = "// extra plugins here";
    if (!config.includes(at)) process.exit(2);
    fs.writeFileSync(file, config.replace(at, () => `{ name: "mutation", configureServer(server) { server.middlewares.use(${process.env.MIDDLEWARE}); } },`));
  ' || { echo "cannot add a middleware to demo-app/vite.config.mjs"; exit 2; }
}
# reloads once in each tab, when the event named first reaches what is named second
reload_on() {
  inject "addEventListener('$1', (e) => { if (!sessionStorage.reloaded && $2) { sessionStorage.reloaded = 1; location.reload(); } }, true);"
}
# once for each page in a tab, within 25ms of a resize, which a full-page or
# clipped screenshot causes: Chrome may never answer that screenshot
reload_on_screenshot="addEventListener('load', () => setTimeout(() => addEventListener('resize', () => { const key = 'reloaded' + location.pathname; if (sessionStorage[key]) return; sessionStorage[key] = 1; setTimeout(() => location.reload(), Math.random() * 25); }), 100));"
# every time a page has loaded
reload_always="addEventListener('load', () => setTimeout(() => location.reload(), 600));"

expect=pass
message=
reloads=
never=
case $case_ in
  popups-reload)
    args='modal --no-shots'
    reloads=1
    reload_on click "e.target.closest?.('[data-open=dialog]')"
    ;;
  popups-reload-tooltip)
    # the tooltip step starts on the page the modal step left open
    args='modal tooltip --no-shots'
    reloads=1
    reload_on mouseover "e.target.closest?.('.tooltip')"
    ;;
  popups-reload-widgets)
    args='widgets --no-shots'
    reloads=1
    reload_on keydown "e.key === 'Enter' && e.target.matches?.('[data-open=popover]')"
    ;;
  popups-reload-on-screenshot)
    args='dropdown'
    reloads=1
    inject "$reload_on_screenshot"
    ;;
  popups-stuck)
    args='modal --no-shots'
    expect=fail
    message='^FAIL eva-original modal title: shown=false'
    inject "HTMLDialogElement.prototype.showModal = function () {};"
    ;;
  popups-stuck-dropdown)
    args='dropdown --no-shots'
    expect=fail
    message='^FAIL eva-original dropdown: shown=false'
    inject "addEventListener('DOMContentLoaded', () => { const style = document.createElement('style'); style.textContent = '.dropdown-content { display: none !important; }'; document.head.append(style); });"
    ;;
  popups-reload-always)
    args='dropdown --no-shots'
    expect=fail
    message='^FAIL eva-original dropdown (/navigation): the page reloaded under all 3 attempts'
    inject "$reload_always"
    ;;
  popups-never)
    # past three times 180s, Puppeteer's own limit on a command: a theme's lines
    # come out only when it ends, which three attempts cut short at that limit would
    args='dropdown --no-shots --deadline 660'
    expect=fail
    message='deadline of 660s passed during step: eva-.* dropdown'
    never=1
    serve "(req, res, next) => { if (!req.url.startsWith('/navigation')) next(); }"
    ;;
  switcher-slow)
    # the first page load takes 35s, past Puppeteer's default limit of 30s
    args=
    serve "((late) => (req, res, next) => { if (late || !req.url.startsWith('/actions')) return next(); late = true; setTimeout(next, 35000); })(false)"
    ;;
  switcher-reload)
    args=
    reloads=1
    reload_on keydown "e.key === 'Tab'"
    ;;
  switcher-reload-on-screenshot)
    args=
    reloads=1
    inject "$reload_on_screenshot"
    ;;
  switcher-ring)
    args=
    expect=fail
    message='^FAIL eva-original 1440 tab eva-original: ring drawn'
    inject "addEventListener('DOMContentLoaded', () => { const style = document.createElement('style'); style.textContent = 'button:focus-visible { outline: none !important; }'; document.head.append(style); });"
    ;;
  switcher-reload-always)
    args=
    expect=fail
    message='^FAIL eva-original 1440 /actions: the page reloaded under all 3 attempts'
    inject "$reload_always"
    ;;
  switcher-never)
    # past twice 180s, when a navigation cut short at that limit and the read
    # that follows it would be taken for a reload
    args='--deadline 450'
    expect=fail
    message='deadline of 450s passed during step: eva-original 1440'
    never=1
    serve "(req, res, next) => { if (!req.url.startsWith('/actions')) next(); }"
    ;;
  *) echo "unknown case: $case_"; exit 2 ;;
esac

# runs one version of the check, prints what it said and leaves it in $out
check() {
  out=$(node "scripts/$1" $args --out "$dir/shots" 2>&1)
  status=$?
  printf '%s\n' "$out" | grep -v -e '^step' -e '^ok ' | head -40
  echo "$1 $args under $case_ exited $status"
}

failed=0
if [ -n "$ref" ]; then
  check "$script-ref.mjs"
  if [ "$expect" = pass ] && [ "$status" -eq 0 ]; then echo "NOT PROVEN: $ref's check does not fail"; failed=1; fi
fi
check "$script.mjs"
if [ "$expect" = pass ]; then
  { [ "$status" -eq 0 ] && printf '%s\n' "$out" | grep -qx "$script: ok"; } ||
    { echo "NOT PROVEN: the check does not pass"; failed=1; }
else
  { [ "$status" -eq 1 ] && printf '%s\n' "$out" | grep -q "$message"; } ||
    { echo "NOT PROVEN: the check does not fail with: $message"; failed=1; }
fi
# a pass says nothing about reloads unless one reached the check
if [ -n "$reloads" ]; then
  printf '%s\n' "$out" | grep -q 'the page reloaded under the check' ||
    { echo "NOT PROVEN: no reload reached the check"; failed=1; }
fi
# a page that is still loading has not been reloaded
if [ -n "$never" ] && printf '%s\n' "$out" | grep -q 'the page reloaded'; then
  echo "NOT PROVEN: the check takes a page that never loads for a reloaded one"; failed=1
fi
[ "$failed" -eq 0 ] && echo "demo-check-mutation $case_: ok"
exit "$failed"
