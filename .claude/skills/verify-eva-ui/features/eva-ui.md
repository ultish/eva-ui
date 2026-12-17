# eva-ui as a whole

A fresh checkout installs, passes its tests, types and token contract, matches the committed style oracle, and its popups work from the mouse and the keyboard.

## Sub-features

- `build-and-tests` install, demo tests, `pnpm lint:types`, contract check.
- `styles` `pnpm check:styles`: reference CSS against the compiled theme. See [compare-with-live.md](compare-with-live.md).
- `popups-keyboard` popups open by mouse and keyboard, without gallery screenshots.
- `phone` no demo page is wider than a 390px touch screen.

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

## Gotchas

- The demo tests check structure, computed styles and loaded fonts in headless Chrome. They do not compare with the live site and cannot use `:hover` or the select picker. Parts in a browser shadow tree, such as a progress fill, are measured from pixels by `scripts/progress.mjs`.
- `WARN components.css: literal #0000` above `contract: ok` is expected.
- `pnpm install` builds `packages/eva-ember`; after editing its source, build it again before a browser check.
