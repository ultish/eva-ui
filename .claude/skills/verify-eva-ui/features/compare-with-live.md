# Compare a component with its live page

The demo's component should look and behave like `https://www.ff.bio/ui/evangelion/components/<name>` in the matching theme.

## Sub-features

- `shots` screenshots of both, desktop and 390px touch.
- `styles` computed styles, keyboard focus outline and reduced-motion behaviour, part by part.
- `fonts` every font family the demo section uses has loaded.
- `offline` the demo requests nothing from another host.

## How to get to it (user POV)

- Demo: the component's section on its gallery page.
- Live: the URL above with `?theme=original|modern|mono`.

## Driving it with pnpm screenshots

Preconditions: Chrome and network access to `www.ff.bio`.

```sh
DIR="${YAGURA_EVIDENCE:-$(mktemp -d)}"
pnpm screenshots button --out "$DIR"
```

- Ends with `screenshots: ok` and exit status 0. It exits 1 if a part's selector matches nothing on either side, a demo font never loads, or the demo requests another host.
- `$DIR/button/styles.txt` has one `## <theme> <width> <part>` section per theme, width (1440, 390) and part. `!` marks a line where live and demo differ.
- `## <theme> 390 media` must say `pointer:coarse=true max-width:600px=true` for both sides, or the touch pass tested nothing.

`button` has its parts built in. For any other component, name one pair of selectors:

```sh
pnpm screenshots badge --out "$DIR" --live '.eu-badge' --demo '.badge'
```

`--demo` is searched inside the component's demo section, `--live` inside the live page. Without them you get screenshots and font checks but no `styles.txt`.

## Gotchas

- A `!` line is not a failure by itself. Decide whether it is a defect.
- A `note: <theme> <demo|live> page is laid out <n>px wide, not 390px: it overflows` line means that side's `-390` shots and `390` styles are of an `<n>px` layout, zoomed out, even though `390 media` still says `max-width:600px=true`. Do not take them as true 390px. It does not fail the run. The demo's Modern and Mono pages do this today (442px).
- For `dialog`, `alert-dialog`, `popover` and `tooltip`, look at the `-open` shots: the script does not check that the component opened. A `note: opened from script, not by mouse` line means the trigger was out of the mouse's reach on an overflowing page, so that shot says nothing about clicking it.
- Live pages are loaded with `?post=0` (no bloom, grain or vignette).
- Sizes differ when the two pages use different label text; compare height, padding and type before width.
- Some live entries are under `/blocks/`, and some demo components (`menu`) have no live page.
