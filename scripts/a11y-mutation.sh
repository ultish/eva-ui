#!/bin/sh
# Proves what scripts/a11y.mjs notices, and what it puts up with: in a throwaway
# copy of HEAD it breaks or slows the demo, then expects the check to fail or pass.
#   sh scripts/a11y-mutation.sh [ring|deaf-list|reload|reload-on-list|reload-on-screenshot|slow-list] [ref]
# ring (the default) removes Original's focus ring and deaf-list makes the Choices
# list ignore the arrow keys: the check must fail. The others are what a busy
# machine or a reloading dev server does: the check must pass. With <ref>, that
# ref's a11y.mjs is run against the same demo first; on the reload cases it
# must fail. (The check before U216 passes deaf-list and slow-list: it counted the
# highlight that the page's other Choices list has from the start.)
case_=${1:-ring}
ref=$2
dir=$(mktemp -d) || exit 2
trap 'rm -rf "$dir"' EXIT
git archive HEAD | tar -x -C "$dir" || exit 2
if [ -n "$ref" ]; then git show "$ref:scripts/a11y.mjs" >"$dir/scripts/a11y-ref.mjs" || exit 2; fi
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
list_key='e.target.closest?.(".choices") && e.key.startsWith("Arrow")'

case $case_ in
  ring)
    page=navigation
    message='^FAIL eva-original .*ring is'
    rule=':focus-visible { outline: 2px solid var(--eu-ink); outline-offset: 2px; }'
    css=packages/eva-daisyui/src/components.css
    grep -qF "    $rule" "$css" || { echo "the rule to remove is not in $css"; exit 2; }
    grep -vxF "    $rule" "$css" >"$css.cut" && mv "$css.cut" "$css"
    ;;
  deaf-list)
    page=forms
    message='^FAIL .*arrows highlight no option'
    inject "addEventListener('keydown', (e) => { if ($list_key) e.stopImmediatePropagation(); }, true);"
    ;;
  reload)
    # once in each tab, while the check's own style sheet is still loading: the
    # page holds back the sheet's load event and reloads, so the check is left
    # waiting on a document that goes away, on any machine
    page=forms
    message='Execution context was destroyed'
    inject "if (!sessionStorage.reloaded) new MutationObserver((changes, observer) => { if (!changes.some((c) => [...c.addedNodes].some((n) => n.textContent === '*, *::before, *::after { transition: none !important; }'))) return; observer.disconnect(); sessionStorage.reloaded = 1; document.addEventListener('load', (e) => e.stopImmediatePropagation(), true); location.reload(); }).observe(document, { subtree: true, childList: true });"
    ;;
  reload-on-list)
    # once in each tab, as the Choices list is being walked, to a page that has
    # not rendered yet when the check next looks, as on a busy machine
    page=forms
    message='arrows highlight no option'
    inject "addEventListener('keydown', (e) => { if ($list_key && !sessionStorage.reloaded) { sessionStorage.reloaded = 1; location.reload(); } }, true); if (sessionStorage.reloaded === '1') { sessionStorage.reloaded = 2; window.stop(); }"
    ;;
  reload-on-screenshot)
    # on three pages, once each in a tab: within 25ms of the ring being made
    # transparent, so the reload lands as the second screenshot is being taken,
    # which Chrome then never answers. The deadline bounds a check that waits on it.
    page='actions forms feedback --deadline 200'
    message='deadline of 200s passed'
    inject "const armed = 'reloaded' + location.pathname; let due; new MutationObserver((changes) => { if (due || sessionStorage[armed] || !changes.some((c) => c.target.style.outlineColor === 'transparent')) return; due = setTimeout(() => { sessionStorage[armed] = 1; location.reload(); }, Math.random() * 25); }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['style'] });"
    ;;
  slow-list)
    # the list gets each arrow key two seconds late: it opens and highlights late
    page=forms
    message='arrows highlight no option'
    inject "addEventListener('keydown', (e) => { if (!($list_key) || !e.isTrusted) return; e.stopImmediatePropagation(); e.preventDefault(); const { target, key, keyCode } = e; setTimeout(() => target.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true })), 2000); }, true);"
    ;;
  *) echo "unknown case: $case_"; exit 2 ;;
esac

# runs one version of the check, prints what it said and leaves it in $out
check() {
  out=$(node "scripts/$1" $page 2>&1)
  status=$?
  printf '%s\n' "$out" | grep -v '^step' | head -40
  echo "$1 on $page under $case_ exited $status"
}

failed=0
if [ -n "$ref" ]; then
  check a11y-ref.mjs
  case $case_ in
    reload | reload-on-list | reload-on-screenshot)
      { [ "$status" -ne 0 ] && printf '%s\n' "$out" | grep -q "$message"; } ||
        { echo "NOT PROVEN: $ref's check does not fail with: $message"; failed=1; }
      ;;
  esac
fi
check a11y.mjs
case $case_ in
  ring | deaf-list)
    { [ "$status" -eq 1 ] && printf '%s\n' "$out" | grep -q "$message"; } ||
      { echo "NOT PROVEN: the check does not fail with: $message"; failed=1; }
    # exit 1 is also what a crash gives: the check must reach its own last line
    printf '%s\n' "$out" | grep -q '^a11y: [1-9][0-9]* failures$' ||
      { echo "NOT PROVEN: the check does not end with its count of failures"; failed=1; }
    ;;
  *)
    { [ "$status" -eq 0 ] && printf '%s\n' "$out" | grep -qx 'a11y: ok'; } ||
      { echo "NOT PROVEN: the check does not pass"; failed=1; }
    ;;
esac
# a pass says nothing about reloads unless one happened
case $case_ in
  reload*)
    printf '%s\n' "$out" | grep -q 'the page reloaded under the check' ||
      { echo "NOT PROVEN: no reload reached the check"; failed=1; }
    printf '%s\n' "$out" | grep -q -e '^     vite: ' -e '^     vite logged nothing since the page was opened$' ||
      { echo "NOT PROVEN: the check does not say what vite logged"; failed=1; }
    ;;
esac
[ "$failed" -eq 0 ] && echo "a11y-mutation $case_: ok"
exit "$failed"
