# Logic Flow

The standalone Ember rendering test imports `EvaFlow` and `EVA_FLOW_SAMPLE` from
`eva-ember-flow`. It mounts the sample in QUnit without an Instruments page.

Install with the frozen workspace lockfile. Run the focused test in Chrome through
Testem, which chooses a free port and stops the server when it finishes.

```sh
set -eu
pnpm install --offline --frozen-lockfile
log="${YAGURA_EVIDENCE:-$(mktemp -d)}/logic-flow.tap"
EVA_TEST_FILTER='Integration | Component | flow' pnpm --dir demo-app test >"$log" 2>&1 ||
  { cat "$log"; exit 1; }
cat "$log"
grep -Eq '^ok .*flow.*the sample graph draws its six nodes, 90 cells and seven links' "$log"
for theme in eva-original eva-modern eva-mono; do
  grep -Eq "^ok .*flow.*all seven SVG links meet their named endpoints in $theme$" "$log"
done
for name in \
  'cell clicks report breaches without bubbling to node selection' \
  'both tracks edge breaches while listing lines keep their identity' \
  'either tracks edge breaches while listing lines keep their identity' \
  'background pan and zoom change the camera before FIT restores it' \
  'on a narrow screen the first view and FIT frame the leftmost fitted stack' \
  'the camera controls are icons that stay inside their buttons'; do
  grep -Eq "^ok .*flow.*$name$" "$log"
done
grep -Eq '^# pass +28$' "$log"
grep -Eq '^# fail +0$' "$log"
grep -Fxq '# ok' "$log"
grep -Fxq 'progress: ok' "$log"
grep -F -- '- [x] Logic Flow (' PLAN.md
```

The render test checks six nodes, 90 cells, seven SVG links, two listings and the
stack names, address tags and banner letters. In each theme, the geometry test
reads the SVG endpoints in screen coordinates and compares them with the named
cell rows, labels and listing ports. It checks the midpoint of the two strokes
for the double link. Each endpoint must be within one CSS pixel of its anchor. A right-hand anchor
sits 3 graph pixels past the label, as Eva's `right: -3px` puts it.

At 600px and under, `@phoneFit` (default true) frames only the leftmost stack of
three or more fitted nodes, with padding 0.1. The narrow test stubs the media
query and checks the first view, the camera FIT button and a change of width.
The camera buttons hold 11px SVG icons.

The control tests bind `@breached` and feed the ids from `@onBreachedChange`
back into the component. Clicking a flippable cell updates its switch and
leaves the node unselected. Ordinary node clicks still bubble. For
`@edgeBreach="both"` an edge requires two breached endpoints. With
`@edgeBreach="either"` one endpoint is enough. Adding a listing port id
breaches its listing while preserving the existing line elements. Clearing the
ids restores Q-prog and leaves the fixed trace listing breached.

The camera test drags the background 45 pixels right and 25 pixels down at
the fitted scale. Zoom In multiplies the scale by 1.2 and Zoom Out reverses
the step. After zooming in again, FIT restores the initial translation and
scale. The test also uses the camera returned by `@onInit` to fit DMA alone.
DMA must be centered in the frame, and the reported zoom must match the
rendered scale.

Expect 28 passing tests (ten here and 18 from
[logic-flow-interaction.md](logic-flow-interaction.md), which the filter also
matches), `progress: ok`, and the ticked Logic Flow entry in `PLAN.md`. The rendering tests use the compiled Flow stylesheet.

## Instruments

Run the focused gallery acceptance tests from the built demo in Testem.

```sh
set -eu
pnpm install --offline --frozen-lockfile
log="${YAGURA_EVIDENCE:-$(mktemp -d)}/logic-flow-gallery.tap"
EVA_TEST_FILTER='Acceptance | flow' pnpm --dir demo-app test >"$log" 2>&1 ||
  { cat "$log"; exit 1; }
cat "$log"
grep -Eq '^# pass +6$' "$log"
grep -Eq '^# fail +0$' "$log"
grep -Fxq 'progress: ok' "$log"
```

