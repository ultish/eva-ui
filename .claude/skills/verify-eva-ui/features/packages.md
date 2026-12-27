# Packages and bundle size

Each of the five packages can be packed and understood on its own, and `docs/BUNDLE-SIZE.md` records what the built demo weighs. The checks here publish nothing; `.github/workflows/release.yml` does, on a version tag.

## Run

From the repo root:

```sh
sh -c 'pnpm install --offline --frozen-lockfile &&
node scripts/check-packages.mjs &&
pnpm --dir demo-app build &&
node scripts/first-visit.mjs &&
node scripts/bundle-size.mjs --check docs/BUNDLE-SIZE.md'
```

Under yagura: `yagura evidence run --page packages --timeout 900 -- sh -c '…'` with the same command.

## Expect

- `packages: ok`. The script runs `pnpm pack` for eva-daisyui, eva-ember, eva-ember-flow, eva-ember-topo and eva-ember-post into a temporary directory and checks each archive: `README.md`; a `LICENSE` that credits EVA-UI and holds the MIT permission text; description, licence, keywords, homepage, bugs and repository in `package.json`; every `exports` target present; README "Install" and "Setup" sections; and at least one example whose imports (named ones too) resolve inside the archive. It also checks `PLAN.md`: the README, licence and bundle size entries are ticked, and every open entry in Phase 6 and Housekeeping says `Owner:` or `Open:`.
- `first-visit: ok`. The script serves `demo-app/dist`, visits `/actions` with an empty cache and requires that no JavaScript file fetched holds a docs example's source or a description from the generated API data. It then follows "How to use" to `/components/button`, which must fetch more JavaScript holding both, show a preview, code and API entries. It then picks Meter in the sidebar, whose generated API data must have been loaded and be shown, and requires that nothing was requested from another origin. A `FAIL` line with exit 1 is a failure.
- Tables, then `bundle-size: ok`: the JavaScript a first visit to `/actions` transfers, raw and gzip sizes of JavaScript, CSS and fonts (Shippori Mincho apart), and the Shippori chunks each gallery page downloads in each theme. File and chunk counts must equal the document's; sizes may differ by 5%. If they differ because the app changed, record the new tables in `docs/BUNDLE-SIZE.md`.

Any line naming a package, `PLAN.md` or a table row, with exit 1, is a failure.

Needs Google Chrome (or `CHROME_PATH`). The script serves `demo-app/dist` itself on a free port.

## Getting started in a fresh app

```sh
sh -c 'pnpm install --offline --frozen-lockfile && node scripts/fresh-app.mjs'
```

Under yagura: `yagura evidence run --page packages --timeout 900 -- sh -c '…'`. It packs the packages, makes a new Ember app outside the workspace, follows `demo-app/app/docs/getting-started.json`, then builds, type-checks and renders it. Expect a JSON line with `"meter":true`, an Eva `token` and loaded `fonts`, `external requests: 0`, then `fresh-app: ok`. Needs the npm registry and Chrome.

Add `--screen fixtures/agent-screen` for the screen an agent built from the generated markdown alone: the form is filled and submitted, and the run expects a meter, chart paths and a toast holding the typed name.

## The browser checks exit at once

`first-visit.mjs`, `fresh-app.mjs` and `bundle-size.mjs` must not wait for a helper Chrome leaves behind ([component-docs.md](component-docs.md), "A passing run exits at once"):

```sh
sh -c 'set -e
pnpm install --offline --frozen-lockfile
pnpm --dir demo-app build
exits=.claude/skills/verify-eva-ui/exits.sh
sh $exits 0 "first-visit: ok" node scripts/first-visit.mjs
sh $exits 0 "bundle-size: ok" node scripts/bundle-size.mjs --check docs/BUNDLE-SIZE.md
sh $exits 0 "fresh-app: ok" node scripts/fresh-app.mjs'
```

Expect exit 0 and three `10s after the last line: 0;` lines. `fresh-app.mjs` needs the npm registry.

## Not checked by the script

Read each README once: what the package is for, and that the CSS and setup it names are what the package needs.
