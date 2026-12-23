# GitHub Pages

The demo is published at https://ultish.github.io/eva-ui/ by `.github/workflows/pages.yml`, on every push to `main` and on manual dispatch. GitHub Pages serves it from `/eva-ui/` with no rewrite rules.

## Run

From the repo root:

```sh
sh -c 'pnpm install --offline --frozen-lockfile &&
node scripts/pages-check.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"'
```

Under yagura: `yagura evidence run --page pages --timeout 900 -- sh -c '…'` with the same command. Needs Google Chrome: the installed one, macOS or Linux, or `CHROME_PATH`. No network.

`pages-check.mjs` builds with `EVA_BASE_PATH=/eva-ui/ pnpm --dir demo-app build:pages`, serves `demo-app/dist` as GitHub Pages would (files under `/eva-ui/` only, `x.html` for `/x`, `404.html` for anything unknown, nothing at `/`) and drives it. `--dist <dir>` drives a build that is already there. It leaves `demo-app/dist` built for the subpath; run `pnpm --dir demo-app build` to get the root build back.

## Expect

Every line is `ok`, the last is `pages-check: ok`, exit 0. The lines cover: nothing at `/`; every gallery and docs route returns 200 with the app and renders; the overview, the five galleries and Instruments, the docs landing page, getting started and six component pages load with no failed request and no console error; fonts and every link on those pages are under `/eva-ui/`; `components/meter?theme=eva-mono#api` lands on its section, opened and refreshed; the Topo Map heightmap and tiles load; every markdown link opens; `llms.txt` and each file it lists are served; an unknown path returns 404 with "Page not found" and a link home.

## The check exits at once

`pages-check.mjs` must not wait for a helper Chrome leaves behind, or a pull request check and a deploy hang after `pages-check: ok` ([component-docs.md](component-docs.md), "A passing run exits at once"):

```sh
sh -c 'pnpm install --offline --frozen-lockfile &&
sh .claude/skills/verify-eva-ui/exits.sh 0 "pages-check: ok" node scripts/pages-check.mjs'
```

Expect exit 0, the `ok` lines, then `10s after the last line: 0;` ending `pages-check: ok`.

## In the workflows

The check runs on GitHub in two places. On every pull request and push to `main`, `.github/workflows/ci.yml` has a job of its own, `Subpath check`, which builds with `EVA_BASE_PATH=/eva-ui/` and runs `pages-check.mjs --dist demo-app/dist`. `.github/workflows/pages.yml` runs the same check in its `Build` job, on the build it is about to publish, between the build and the upload. A non-zero exit stops the upload, so the deploy job does not run.

```sh
sh .claude/skills/verify-eva-ui/ci.sh pages
```

It reads the commands out of both workflows' `run:` lines and runs them in a throwaway clone of `HEAD`, so commit first. Under yagura: `yagura evidence run --page pages --timeout 1500 -- sh …`. Expect an `ok` line for each workflow's shape, then `ci.yml` and `pages.yml` each `exit 0, … ok lines, pages-check: ok`, then, with the Topo Map heightmap put at `/topo/heightmap.png` in the clone, each a non-zero exit and a `FAIL` line naming that request, then `ci pages: ok` and exit 0.

## The live site

A run here does not show the live site. It needs Settings > Pages > Source: GitHub Actions, set once, and a merge to `main`. Then look at the Pages workflow's run on GitHub and open https://ultish.github.io/eva-ui/components/meter?theme=eva-mono#api.
