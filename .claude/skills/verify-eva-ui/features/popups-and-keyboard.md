# Popups and keyboard use

Modal, dropdown, tooltip and select list open and are readable in every theme, and the modal and select work from the keyboard. So do the popover, alert dialog, toast, segmented control, toggle group, input clear button and Topo Map fullscreen dialog.

## Sub-features

- `mouse` real click and hover open each popup with readable text.
- `widgets` popover (Enter, focus moves in, Escape returns it), alert dialog (focus on Abort), toast (push, dismiss), segmented control (arrow selects), toggle group (arrow moves, Space flips), input CLR (empties, refocuses). A held mouse on a segment, a toggle, a button and a join item scales it to 0.97; under reduced motion only the button and join item still scale, as live's button does. The scale is read once the press transition has finished (10s at most). It then opens the first Topo Map fullscreen dialog with Enter, checks that focus is inside and Tab keeps it there, closes it with Escape and checks that focus returns to the button. It then works the Topo Map "Region map" controls by their accessible names with the keyboard only: the region selector (Space, ArrowDown, Enter), each overlay and layer checkbox (Space), and the coordinates form (type, Enter).
- `keyboard` Tab to the trigger, Enter (modal) or Space (select) opens, Escape closes, focus returns.

- `editor` the Markdown editor on Forms is left by Tab (past the end of the page: it is the last specimen) and by one press of Shift+Tab (to its "How to use" link) from a list item, a table cell and a code block, without indenting. Tab passes the code block's and table's own buttons on the way. `node scripts/popups.mjs editor` runs it alone.

## How to get to it (user POV)

- Modal, tooltip, alert dialog and toast on Feedback; dropdown and popover on Navigation; select and input group on Forms; segmented control and toggle group on Actions.

## Driving it with scripts/popups.mjs

Preconditions: Chrome. No network needed.

```sh
node scripts/popups.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}/popups"
```

`prove.sh` adds `--no-shots`. That skips the full-page gallery PNGs and every popup PNG. The `ok` / `FAIL` lines stay.

Expect exit status 0 and, on stdout:

- a `step: …` line before each step;
- one line per check, starting `ok` or `FAIL`, all of them `ok`, including `ok   <theme> select rows: gap 2, list 230` (the open list under a 120px trigger), `ok   <theme> modal keyboard: …` `ok   <theme> select keyboard: …` and six `ok   <theme> editor … from a …` lines;
- the output directory on its own line, then `popups: ok` last.

`ok` needs the popup and every box around it to be visible, so a popup that stays closed fails with `shown=false`. A step that breaks off prints `FAIL <theme> <step>: <error>`, and the other steps still run.

Without `--no-shots`, the directory holds `<theme>-page-<route>.png` for every gallery page, and `<theme>-{modal,tooltip,dropdown,select,popover,alert-dialog,toast,segmented,toggle-group,input-group,topo-fullscreen,topo-region}.png`.

## Gotchas

- CSS `:hover` and the select picker react only to real input, so test helpers and `element.click()` in the console prove nothing about them.
- Chrome does not open a closed select with Enter.
- Dropdown and tooltip have no scripted keyboard check yet.
- Park the mouse before checking that a tooltip is hidden.

## The display stays awake

macOS only. A script that serves its own page holds the display awake while it runs ([SKILL.md](../SKILL.md), "Keep the display awake"). This drives three of them: popups to the end, popups past its deadline, and the style check.

```sh
sh <<'EOF'
pnpm install --offline --frozen-lockfile >/dev/null || exit 1
dir=$(mktemp -d)
held() { pmset -g assertions | grep -q "on behalf of Process ID $1$"; }
drive() { # drive <exit status> <command...>
  want=$1; shift
  "$@" >"$dir/log" 2>&1 &
  pid=$!
  until held $pid; do kill -0 $pid 2>/dev/null || { cat "$dir/log"; echo "FAIL no hold: $*"; exit 1; }; sleep 1; done
  wait $pid; code=$?
  sleep 1
  held $pid && { echo "FAIL still held: $*"; exit 1; }
  [ $code = $want ] || { cat "$dir/log"; echo "FAIL exit $code: $*"; exit 1; }
  echo "ok   held, then released, exit $code, last line '$(tail -n 1 "$dir/log")': $*"
}
drive 0 node scripts/popups.mjs --no-shots --out "$dir/popups"
drive 1 node scripts/popups.mjs --no-shots --out "$dir/popups" --deadline 8
drive 0 node scripts/check-styles.mjs button
echo 'awake: ok'
EOF
```

