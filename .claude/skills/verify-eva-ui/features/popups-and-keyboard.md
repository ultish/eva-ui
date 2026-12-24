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

Without `--no-shots`, the directory holds `<theme>-page-<route>.png` for every gallery page, and `<theme>-{modal,tooltip,dropdown,select,popover,alert-dialog,toast,segmented,toggle-group,input-group,topo-fullscreen,topo-region}.png`.

## Gotchas

- CSS `:hover` and the select picker react only to real input, so test helpers and `element.click()` in the console prove nothing about them.
- Chrome does not open a closed select with Enter.
- Dropdown and tooltip have no scripted keyboard check yet.
- Park the mouse before checking that a tooltip is hidden.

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

On a slow machine it waits for each state it checks, within the run's `--deadline`. A dev server can reload every open page at any time (Vite does after optimising a dependency); the script then prints `<theme> <page>: the page reloaded under the check, checking it again`, drops what it read and checks that page once more, three attempts at most. `arrows highlight no option` means that in the focused Choices list ArrowDown opened nothing, or a second ArrowDown did not move the highlight.

Prove that in a throwaway copy of `HEAD`, one case at a time:

```sh
sh scripts/a11y-mutation.sh deaf-list        # the list ignores the arrows: the check must fail
sh scripts/a11y-mutation.sh reload           # a reload shortly after the first load: it must pass
sh scripts/a11y-mutation.sh reload-on-list   # a reload while the list is walked: it must pass
sh scripts/a11y-mutation.sh reload-on-screenshot  # a reload as a screenshot is taken: it must pass
sh scripts/a11y-mutation.sh slow-list        # each arrow key arrives 2s late: it must pass
sh scripts/a11y-mutation.sh ring             # no focus ring in Original: it must fail
```

Each ends `a11y-mutation <case>: ok` with exit 0. A second argument names a ref whose `a11y.mjs` runs against the same demo first; on the reload cases it must fail, so `reload 73cffcd` and `reload-on-list 73cffcd` show the old script failing. The `reload` case times its reload by the clock, so `73cffcd` throws whatever it lands on: `Execution context was destroyed`, `Node with given id does not belong to the document`, or, after three minutes, `Page.captureScreenshot timed out`. `reload-on-screenshot 4f45bd1` shows a script that waits on the unanswered screenshot until its deadline, and takes about four minutes.

## Reduced motion

```sh
node scripts/reduced-motion.mjs
```

Expect exit status 0 and `reduced-motion: ok` last, after about eight minutes. One line per section and theme shows what moves without the setting and with it. Only `countdown` may still move under reduce. It also prints `bar-chart entry`, `line-chart entry`, `bar-chart spike` and `emergency takeover` lines, which fail when the named animation does not start without the setting or when anything moves under reduce. Logic Flow after INTRUSION is `node scripts/flow-motion.mjs <url of a running demo>`, which ends `flow motion: ok`.
