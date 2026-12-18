# eva-ui as a whole

A fresh checkout installs, passes its tests, types and token contract, matches the committed style oracle, and its popups work from the mouse and the keyboard.

## Sub-features

- `build-and-tests` install, demo tests, `pnpm lint:types`, contract check.
- `styles` `pnpm check:styles`: reference CSS against the compiled theme. See [compare-with-live.md](compare-with-live.md).
- `popups-keyboard` popups open by mouse and keyboard, without gallery screenshots.
- `phone` no demo page is wider than a 390px touch screen.
- `serial` the three browser scripts run the themes in parallel; `--serial` runs them one at a time (see below).

## How to get to it (user POV)

- Open the demo (`SKILL.md`, Launch) and go to Actions for the buttons.

## Driving it with prove.sh

Preconditions: Chrome. No access to `www.ff.bio`. No server needs to be running, and one that is running is left alone. The script holds its own extra dev server up while popups run, to prove that.

```sh
sh .claude/skills/verify-eva-ui/prove.sh
```

Expect, in order, and exit status 0:

- the demo tests report `# fail  0` and end `# ok`;
  They include `Acceptance | touch behaviour`, which fails when a pressable control on a demo page (connector bars and `.btn` among them) loses `touch-action: manipulation` or the transparent tap highlight;
- `progress: ok`, the last line of the demo tests: `scripts/progress.mjs` measures the track, fill and grey of the daisyUI progress bars from screenshot pixels in all three themes, one `ok` line each;
- `contract: ok`;
- `styles: ok`;
- `popups: ok`, after the check lines described in [popups-and-keyboard.md](popups-and-keyboard.md). prove.sh passes `--no-shots`, so there are no gallery PNGs;
- `phone: ok`, after one `ok` line for each page in each theme;
- `ok   the dev server that was running is still up` (absent if a server you started earlier already held vite's lock);
- `verify-eva-ui: ok`.

The style oracle is `fixtures/style/oracle/*.json`, already in the repo. prove.sh writes the popups log to `$YAGURA_EVIDENCE` (or a new temporary directory, printed at the end).

## Parallel themes and `--serial`

`pnpm check:styles`, `node scripts/popups.mjs` and `node scripts/phone.mjs` run the three themes at once, one headless Chrome each; the checks inside a theme stay in order. Each prints its result lines in theme order, so the pass/fail lines are the same however the themes ran. Only the `step:` lines interleave.

On a loaded machine, where three Chromes make timing-based checks flaky or hit a deadline, run the themes one at a time:

```sh
pnpm check:styles --serial
node scripts/popups.mjs --no-shots --serial
node scripts/phone.mjs --serial
EVA_SERIAL=1 sh .claude/skills/verify-eva-ui/prove.sh   # the same for every script prove.sh runs
```

Proof: `node scripts/themes-parallel.mjs phone popups check-styles` runs each script by default and with `--serial`, then expects exit 0 from both, a peak of 3 Chrome browsers by default and 1 with `--serial`, and identical result lines. It ends `themes-parallel: ok`. It takes about as long as both modes together, five minutes or more.

## Gotchas

- The demo tests check structure, computed styles and loaded fonts in headless Chrome. They do not compare with the live site and cannot use `:hover` or the select picker. Parts in a browser shadow tree, such as a progress fill, are measured from pixels by `scripts/progress.mjs`.
- `WARN components.css: literal #0000` above `contract: ok` is expected.
- `pnpm install` builds `packages/eva-ember`; after editing its source, build it again before a browser check.