Expect exit status 0, three `ok   held, then released` lines (the first ending `popups: ok`, the last `styles: ok`) and `awake: ok`. Ctrl-C, a kill, a failing exit and a `PATH` without `caffeinate` are in `node --test scripts/awake.test.mjs`, which `prove.sh` always runs ([eva-ui.md](eva-ui.md)).

## A reloading dev server and a slow machine

`popups.mjs`, `theme-switcher.mjs` and `a11y.mjs` share `scripts/reload-guard.mjs`. A dev server can reload every open page at any time (Vite does after optimising a dependency). The script then prints `<theme> <where> (/<page>): the page reloaded under the check, checking it again`, then what Vite printed since that page was opened (a `     vite: …` line for each, or `     vite logged nothing since the page was opened`), drops what it read and runs that step again from its own page load. After three reloaded attempts it prints `FAIL …: the page reloaded under all 3 attempts`, the same Vite lines, and exits 1. A page load has no time limit of its own: a page that never loads ends at `--deadline` (popups 240s, theme-switcher 200s), naming the step. A loaded machine may need a longer one.

Prove that in a throwaway copy of `HEAD`, one case at a time:

```sh
sh scripts/demo-check-mutation.sh popups-reload                # a reload as the modal opens: must pass
sh scripts/demo-check-mutation.sh popups-reload-tooltip        # between the modal and tooltip steps: must pass
sh scripts/demo-check-mutation.sh popups-reload-widgets        # in the widgets step: must pass
sh scripts/demo-check-mutation.sh popups-reload-on-screenshot  # as a screenshot is taken: must pass
sh scripts/demo-check-mutation.sh switcher-slow                # the first page takes 35s: must pass
sh scripts/demo-check-mutation.sh switcher-reload              # a reload as Tab is pressed: must pass
sh scripts/demo-check-mutation.sh switcher-reload-on-screenshot  # must pass
sh scripts/demo-check-mutation.sh popups-reload-in-load        # after a page's load, before the guard has marked it: must pass
sh scripts/demo-check-mutation.sh switcher-reload-in-load      # the same
sh scripts/demo-check-mutation.sh a11y-reload-in-load          # the same, for a11y.mjs
sh scripts/demo-check-mutation.sh popups-stuck                 # the dialog never opens: the check must fail
sh scripts/demo-check-mutation.sh popups-stuck-dropdown        # the dropdown never shows: it must fail
sh scripts/demo-check-mutation.sh switcher-ring                # no focus ring: it must fail
sh scripts/demo-check-mutation.sh popups-reload-always         # reloaded on every attempt: it must fail
sh scripts/demo-check-mutation.sh switcher-reload-always       # the same
sh scripts/demo-check-mutation.sh popups-never                 # a page that never loads: fails at --deadline
sh scripts/demo-check-mutation.sh switcher-never               # the same
```

Each ends `demo-check-mutation <case>: ok` with exit 0. A case that must fail also needs the script's own closing line (`popups: <n> failed` or `theme-switcher: <n> failure(s)`), so a crash does not count, and the `reload-always` cases need a give-up line for every theme and, in the switcher, every width. The two `never` cases run past Puppeteer's 180s protocol limit, which both scripts lift (`protocolTimeout: 0`), and also fail if the output says a page reloaded: `popups-never` takes about 11 minutes and `switcher-never` about 8, so give a recorded run `--timeout 900`. A second argument names a ref whose script and reload guard run against the same demo first; where the current one must pass, that one must fail. `623665b` is the last commit before the guard, and `d38b631` the last whose guard let a reload between a page's load and its marker through.

## The dev server leaves open pages alone

