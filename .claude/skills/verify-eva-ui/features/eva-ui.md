# eva-ui as a whole

A fresh checkout installs, passes its tests, types and token contract, renders the gallery in three themes, and its button matches what you can compare on the live Eva page.

## Sub-features

- `build-and-tests` install, demo tests, `pnpm lint:types`, contract check.
- `button-compare` demo and live button at 1440px and at 390px with touch.
- `popups-keyboard` popups open by mouse and keyboard.
- `phone` no demo page is wider than a 390px touch screen.

## How to get to it (user POV)

- Open the demo (`SKILL.md`, Launch) and go to Actions for the buttons.

## Driving it with prove.sh

Preconditions: Chrome, network access to `www.ff.bio`. No server needs to be running, and one that is running is left alone. The script holds its own extra dev server up while the browser scripts run, to prove that.

```sh
sh .claude/skills/verify-eva-ui/prove.sh
```

Expect, in order, and exit status 0:

- the demo tests report `# fail  0` and end `# ok`;
- `progress: ok`, the last line of the demo tests: `scripts/progress.mjs` measures the track, fill and grey of the daisyUI progress bars from screenshot pixels in all three themes, one `ok` line each;
- `contract: ok`;
- `screenshots: ok`;
- `popups: ok`, after the check lines described in [popups-and-keyboard.md](popups-and-keyboard.md);
- `phone: ok`, after one `ok` line for each page in each theme;
- `ok   the dev server that was running is still up` (absent if a server you started earlier already held vite's lock);
- `verify-eva-ui: ok`.

It writes to `$YAGURA_EVIDENCE` (or a new temporary directory, printed at the end): `button/<theme>-{demo,live}[-390].png`, `button/styles.txt`, `button/index.html` and `popups/*.png`.

## Gotchas

- The demo tests check structure, computed styles and loaded fonts in headless Chrome. They do not compare with the live site and cannot use `:hover` or the select picker. Parts in a browser shadow tree, such as a progress fill, are measured from pixels by `scripts/progress.mjs`.
- `WARN components.css: literal #0000` above `contract: ok` is expected.
- `pnpm install` builds `packages/eva-ember`; after editing its source, build it again before a browser check.
