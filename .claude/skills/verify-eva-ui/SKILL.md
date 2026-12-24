---
name: verify-eva-ui
description: Prove eva-ui's behaviour (the Ember + daisyUI demo of the Eva component library). Use to run install/tests/types/contract, to drive the demo in a real browser in all three themes (popups, keyboard, reduced motion, fonts), or to compare computed styles with the local Eva reference CSS. The live ff.bio comparison is a manual eye check.
---

# Verify eva-ui

eva-ui is a CSS theme (`packages/eva-daisyui`), Ember addons (`packages/eva-ember`, `eva-ember-flow`, `eva-ember-topo`, `eva-ember-post`) and a gallery app (`demo-app`) with three themes: `eva-original`, `eva-modern`, `eva-mono`. Static only; no backend, data or login. Run every command from the repo root unless it says otherwise.

Needs: Node 20.19+, pnpm, and Google Chrome (or `CHROME_PATH=/path/to/chrome`). The manual live comparison also needs network access to `www.ff.bio`. `pnpm check:styles` and `prove.sh` do not.

The one-command proof of the whole repo is `sh .claude/skills/verify-eva-ui/prove.sh`. Feature pages are in `features/`; start at `features/README.md`.

## Keep the display awake

On macOS, a display that goes to sleep mid-run stops headless Chrome drawing, and browser checks then fail on timeouts and frames that never come.

These hold it awake themselves, with `caffeinate -d`, until they end (pass, fail, `--deadline`, Ctrl-C or kill): `prove.sh`, and the scripts in `scripts/` that serve the page they check (`a11y`, `bundle-size`, `canvases`, `check-styles` (`pnpm check:styles`), `class-names`, `component-docs`, `dev-reload`, `docs-nav`, `docs-width`, `emergency`, `first-visit`, `flow-interaction`, `fresh-app`, `motion`, `pages-check`, `phone`, `popups`, `post`, `progress`, `reduced-motion`, `screenshots` (`pnpm screenshots`), `states`, `theme-switcher`). Without `caffeinate` (CI is Linux) they run as before.

Nothing else does: `pnpm --dir demo-app test` (only its last part, `progress.mjs`), `controls.mjs`, `flow-motion.mjs`, a browser you drive by hand, or a script that runs several of the commands above (`ci.sh`, `exits.sh`, `*-mutation.sh`), between them. Put `caffeinate -d` in front of the command, after `--` under `yagura evidence run`:

```sh
caffeinate -d pnpm --dir demo-app test
```

`pmset -g assertions` lists each hold as `PreventUserIdleDisplaySleep`, `on behalf of Process ID <pid>`. Do not change the machine's power settings.

## Launch

The browser scripts that open the demo (`pnpm screenshots`, `node scripts/popups.mjs`, `phone.mjs`, `post.mjs` and the others that import `scripts/demo-server.mjs`) start their own dev server on a free port and stop it. `pnpm check:styles` starts neither a dev server nor a request to ff.bio. Launch nothing for them.

To drive by hand, or for `scripts/controls.mjs`, start your own server:

```sh
pnpm install
pnpm --filter eva-ember build     # install builds all four addons; after editing one's src, build it again by its name
PORT=$(node -e "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
LOG=$(mktemp)
cd demo-app
node_modules/.bin/vite --host 127.0.0.1 --port "$PORT" --strictPort --bypass-lock >"$LOG" 2>&1 &
SERVER=$!
cd ..
until curl -fsS "http://127.0.0.1:$PORT/" >/dev/null 2>&1; do kill -0 "$SERVER" || { cat "$LOG"; break; }; sleep 1; done
```

Never use port 4300 or reuse a server that was already listening: it may serve another checkout, and you would verify someone else's code. `--strictPort` makes vite fail instead of moving to another port. `--bypass-lock` is needed because vite otherwise refuses to start ("Found another Vite dev process for this project") while this checkout already has a dev server up, such as one from `pnpm start`; with it, a second server comes up beside the first. The browser scripts pass it too, so leave a server you did not start running.

## Doctor

Run before trusting a hand-started server, and whenever a result looks impossible. It must print this checkout's `demo-app`.

```sh
lsof -a -d cwd -Fn -p "$(lsof -t -iTCP:"$PORT" -sTCP:LISTEN)" | sed -n 's/^n//p'
```

## Drive