```sh
sh scripts/dev-reload-cold.sh            # this commit
sh scripts/dev-reload-cold.sh 5276e6e    # before the fix: must fail
```

In a throwaway copy, so with an empty Vite dependency cache, it opens every gallery page and `/components/button` in tabs that stay open, builds the four addons again (as `install`, `start`, `build`, `test` and `lint:types` do), then changes one `dist` file for real. Expect exit status 0, seven `ok   /<page>: 1 page load(s)` lines, nothing under `vite logged during the build:`, `ok   a changed dist file reloads an open page` and `dev-reload: ok` last, in about a minute. On `5276e6e` each page reads 2 or more loads, Vite logs `page reload …/packages/eva-ember/dist/index.js`, and it ends `dev-reload: <n> failed` with exit 1.

The cause: the build rewrites every `packages/*/dist` file, mostly with the content it had, and Vite reloads every page for the write. `demo-app/config/unchanged-dist.mjs` drops the update for a file whose content did not change.

## Theme switcher focus ring

The switcher scrolls sideways where it is wider than the page (Modern and Mono at 390px), and a scroller clips focus rings.

```sh
node scripts/theme-switcher.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"
```

Expect exit status 0 and `theme-switcher: ok` last, in under a minute. In all three themes at 1440px and 390px touch it Tabs forward and back over the theme buttons, checks that no ancestor or the viewport cuts any side of the ring, and that `/actions` and `/instruments` are no wider than the screen. Look at `theme-switcher/sheet-1440.png` and `sheet-390.png`: each button must show its ring on all four sides.

## Tab through every page

```sh
node scripts/a11y.mjs
```

Expect exit status 0 and `a11y: ok` last, in about a minute. It fails, with a `FAIL` line naming theme, page, component and element, when a tab stop has no accessible name, when its ring is not the one in `docs/COVERAGE.md` §I or paints no pixels, or when a control or a pointer-cursor element cannot be reached with Tab. `--list` prints every stop. Name pages to run only those.

On a slow machine it waits for each state it checks, within the run's `--deadline`. A reloaded page is checked again, as above (`<theme> <page>: the page reloaded under the check, checking it again`, three attempts at most). `arrows highlight no option` means that in the focused Choices list ArrowDown opened nothing, or a second ArrowDown did not move the highlight.

Prove that in a throwaway copy of `HEAD`, one case at a time:

```sh
sh scripts/a11y-mutation.sh deaf-list        # the list ignores the arrows: the check must fail
sh scripts/a11y-mutation.sh reload           # a reload shortly after the first load: it must pass
sh scripts/a11y-mutation.sh reload-on-list   # a reload while the list is walked: it must pass
sh scripts/a11y-mutation.sh reload-on-screenshot  # a reload as a screenshot is taken: it must pass
sh scripts/a11y-mutation.sh slow-list        # each arrow key arrives 2s late: it must pass
sh scripts/a11y-mutation.sh ring             # no focus ring in Original: it must fail
```

Each ends `a11y-mutation <case>: ok` with exit 0. The cases that must fail also need the closing `a11y: <n> failures`. A second argument names a ref whose `a11y.mjs` runs against the same demo first; on the reload cases it must fail, so `reload 73cffcd` and `reload-on-list 73cffcd` show the old script failing. The `reload` case reloads while the script's style sheet is loading, so `73cffcd` throws `Execution context was destroyed`. The three reload cases also need the new script to print that the page reloaded. `reload-on-screenshot 4f45bd1` shows a script that waits on the unanswered screenshot until its deadline, and takes about four minutes.

## Reduced motion

```sh
node scripts/reduced-motion.mjs
```

Expect exit status 0 and `reduced-motion: ok` last, after about eight minutes. One line per section and theme shows what moves without the setting and with it. Only `countdown` may still move under reduce. It also prints `bar-chart entry`, `line-chart entry`, `bar-chart spike` and `emergency takeover` lines, which fail when the named animation does not start without the setting or when anything moves under reduce. Logic Flow after INTRUSION is `node scripts/flow-motion.mjs <url of a running demo>`, which ends `flow motion: ok`.
