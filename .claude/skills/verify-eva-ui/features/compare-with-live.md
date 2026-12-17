# Compare a component with its live page

The demo's component should look and behave like `https://www.ff.bio/ui/evangelion/components/<name>` in the matching theme.

## Sub-features

- `shots` screenshots of both, desktop and 390px touch.
- `styles` computed styles, keyboard focus outline and reduced-motion behaviour, part by part.
- `fonts` every font family the demo section uses has loaded.
- `offline` the demo requests nothing from another host.
- `verdict` pass or fail by exit status, against saved live values and expected differences.

## How to get to it (user POV)

- Demo: the component's section on its gallery page.
- Live: the URL above with `?theme=original|modern|mono`.

## Driving it with pnpm screenshots

Preconditions: Chrome. No network: the live side is read from `baselines/<name>/`.

```sh
DIR="${YAGURA_EVIDENCE:-$(mktemp -d)}"
pnpm screenshots button --out "$DIR"
```

- The verdict is the exit status; do not read `!` lines by hand. It prints `differences: <n> expected, 0 unexpected`, ends with `screenshots: ok` and exits 0.
- It exits 1 on a difference that `baselines/<name>/expected.json` does not list, and prints just those lines. It also exits 1 if a part's selector matches nothing, a demo font never loads, the demo requests another host, or there are no saved live values.
- `$DIR/button/styles.txt` has one `## <theme> <width> <part>` section per theme, width (1440, 390) and part. `~` marks an expected difference, `!` an unexpected one. The charts write `cards.txt` the same way, comparing every card.
- `## <theme> 390 media` must say `pointer:coarse=true max-width:600px=true` for both sides, or the touch pass tested nothing.

## Saved live values

`baselines/<name>/live.json` holds what was measured on the live page, `<theme>-live[-390].webp` its screenshots. `--refresh` fetches them again from `www.ff.bio` and saves them; use it when the live page or the list of parts changes, then commit the files. `canvases.mjs` and `emergency.mjs` take `--refresh` too.

```sh
pnpm screenshots button --refresh
```

## Expected differences

`expected.json` is a list of `{ "why", "lines" }`; each line is `<section> | <line>` as in `styles.txt`, so both the live and the demo value are fixed. Sizes may move by a pixel. A new or changed difference fails. To record one, run with `--accept`, then give the new group a true `why` or fix the style; delete lines that the run reports as no longer occurring. A group whose `why` says `not yet reviewed` or `defect` records what was there when it was saved, not that it is right.

## It must be able to fail

```sh
sh .claude/skills/verify-eva-ui/verdict.sh
```

It runs `button` with `www.ff.bio` unresolvable (must pass), then with a broken `letter-spacing` (must exit 1 and print that difference). It restores the stylesheet and ends with `verdict: ok`.

## Canvas instruments

For `hex-field` and `waveform`, run both comparisons and then the canvas check:

```sh
pnpm screenshots hex-field && pnpm screenshots waveform && node scripts/canvases.mjs
```

It ends with `canvases: ok` and exit status 0. It checks, in all three themes, that at 390px both components are as tall as live when given live's width; that the Original glow equals live's loaded without `?post=0`; and that both canvases move, hold still under reduced motion, and repaint on a theme change without a reload.

In Modern and Mono the Waveform card's title is about 4px wider with bundled Geist, so at exactly live's width the demo's readout wraps under the title while live has under 3px to spare; `canvases.mjs` gives the demo card those 4px.

`button`, `area-chart`, `bar-chart`, `line-chart`, `hex-field` and `waveform` have their parts built in. For any other component, name one pair of selectors:

```sh
pnpm screenshots badge --out "$DIR" --live '.eu-badge' --demo '.badge'
```

`--demo` is searched inside the component's demo section, `--live` inside the live page. Without them you get screenshots and font checks but no `styles.txt`. The first run of such a component, or of new selectors, needs `--refresh`.

## Emergency takeover

The takeover shows nothing until it is raised, so it has its own script:

```sh
DIR="${YAGURA_EVIDENCE:-$(mktemp -d)}"
node scripts/emergency.mjs --out "$DIR"
```

- Ends with `emergency: ok` and exit status 0.
- For all three themes at 1440px and 390px touch it raises each of the three live triggers on both sides and compares every part's computed style (strobe lit and dark), the tile layout and ignition delays, and reduced motion. On the demo it also checks that Tab stays on ACKNOWLEDGE, and that Escape and ACKNOWLEDGE (click or tap) close it, unlock scrolling and return focus to the trigger.
- `$DIR/emergency/styles.txt` lists every check; `!` lines are differences. Expected differences are not listed: ACKNOWLEDGE's noise, shadow and (outside reduced motion) transition, and dock text boxes within 8px in Modern and Mono. `<theme>-<width>-demo-<lit|dark>.png` and `<theme>-<width>-live-<lit|dark>.webp` (saved) are the open takeover. The live side is read from `baselines/emergency/`.

## Gotchas

- A passing run says nothing changed against `expected.json`, not that every expected line is right.
- A `note: <theme> <demo|live> page is laid out <n>px wide, not 390px: it overflows` line means that side's `-390` shots and `390` styles are of an `<n>px` layout, zoomed out, even though `390 media` still says `max-width:600px=true`. Do not take them as true 390px. It does not fail the run.
- For `dialog`, `alert-dialog`, `popover` and `tooltip`, look at the `-open` shots. The script fails if the mouse does not reach the trigger, but it does not check that the component opened.
- `--refresh` loads live pages with `?post=0` (no bloom, grain or vignette).
- Sizes differ when the two pages use different label text; compare height, padding and type before width.
- Some live entries are under `/blocks/`, and some demo components (`menu`) have no live page.

For `connectors`, the wall is sized in `cqw`, so every size differs in proportion to the column width; those lines are in its `expected.json`. Any new line on a colour, `opacity`, `border*`, `backgroundColor` or `focus` is a defect.