- **Pages:** `/actions`, `/forms`, `/feedback`, `/data`, `/navigation`, `/instruments` (the list is `demo-app/app/pages.ts`). Each component is a `[data-component="<name>"]` section, where `<name>` is its name in the live URL.
- **Theme:** add `?theme=eva-original|eva-modern|eva-mono`, or set `document.documentElement.dataset.theme` in the console. Ready when `html[data-theme]` matches and `nav[aria-label="Component groups"]` exists.
- **Scripted checks:** `pnpm check:styles` (reference CSS against the compiled theme: features/compare-with-live.md) and `node scripts/popups.mjs` (popups and keyboard: features/popups-and-keyboard.md). Extend these instead of writing a one-off probe. `pnpm screenshots` is the manual live comparison; leave it out of an agent loop.
- **Keyboard focus:** drive with real Tab presses, never `element.focus()`, which may not match `:focus-visible`. The `focus:` lines of `styles.txt` hold the outline after Tab, live beside demo.
- **Reduced motion:** emulate it (`page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])`, or DevTools > Rendering). The `reducedMotion:` lines of `styles.txt` hold each part's animation and transition under it.
- **Fonts load:** a computed `font-family` proves nothing, because a misspelt bundled family falls back silently, and `document.fonts.check()` returns true for unknown families. A family loads only if `[...document.fonts]` has a face of that name with `status === 'loaded'`. `pnpm screenshots` checks this and fails.
- **Small screens and touch:** `max-width: 600px` and `pointer: coarse` rules only apply in the 390px touch pass. Read the `-390` screenshots and sections, not only desktop.

## Evidence

Write screenshot proof outside the checkout: `--out "$DIR"` on `pnpm screenshots` and `node scripts/popups.mjs`, with `DIR="${YAGURA_EVIDENCE:-$(mktemp -d)}"`. `pnpm check:styles` compares against the committed oracle and writes nothing unless you pass `--update`.

`prove.sh` no longer loads ff.bio. The slow steps are the demo tests, `pnpm check:styles` and `scripts/popups.mjs`; how long each takes depends on the load on the machine. `yagura evidence run` stops a command at 300s by default, which can be tight. Under yagura, commit, then run it with a longer limit:

```sh
yagura evidence run --page eva-ui --timeout 1500 -- sh .claude/skills/verify-eva-ui/prove.sh
```

`pnpm check:styles` exits 1 when a computed value drifts from `fixtures/style/oracle`. `--update` rewrites that file and prints where the reference and the demo still differ.

`pnpm screenshots` is the manual live comparison. A passing run shows the selectors, fonts and requests are right. Every `!` line in `styles.txt` is a difference to explain or fix. Look at the screenshots.

## When a script hangs

`check-styles.mjs`, `screenshots.mjs` (default 240s) and `popups.mjs` (default 240s) print `step: …` before each step. The `check-styles.mjs` default grows with the number of components and is three times as long with `--serial` (features/compare-with-live.md). `--deadline <seconds>` changes each. So do `post.mjs` (default 400s, `--deadline`) and `phone.mjs` (200s, fixed); neither has a time limit on a page load, and neither have `popups.mjs`, `theme-switcher.mjs` and `a11y.mjs`, which also check a reloaded page again (features/popups-and-keyboard.md). Past the deadline the script exits 1 with `deadline of <n>s passed during step: <step>` and stops its own browser and server. Report that line. The live screenshot steps depend on the network and `www.ff.bio`.

## Cleanup

Kill only the server you started, then remove its log. Keep the evidence directory.

```sh
kill "$SERVER"; rm -f "$LOG"
```

## Helpers

| command | does |
|---|---|
| `sh .claude/skills/verify-eva-ui/prove.sh [--all \| --components a,b]` | install, scope test, gap tests, awake tests, lint, types, contract, gap check, docs tests, docs check always; demo tests, style check, popups, phone width for what the diff against the base affects (`--all`: everything); prints the plan, step times, `verify-eva-ui: ok`. See features/eva-ui.md |
| `pnpm check:styles [component ...] [--update]` | reference CSS against the compiled theme. No network. See features/compare-with-live.md |
| `pnpm screenshots <component> [--out <dir>]` | manual: demo and live screenshots, computed styles, focus, reduced motion, fonts |
| `node scripts/popups.mjs [step\|component ...] [--out <dir>] [--no-shots]` | opens popups by mouse and keyboard and drives the Phase 2 widgets by keyboard, in all themes. `--no-shots` skips the PNGs |
| `node scripts/phone.mjs [page\|component ...]` | every demo page is at most 390px wide with touch, in all themes |
| `node scripts/motion.mjs` | manual: dialog animation length and button reduced motion, demo against live |
| `node scripts/controls.mjs "http://127.0.0.1:$PORT" [--shots <dir>]` | computed styles of the form controls, demo beside live (needs your own server, as in Launch) |

See `docs/SCREENSHOTS.md` for the screenshot files and `docs/THEME-GUIDE.md` for what each theme should look like.
