# Component docs

Every gallery specimen and every public component, service and modifier has a detail page at `/components/<slug>`, reached from the specimen or from the sidebar of the Docs area (`/components`); the theme service page is reached from the overview. The same content is served as markdown (`/llms.txt`, `/docs/<slug>.md`) and packed with the package that owns the component. `docs/COMPONENT-DOCS.md` says how to add a page.

## Run

From the repo root:

```sh
sh -c 'pnpm install --offline --frozen-lockfile &&
node --test scripts/docs.test.mjs &&
node scripts/docs.mjs check &&
pnpm --dir demo-app build &&
node scripts/component-docs.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"'
```

Under yagura: `yagura evidence run --page component-docs --timeout 1500 -- sh -c '…'` with the same command.

## Expect

- The tests pass: they show the check failing for an argument with no description, a description cut off by a bare `@name`, and stale generated docs, that each page says to set the theme, that anything public or any specimen without a page fails it, and that the map, flow and post layer pages name every argument, model and preset.
- `docs: ok`. A `no page yet:` line is a failure.
- `component-docs: ok`. The script serves `demo-app/dist` on a free port, blocks every request to another host, and walks the five galleries: every specimen links to a page. On Instruments, Meter and the 17 instrument and chart specimens link to their own page, and the Phase Plot specimen links the sync model page and Logic Flow, System Map and Topo Map link to theirs; the post layer page is reached from the docs area. For each page: the link reaches it by keyboard; in all three themes at 1440 and 390 it has one live preview, every how-to-use section with no live control in that part, no horizontal page overflow, code blocks that stand out (below), and every other page in the sidebar (1440) or through the picker button (390); Tab and Enter copy each how-to-use code block and, through the example and Preview / Code tabs, each example's source; `/llms.txt` links its markdown file and it is served. For Button and Toast, and Meter, a link followed from part way down starts with the title in view, and Back returns to the same scroll position, as do a reload and Back from another document on the Button, Meter and index pages. At 1440 and 390, Button (from Actions) and Meter (from Forms) are scrolled, left by a gallery link, and the gallery is reloaded so the docs data has to load again: Back returns to the same scroll position, within 2px. So does Forward, after such a reload, into the Button page, the Meter page and the index. The sidebar keeps its scroll position from one page to the next. Each `/components/meter#<section>` address and each "On this page" link lands on its section, and Back then leaves the component. The landing page `/components` fits in every theme and width. `pnpm pack` of each of the five packages lists that package's own markdown files. The demo tests cover the component index (search by any name, Enter, Escape) and the getting started page.
- A code block stands out when its fill is not the colour behind it, all four edges are at least 1px and 1.3:1 against that colour, and its text is at least 4.5:1 on the fill. A long line scrolls inside the block, which stays inside the screen. This is checked on every component page and, in a full run, on Getting started and Eva class names, where at least one block scrolls at 390.
- A live example box has the same edge: on every component page, with each of its examples chosen in turn, in all three themes at 1440 and 390, all four edges are at least 1px and 1.3:1 against the colour behind the box, in the computed border colour of that page's code blocks. The box has no fill of its own, so the example sits on the page colour.
- Screenshots of each page, theme and width are in the output directory. Look at them.

Needs Google Chrome (or `CHROME_PATH`). No network.

## Parts, modes and times

The script splits its checks into parts that share nothing (one per component page, the gallery walk that finds those pages and so runs first, the three kinds of scroll and section check, the picker, the sidebar per theme, the landing page, the served markdown and the packed docs). Three headless Chrome processes take the parts in turn. They are separate processes so that each has its own keyboard focus and clipboard (two headless Chromes do not share one, and neither touches the system clipboard). Each part's lines are printed together, followed by `part <name>: <seconds>s`.

```sh
node scripts/component-docs.mjs button meter   # only those pages: gallery link, themes and widths, copy, served markdown
node scripts/component-docs.mjs --scroll       # only scroll position, reload, Back and section addresses
node scripts/component-docs.mjs --nav          # sidebar and picker navigation, and the checks that need no walk
node scripts/component-docs.mjs --serial       # the same parts one at a time in one Chrome (also EVA_SERIAL=1)
node scripts/component-docs.mjs --dist <dir>   # check another copy of the build
```

A name is a page's slug. An unknown one, two modes at once, or an unknown flag exits 2 and lists the names. Use names or `--scroll` for a quick answer; only the run with none of them is the whole check.

Measured on a 12-core Mac that other agents were also using, one build, `pnpm --dir demo-app build` not counted, the runs one straight after another:

