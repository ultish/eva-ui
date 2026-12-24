# Docs page widths

The docs landing page, Getting started and Eva class names use the whole content column beside the sidebar. Only their paragraphs stop at a maximum width, set in rem so it is the same under every theme's font.

## Run

From the repo root:

```sh
sh -c 'pnpm install --offline --frozen-lockfile &&
pnpm --dir demo-app build &&
node scripts/docs-width.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"'
```

Under yagura: `yagura evidence run --page docs-width --timeout 900 -- sh -c '…'` with the same command. Needs Google Chrome (or `CHROME_PATH`). No network.

## Expect

- `docs-width: ok`, with no `FAIL` line, and exit 0. In all three themes:
  - At 1440, the Start here card, the search box, the component index, the class lists and every code block are as wide as the content column.
  - At 1440, every paragraph on the three pages has the same `max-width`, in all themes.
  - The component index has two or more columns at 1440 and one at 390. It reads in alphabetical order down each column, and real Tab presses follow that order.
  - At 1440, 1024 and 390 no page scrolls sideways. Long code lines scroll inside their own block.
  - A component page keeps its 224px sidebar and 976px column, and a gallery page its 976px width.
- Screenshots of the three pages in each theme at 1440 and 390 are in the output directory. Look at them.
- Search, Enter and Escape on the component index are covered by the demo tests (`demo-app/tests/acceptance/docs-test.ts`).
