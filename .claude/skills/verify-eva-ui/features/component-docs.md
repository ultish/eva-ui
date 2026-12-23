# Component docs

Every specimen on Actions, Forms, Feedback, Data and Navigation, and the instrument and chart specimens on Instruments, has a detail page at `/components/<slug>`, reached from the specimen or from the sidebar of the Docs area (`/components`); the theme service page is reached from the overview. The same content is served as markdown (`/llms.txt`, `/docs/<slug>.md`) and packed with the package that owns the component. `docs/COMPONENT-DOCS.md` says how to add a page.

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

- The tests pass: they show the check failing for an argument with no description, a description cut off by a bare `@name`, and stale generated docs, and that each page says to set the theme.
- `docs: ok`, after a list of public components that have no page yet. The list is a report and does not fail the check.
- `component-docs: ok`. The script serves `demo-app/dist` on a free port, blocks every request to another host, and walks the five galleries: every specimen links to a page. On Instruments, Meter and the 17 instrument and chart specimens link to their own page, and the Phase Plot specimen links the sync model page (the other addons' widgets there have no page). For each page: the link reaches it by keyboard; in all three themes at 1440 and 390 it has one live preview, every how-to-use section with no live control in that part, no horizontal page overflow, and every other page in the sidebar (1440) or through the picker button (390); Tab and Enter copy each how-to-use code block and, through the example and Preview / Code tabs, each example's source; `/llms.txt` links its markdown file and it is served. For Button and Toast, and Meter, a link followed from part way down starts with the title in view, and Back returns to the same scroll position. The sidebar keeps its scroll position from one page to the next. Each `/components/meter#<section>` address and each "On this page" link lands on its section, and Back then leaves the component. The landing page `/components` fits in every theme and width. `pnpm pack` of eva-daisyui and eva-ember lists that package's own markdown files.
- Screenshots of each page, theme and width are in the output directory. Look at them.

The drive takes about ten to fifteen minutes. Needs Google Chrome (or `CHROME_PATH`). No network.
