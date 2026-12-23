# Docs section links

Index, Getting started and Eva class names are the primary navigation of the Docs area (`/components`), in a `Documentation` nav above the component list. The docs landing page opens with a Getting started button, and the Overview page (`/`) links to it and to the component index.

## Run

From the repo root:

```sh
sh -c 'pnpm install --offline --frozen-lockfile &&
pnpm --dir demo-app build &&
node scripts/docs-nav.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"'
```

Under yagura: `yagura evidence run --page docs-nav --timeout 900 -- sh -c '…'` with the same command. Needs Google Chrome (or `CHROME_PATH`). No network.

## Expect

- `docs-nav: ok`, with no `FAIL` line, and exit 0. In all three themes at 1440 and 390:
  - On the index, Getting started, Eva class names and a component page, the three entries are full size (16px text or larger, 40px or taller, not underlined), at least 8px from the component list (the picker button at 390, not opened), with no sideways overflow.
  - The current page's entry, and no other, has `aria-current="page"`, a fill of its own and a bar at its start. On a component page none has. Following an entry moves the mark.
  - Real Tab presses reach each entry, with a focus ring.
  - The landing page has a primary Getting started button on screen and a secondary Eva class names button. The Overview page has a primary Getting started button and a secondary component index button.
- Screenshots of the landing, Getting started and Overview pages in each theme and width are in the output directory. Look at them: the entries stand out from body text.
