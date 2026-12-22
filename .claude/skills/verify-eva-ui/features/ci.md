# CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`: install from the lockfile, `pnpm --dir demo-app lint`, `pnpm -r lint:types` (demo-app and the four addons), `pnpm check:contract`, `pnpm check:gaps`, then `pnpm --dir demo-app test`. pnpm's version comes from `packageManager` in the root `package.json`.

`pnpm check:styles` is not in CI: its oracles (`fixtures/style/oracle`) were measured with macOS Chrome, and font metrics on Linux may differ. Run it on a Mac after a CSS change. `popups.mjs`, `states.mjs` and `phone.mjs` are not in CI either; `prove.sh` runs them.

## Sub-features

- `pass` the workflow exists with both triggers and no second pnpm pin, `demo-app/.github` is gone, and each step's command passes.
- `breaks` each step's command exits non-zero when its check fails.

## Driving it

Both read the commands out of the workflow's `run:` lines and run them in a throwaway clone of `HEAD`, so commit first. Needs Chrome for the tests. No network beyond the package registry.

```sh
sh .claude/skills/verify-eva-ui/ci.sh pass
```

Expect one `ok` line for the workflow's shape, then `Install`, `Lint`, `Types`, `Token contract`, `Gap check` and `Demo tests`, then `ci pass: ok` and exit 0.

```sh
sh .claude/skills/verify-eva-ui/ci.sh breaks
```

Expect, after the install line, one line per check with a non-zero exit code and the reason: `Lint` (`no-unused-vars`, an unused variable added), `Types` (`TS2322` in an addon's source), `Demo tests` (`not ok … ci-break`, a failing test, run alone through `EVA_TEST_FILTER`), `Token contract` (`contract: FAILED`, a literal colour in `themes.css`) and `Gap check` (`gap with no row`, a row removed from `docs/COVERAGE.md`). It ends `ci breaks: ok` and exits 0.

```sh
sh .claude/skills/verify-eva-ui/ci.sh nogpu
```

Expect the install line, the test counts with `# skip  0` and `# fail  0`, then `ci nogpu: ok`. `progress: ok` is required too.

## On GitHub

A local run does not show that the Linux runner passes. Read the pull request's checks on GitHub: the job `Lint, types, tests` must be green. Testem's Chrome there has no GPU, so WebGL is SwiftShader's (`--enable-unsafe-swiftshader` in `demo-app/testem.cjs`).

To reproduce a failure of that job on a Mac, add `'--disable-gpu',` after `'--headless',` in `demo-app/testem.cjs`, run `CI=true pnpm test` in `demo-app`, and take the flag out again. `EVA_TEST_FILTER` narrows the run to the failing modules. `sh .claude/skills/verify-eva-ui/ci.sh nogpu` does the whole run that way in a throwaway clone.
