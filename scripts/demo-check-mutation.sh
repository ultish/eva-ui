#!/bin/sh
# Proves what scripts/popups.mjs and scripts/theme-switcher.mjs notice, and what
# they and scripts/a11y.mjs put up with from scripts/reload-guard.mjs: in a throwaway copy of HEAD it breaks, slows or reloads the
# demo, then expects the check to fail or pass.
#   sh scripts/demo-check-mutation.sh <case> [ref]
# Pass (a busy machine or a reloading dev server): popups-reload,
# popups-reload-tooltip, popups-reload-widgets, popups-reload-on-screenshot,
# switcher-slow, switcher-reload, switcher-reload-on-screenshot, and
# popups-reload-in-load, switcher-reload-in-load, a11y-reload-in-load (a reload
# after the page has loaded, before the guard has marked it).
# Fail: popups-stuck and popups-stuck-dropdown (a popup that never opens),
# switcher-ring (no focus ring),
# popups-reload-always and switcher-reload-always (every attempt is reloaded
# under), popups-never and switcher-never (a page that never loads).
# With <ref>, that ref's script and reload guard are run against the same demo
# first; on the cases where the current one must pass, it must fail.
case_=${1:?usage: sh scripts/demo-check-mutation.sh <case> [ref]}
ref=$2
case $case_ in
  popups-*) script=popups ;;
  switcher-*) script=theme-switcher ;;
  a11y-*) script=a11y ;;
  *) echo "unknown case: $case_"; exit 2 ;;
esac
dir=$(mktemp -d) || exit 2
trap 'rm -rf "$dir"' EXIT
git archive HEAD | tar -x -C "$dir" || exit 2
if [ -n "$ref" ]; then
  git show "$ref:scripts/$script.mjs" >"$dir/ref.mjs" || exit 2
  sed "s|'./reload-guard.mjs'|'./reload-guard-ref.mjs'|" "$dir/ref.mjs" >"$dir/scripts/$script-ref.mjs"
  # absent before the guard: nothing imports it then
  git show "$ref:scripts/reload-guard.mjs" >"$dir/scripts/reload-guard-ref.mjs" 2>/dev/null
fi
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
# reloads each page once, after goto() has seen it load and while the guard opens
# its session, and goes on when the new document is in the tab but still being
# parsed: the guard's marker then lands on a document it never loaded
reload_in_load() {
  serve "(req, res, next) => { if (!req.headers.accept?.includes('text/html')) return next(); const end = res.end.bind(res); res.end = (html) => { const at = String(html).indexOf('<body>'); if (at < 0) return end(html); res.removeHeader('Content-Length'); res.write(String(html).slice(0, at)); setTimeout(() => end(String(html).slice(at)), 1000); }; next(); }"
  cat >scripts/reload-in-load.mjs <<'JS'
import puppeteer from 'puppeteer-core';
const launch = puppeteer.launch.bind(puppeteer);
puppeteer.launch = async (options) => {
  const browser = await launch(options);
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async () => {
    const page = await newPage();
    const createCDPSession = page.createCDPSession.bind(page);
    const reloaded = new Set(['about:blank']);
    page.createCDPSession = async () => {
      const key = page.url() === 'about:blank' ? page.url() : `${page.url()} ${page.viewport().width}`;
      if (!reloaded.has(key)) {
        reloaded.add(key);
        const replaced = new Promise((resolve) => page.on('framenavigated', (frame) => frame === page.mainFrame() && resolve()));
        await page.evaluate(() => void setTimeout(() => location.reload()));
        await replaced;
      }
      return createCDPSession();
    };
    return page;
  };
  return browser;
};
JS
  preload="--import=$dir/scripts/reload-in-load.mjs"
}

expect=pass
preload=
message=
# lines a failing check must have besides $message, one pattern to a line
also=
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
  popups-reload-in-load)
    args='dropdown'
    reloads=1
    reload_in_load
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
    also=$(for theme in original modern mono; do
      echo "^FAIL eva-$theme dropdown (/navigation): the page reloaded under all 3 attempts"
    done)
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
  switcher-reload-in-load)
    args=
    reloads=1
    reload_in_load
    ;;
  a11y-reload-in-load)
    args='actions navigation'
    reloads=1
    reload_in_load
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
    # not /instruments: its one read is over before the page reloads
    also=$(for width in 1440 390; do for theme in original modern mono; do
      echo "^FAIL eva-$theme $width /actions: the page reloaded under all 3 attempts"
    done; done)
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
  shots="--out $dir/shots"
  [ "$script" = a11y ] && shots=
  out=$(NODE_OPTIONS="$NODE_OPTIONS $preload" node "scripts/$1" $args $shots 2>&1)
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
  # exit 1 is also what a crash gives: the check must reach its own last line.
  # At the deadline that is $message
  [ -n "$never" ] || also="^$script: [1-9][0-9]* fail
$also"
  while IFS= read -r line; do
    [ -z "$line" ] || printf '%s\n' "$out" | grep -q "$line" ||
      { echo "NOT PROVEN: the check does not print: $line"; failed=1; }
  done <<LINES
$also
LINES
fi
# a pass says nothing about reloads unless one reached the check
if [ -n "$reloads" ]; then
  printf '%s\n' "$out" | grep -q 'the page reloaded under the check' ||
    { echo "NOT PROVEN: no reload reached the check"; failed=1; }
  printf '%s\n' "$out" | grep -q -e '^     vite: ' -e '^     vite logged nothing since the page was opened$' ||
    { echo "NOT PROVEN: the check does not say what vite logged"; failed=1; }
fi
# a page that is still loading has not been reloaded
if [ -n "$never" ] && printf '%s\n' "$out" | grep -q 'the page reloaded'; then
  echo "NOT PROVEN: the check takes a page that never loads for a reloaded one"; failed=1
fi
[ "$failed" -eq 0 ] && echo "demo-check-mutation $case_: ok"
exit "$failed"