Expect six passing tests. They open Instruments and check the two examples,
cell clicks, the KRsys intrusion, listing identity, PURGE, and FIT.

## Built motion

Build the production demo and serve it on a free loopback port.

```sh
set -eu
pnpm --dir demo-app build
out=${YAGURA_EVIDENCE:-$(mktemp -d)}
port=$(node -e "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
(cd demo-app && exec node_modules/.bin/vite preview --host 127.0.0.1 --port "$port" --strictPort) >"$out/flow-preview.log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true' EXIT
url="http://127.0.0.1:$port"
for i in $(seq 30); do
  if curl -fsS "$url/instruments" >"$out/flow-index.html" 2>/dev/null; then break; fi
  kill -0 "$server"
  sleep 1
done
grep -Fq '<title>DemoApp</title>' "$out/flow-index.html"
grep -Eq '/assets/[^"]+\.css"' "$out/flow-index.html"
node scripts/flow-motion.mjs "$url" >"$out/flow-motion.log" 2>&1 ||
  { cat "$out/flow-motion.log"; exit 1; }
cat "$out/flow-motion.log"
test "$(grep -c '^ok eva-' "$out/flow-motion.log")" -eq 12
test "$(tail -n 1 "$out/flow-motion.log")" = 'flow motion: ok'
```

Expect one passing line per theme, width, and motion preference. Chrome checks
both examples at 1440px and 390px with touch, then raises INTRUDE. The check
requires actual CSS animation events for the packet, strike, scan, and
line-fall. It holds each struck cell on the strike's first frame, so the colour
it reads does not depend on how soon its handler runs. It checks that colour and confirms that Q-prog retains its
line elements. At 390px it also checks that `sync` is framed on the first view and that both
FIT buttons return to it. With reduced motion, Q-prog still breaches and all four
animations are disabled. With `YAGURA_EVIDENCE` set, the check saves the
settled gallery section for each theme and width.

## The strike colour, however late the handler runs

The strike lasts 50ms, so a busy machine can run the check's `animationstart`
handler after it has ended. This drive forces that, and also breaks the strike,
in copies of the built demo. It never edits the product.