| run | wall time | load average (1 min, before and after) |
| --- | --- | --- |
| starting version (5da6c68), one Chrome | 864 s | 16 and 14 |
| full run, three Chromes | 337 s | 14 and 18 |
| full run, again | 376 s | 17 and 138 |
| full run, a third time | 347 s | 136 and 18 |
| `button meter` | about 30 s | about 10 |

All four full runs printed the same 1191 `ok` lines, measured numbers aside, and wrote the same 367 screenshot names. Both counts grow with the pages: a `--serial` run on 2026-12-24 (75b48bd) printed 1563 `ok` lines, wrote 379 screenshots and took 844 s, at a load average of 8 to 14.

## A fault fails the run

This damages scratch copies of the build: Meter loses its preview, Badge copies something other than the source it shows, and in the second copy no page has an "On this page" list, which makes a part throw. After `pnpm --dir demo-app build`:

```sh
T=$(mktemp -d); mkdir "$T/fault" "$T/throw" "$T/tmp"
cp -R demo-app/dist/. "$T/fault"; cp -R demo-app/dist/. "$T/throw"
node -e '
const fs = require("fs");
const damage = (dir, code) => {
  const file = `${dir}/index.html`;
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("<head>", `<head><script>${code}</script>`));
};
damage(process.argv[1], `
  new MutationObserver(() => {
    if (location.pathname === "/components/meter") document.querySelector("[data-example-preview]")?.removeAttribute("data-example-preview");
  }).observe(document, { childList: true, subtree: true });
  const write = navigator.clipboard.writeText.bind(navigator.clipboard);
  navigator.clipboard.writeText = (text) => write(location.pathname === "/components/badge" && text ? text + " " : text);
`);
damage(process.argv[2], `
  new MutationObserver(() => document.querySelector("nav[aria-label=\\"On this page\\"]")?.removeAttribute("aria-label"))
    .observe(document, { childList: true, subtree: true });
`);
' "$T/fault" "$T/throw"

node scripts/component-docs.mjs --dist "$T/fault" --out "$T/shots" >"$T/fault.log" 2>&1; fault=$?
TMPDIR="$T/tmp" node scripts/component-docs.mjs --dist "$T/throw" --out "$T/shots2" >"$T/throw.log" 2>&1; thrown=$?
grep -E '^FAIL|^component-docs' "$T/fault.log" "$T/throw.log" | cut -c1-200
left=$(pgrep -f "$T/tmp" | wc -l | tr -d ' ')
echo "fault exit $fault, throw exit $thrown, processes left $left"
test "$fault" = 1 && test "$thrown" = 1 && test "$left" = 0 &&
  grep -q '^FAIL meter eva-original 1440: .*0 preview' "$T/fault.log" &&
  grep -q '^FAIL badge: Tab and Enter copy the shown source' "$T/fault.log" &&
  grep -q '^FAIL part scroll: section addresses threw' "$T/throw.log"
```

Expect the last command to exit 0, after `fault exit 1, throw exit 1, processes left 0`. The Chrome profiles are made under `TMPDIR`, so a Chrome this run left behind would show in the count.

## A passing run exits at once

Chrome starts helpers (crash handler, updater) that can outlive it and keep the script's end of the browser's stderr open. The script must not wait for them. `exits.sh` stands a `sleep` that each Chrome leaves behind, holding that pipe, in for them, and pipes the output to a file. It is shared: every script in `scripts/` that launches Chrome can be driven with it. After `pnpm --dir demo-app build`:

```sh
sh .claude/skills/verify-eva-ui/exits.sh 0 'component-docs: ok' node scripts/component-docs.mjs kbd --out "$(mktemp -d)"
```

Expect exit 0, after a line `== …: 10s after the last line: 0; … pipe holder(s); component-docs: ok`. `still running` there is the failure.

## Sidebar and picker navigation

The whole drive runs these too. To run them alone, with the drive's other checks that need no walk through every page (among them the sidebar keeping its scroll position and Back returning to the page's), after `pnpm --dir demo-app build`:

```sh
node scripts/component-docs.mjs --nav --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"
```

Expect exit status 0 and `component-docs: ok` last. In all three themes at 1440x900, every `/components/<slug>` opened directly has its `aria-current` sidebar entry inside both the screen and the list's scroll box, with the page at the top; so do Topo Map and the sync model reached from the foot of Instruments. At 390x844, choosing a page in the picker, by Enter on a link or by Enter in the filter, closes the picker and focuses the new page's title, in view. That includes choosing the page already shown.
