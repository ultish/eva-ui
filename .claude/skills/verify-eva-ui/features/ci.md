# CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`: install from the lockfile, `pnpm --dir demo-app lint`, `pnpm -r lint:types` (demo-app and the four addons), `pnpm check:contract`, `pnpm check:gaps`, the docs check (`scripts/docs.test.mjs`, then `pnpm check:docs`), then `pnpm --dir demo-app test`. A second job, `Subpath check`, builds the demo for GitHub Pages' `/eva-ui/` and runs `scripts/pages-check.mjs` on it ([pages.md](pages.md)), apart so that the first job takes no longer. pnpm's version comes from `packageManager` in the root `package.json`.

`pnpm check:styles` is not in CI: its oracles (`fixtures/style/oracle`) were measured with macOS Chrome, and font metrics on Linux may differ. Run it on a Mac after a CSS change. `popups.mjs`, `states.mjs` and `phone.mjs` are not in CI either; `prove.sh` runs them.

## Sub-features

- `pass` the workflow exists with both triggers and no second pnpm pin, `demo-app/.github` is gone, and each step's command passes.
- `breaks` each step's command exits non-zero when its check fails. The subpath check's failure is driven by `ci.sh pages` ([pages.md](pages.md)).
- `grey` `scripts/progress.mjs` allows 1 per channel on Original's translucent grey fill, and nothing on Modern's and Mono's opaque ones.
- `spikes` the topo map's Spikes toggle test fails when the switch does nothing.

## Driving it

These read the commands out of the workflow's `run:` lines and run them in a throwaway clone of `HEAD`, so commit first. Needs Chrome for the tests. No network beyond the package registry.

```sh
sh .claude/skills/verify-eva-ui/ci.sh pass
```

Expect one `ok` line for the workflow's shape, then `Install`, `Lint`, `Types`, `Token contract`, `Gap check`, `Docs check`, `Demo tests`, `Build for Pages` and `Subpath check`, then `ci pass: ok` and exit 0.

```sh
sh .claude/skills/verify-eva-ui/ci.sh breaks
```

Expect, after the install line, one line per check with a non-zero exit code and the reason: `Lint` (`no-unused-vars`, an unused variable added), `Types` (`TS2322` in an addon's source), `Demo tests` (`not ok … ci-break`, a failing test, run alone through `EVA_TEST_FILTER`), `Token contract` (`contract: FAILED`, a literal colour in `themes.css`) `Gap check` (`gap with no row`, a row removed from `docs/COVERAGE.md`) and `Docs check` (`has no description`, a Meter argument's comment removed). It ends `ci breaks: ok` and exits 0.

```sh
sh .claude/skills/verify-eva-ui/ci.sh nogpu
```

Expect the install line, the test counts with `# skip  0` and `# fail  0`, the three `grey fill` lines of `progress.mjs`, then `ci nogpu: ok`. `progress: ok` is required too. Both browsers are denied the GPU: testem's and the one `progress.mjs` launches.

```sh
sh .claude/skills/verify-eva-ui/ci.sh grey
```

Original's grey is `--eu-muted`, 62% over the page background, so the painted byte depends on how the rasteriser rounds (the Linux runner paints `153,145,137`, macOS `153,145,138`). Expect the install line, then one `ok` line each: as committed passes, alpha 0.62 changed to 0.60 fails, `153,145,137` passes, `153,145,136` fails, and 1 off in Modern or in Mono fails; then `ci grey: ok`.

```sh
sh .claude/skills/verify-eva-ui/ci.sh spikes
```

Runs the `topo map geo gallery` tests with the GPU and without, as committed and with the demo's Spikes switch disconnected (the spikes drawn even when it is off). Expect the install line, then `GPU, as committed: pass`, `GPU, Spikes switch does nothing: fail` with `Spikes off draws no spike (… pixels)`, the same two for `no GPU`, then `ci spikes: ok` and exit 0.

## On GitHub

A local run does not show that the Linux runner passes. Read the pull request's checks on GitHub: the jobs `Lint, types, tests` and `Subpath check` must be green. Testem's Chrome there has no GPU, so WebGL is SwiftShader's (`--enable-unsafe-swiftshader` in `demo-app/testem.cjs`).

To reproduce a failure of that job on a Mac, add `'--disable-gpu',` after `'--headless',` in `demo-app/testem.cjs`, run `CI=true pnpm test` in `demo-app`, and take the flag out again. `EVA_TEST_FILTER` narrows the run to the failing modules. `sh .claude/skills/verify-eva-ui/ci.sh nogpu` does the whole run that way in a throwaway clone.