```sh
set -eu
pnpm install --offline --frozen-lockfile
pnpm --dir demo-app build
out=${YAGURA_EVIDENCE:-$(mktemp -d)}
work=$(mktemp -d)
servers=
trap 'kill $servers 2>/dev/null || true; rm -rf "$work"' EXIT
cat >"$work/mutate.js" <<'JS'
const fs = require('fs');
const [dist, kind, theme] = process.argv.slice(2);
const edit = (file, from, to) => {
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(from, to);
  if (after === before) throw new Error(`${kind}: nothing to change in ${file}`);
  fs.writeFileSync(file, after);
};
const assets = `${dist}/assets/`;
const css = () => assets + fs.readdirSync(assets).find((name) =>
  name.endsWith('.css') && fs.readFileSync(assets + name, 'utf8').includes('@keyframes eu-flow-strike'));
if (kind === 'late') {
  // every animationstart listener runs 200ms after the event
  edit(`${dist}/index.html`, '<head>', `<head><script>{
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      return add.call(this, type, type !== 'animationstart' ? listener
        : (event) => setTimeout(() => listener.call(this, event), 200), options);
    };
  }</script>`);
} else if (kind === 'wrong') {
  const file = css();
  edit(file, /(@keyframes eu-flow-strike\s*\{[^{}]*\{\s*background:\s*)var\(--eu-flow-strike\)/,
    '$1var(--wrong-strike,var(--eu-flow-strike))');
  fs.appendFileSync(file, `html[data-theme="${theme}"] *{--wrong-strike:#f00}`);
} else if (kind === 'removed') {
  edit(css(), /animation:\s*(50ms steps\(1,\s*(end|jump-end)\)\s*eu-flow-strike|eu-flow-strike 50ms steps\(1,\s*(end|jump-end)\)|\.05s steps\(1,\s*(end|jump-end)\)\s*eu-flow-strike)/,
    'animation:none');
} else {
  throw new Error(`unknown kind ${kind}`);
}
JS
drive() { # <log name> <wanted exit> <kind> [theme]
  cp -R demo-app/dist "$work/$1"
  node "$work/mutate.js" "$work/$1" "$3" "${4:-}"
  port=$(node -e "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
  (cd demo-app && exec node_modules/.bin/vite preview --outDir "$work/$1" --host 127.0.0.1 --port "$port" --strictPort --bypass-lock) >"$work/$1-preview.log" 2>&1 &
  servers="$servers $!"
  until curl -fsS "http://127.0.0.1:$port/instruments" >/dev/null 2>&1; do
    kill -0 $! || { cat "$work/$1-preview.log"; exit 1; }
    sleep 1
  done
  code=0
  node scripts/flow-motion.mjs "http://127.0.0.1:$port" >"$out/strike-$1.log" 2>&1 || code=$?
  echo "== $1: exit $code"
  cat "$out/strike-$1.log"
  test "$code" -eq "$2"
}
drive late 0 late
test "$(grep -c '^ok eva-' "$out/strike-late.log")" -eq 12
test "$(tail -n 1 "$out/strike-late.log")" = 'flow motion: ok'
for theme in eva-original eva-modern eva-mono; do
  drive "wrong-$theme" 1 wrong "$theme"
  grep -Fq "$theme 1440: strike colour" "$out/strike-wrong-$theme.log"
  grep -Fq "'rgb(255, 0, 0)'" "$out/strike-wrong-$theme.log"
done
drive removed 1 removed
grep -Fq "includes('eu-flow-strike')" "$out/strike-removed.log"
echo 'strike: ok'
```

Expect exit 0 and `strike: ok` as the last line. The late copy passes all 12
lines. Each wrong copy passes the themes before its own, then fails on
`<theme> 1440: strike colour` with `rgb(255, 0, 0)`. The removed copy fails
because no `eu-flow-strike` animation starts.

## The browser checks exit at once

`progress.mjs` and `flow-motion.mjs` must not wait for a helper Chrome leaves behind ([component-docs.md](component-docs.md), "A passing run exits at once"). `flow-motion.mjs` must also still fail, and promptly, when a check fails (a server answering 404) or it throws (nothing listening).

```sh
set -eu
pnpm install --offline --frozen-lockfile
pnpm --dir demo-app build
exits=.claude/skills/verify-eva-ui/exits.sh
freeport() { node -e "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})"; }
port=$(freeport)
(cd demo-app && exec node_modules/.bin/vite preview --host 127.0.0.1 --port "$port" --strictPort) >/dev/null 2>&1 &
server=$!
lost=$(freeport)
node -e "require('http').createServer((q,r)=>r.writeHead(404).end()).listen($lost,'127.0.0.1')" &
notfound=$!
closed=$(freeport)
trap 'kill "$server" "$notfound" 2>/dev/null || true' EXIT
for p in "$port" "$lost"; do until curl -sS "http://127.0.0.1:$p/" >/dev/null 2>&1; do sleep 1; done; done
sh "$exits" 0 'progress: ok' node scripts/progress.mjs
sh "$exits" 0 'flow motion: ok' node scripts/flow-motion.mjs "http://127.0.0.1:$port"
sh "$exits" 1 'Node.js v' node scripts/flow-motion.mjs "http://127.0.0.1:$lost"
sh "$exits" 1 'Node.js v' node scripts/flow-motion.mjs "http://127.0.0.1:$closed"
```

Expect exit 0 and four `10s after the last line:` lines: `0` with `progress: ok`, `0` with `flow motion: ok`, and twice `1` after Node's error report (`HTTP 404`, then `ERR_CONNECTION_REFUSED`).

## Ownership

- U124 owns the Instruments examples, theme CSS, motion proof and visual oracle.
- Node dragging, selection, deletion and keyboard navigation are on [logic-flow-interaction.md](logic-flow-interaction.md).
