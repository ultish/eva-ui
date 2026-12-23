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
- `component-docs: ok`. The script serves `demo-app/dist` on a free port, blocks every request to another host, and walks the five galleries: every specimen links to a page. On Instruments, Meter and the 17 instrument and chart specimens link to their own page, and the Phase Plot specimen links the sync model page and Logic Flow, System Map and Topo Map link to theirs; the post layer page is reached from the docs area. For each page: the link reaches it by keyboard; in all three themes at 1440 and 390 it has one live preview, every how-to-use section with no live control in that part, no horizontal page overflow, and every other page in the sidebar (1440) or through the picker button (390); Tab and Enter copy each how-to-use code block and, through the example and Preview / Code tabs, each example's source; `/llms.txt` links its markdown file and it is served. For Button and Toast, and Meter, a link followed from part way down starts with the title in view, and Back returns to the same scroll position, as do a reload and Back from another document on the Button, Meter and index pages. At 1440 and 390, Button (from Actions) and Meter (from Forms) are scrolled, left by a gallery link, and the gallery is reloaded so the docs data has to load again: Back returns to the same scroll position, within 2px. So does Forward, after such a reload, into the Button page, the Meter page and the index. The sidebar keeps its scroll position from one page to the next. Each `/components/meter#<section>` address and each "On this page" link lands on its section, and Back then leaves the component. The landing page `/components` fits in every theme and width. `pnpm pack` of each of the five packages lists that package's own markdown files. The demo tests cover the component index (search by any name, Enter, Escape) and the getting started page.
- Screenshots of each page, theme and width are in the output directory. Look at them.

The drive takes about ten to fifteen minutes. Needs Google Chrome (or `CHROME_PATH`). No network.

## Sidebar and picker navigation

The whole drive runs these first. To run them alone, with the drive's other checks that need no walk through every page (among them the sidebar keeping its scroll position and Back returning to the page's), after `pnpm --dir demo-app build`:

```sh
node scripts/component-docs.mjs --nav --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"
```

Expect exit status 0 and `component-docs: ok` last, in a few minutes. In all three themes at 1440x900, every `/components/<slug>` opened directly has its `aria-current` sidebar entry inside both the screen and the list's scroll box, with the page at the top; so do Topo Map and the sync model reached from the foot of Instruments. At 390x844, choosing a page in the picker, by Enter on a link or by Enter in the filter, closes the picker and focuses the new page's title, in view. That includes choosing the page already shown.
