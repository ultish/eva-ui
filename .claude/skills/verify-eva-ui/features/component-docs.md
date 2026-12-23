# Component docs

Every specimen on Actions, Forms, Feedback, Data and Navigation, and the instrument and chart specimens on Instruments, has a detail page at `/components/<slug>`, reached from the specimen; the theme service page is reached from the overview. The same content is served as markdown (`/llms.txt`, `/docs/<slug>.md`) and packed with the package that owns the component. `docs/COMPONENT-DOCS.md` says how to add a page.

## Run

From the repo root:

```sh
sh -c 'pnpm install --offline --frozen-lockfile &&
node --test scripts/docs.test.mjs &&
node scripts/docs.mjs check &&
pnpm --dir demo-app build &&
node scripts/component-docs.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"'
```

Under yagura: `yagura evidence run --page component-docs --timeout 900 -- sh -c '…'` with the same command.

## Expect

- The tests pass: they show the check failing for an argument with no description and for stale generated docs, and that each page says to set the theme.
- `docs: ok`, after a list of public components that have no page yet. The list is a report and does not fail the check.
- `component-docs: ok`. The script serves `demo-app/dist` on a free port, blocks every request to another host, and walks the five galleries: every specimen links to a page. On Instruments, Meter and the 17 instrument and chart specimens link to their own page, and the Phase Plot specimen links the sync model page (the other addons' widgets there have no page). For each page: the link reaches it by keyboard; every section is there; Tab reaches each copy button and Enter copies the shown source; no horizontal page overflow at 1440 and 390 in all three themes; `/llms.txt` links its markdown file and it is served; `pnpm pack` of eva-daisyui and eva-ember lists that package's own markdown files. For Button and Toast, and Meter, a link followed from part way down starts with the title in view, and Back returns to the same scroll position.
- Screenshots of each page, theme and width are in the output directory. Look at them.

Needs Google Chrome (or `CHROME_PATH`). No network.
