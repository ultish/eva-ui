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

For `area-chart`, `bar-chart` and `line-chart`, `$DIR/<name>/cards.txt` compares every card, not only the first match of each part. Each section heading gives `differences=<n>`; explain every `!` line. The one expected line is a `margin` of `4px 0px 0px` on a `li` of the last bar card's `.eu-chart-tags` (with the boxes it moves), which comes from the live docs page's own stylesheet.

`button`, `area-chart`, `bar-chart` and `line-chart` have their parts built in. For any other component, name one pair of selectors:

```sh
pnpm screenshots badge --out "$DIR" --live '.eu-badge' --demo '.badge'
```

`--demo` is searched inside the component's demo section, `--live` inside the live page. Without them you get screenshots and font checks but no `styles.txt`.

## Gotchas

- A `!` line is not a failure by itself. Decide whether it is a defect.
- A `note: <theme> <demo|live> page is laid out <n>px wide, not 390px: it overflows` line means that side's `-390` shots and `390` styles are of an `<n>px` layout, zoomed out, even though `390 media` still says `max-width:600px=true`. Do not take them as true 390px. It does not fail the run. The demo's Modern and Mono pages do this today (442px).
- For `dialog`, `alert-dialog`, `popover` and `tooltip`, look at the `-open` shots. The script fails if the mouse does not reach the trigger, but it does not check that the component opened.
- Live pages are loaded with `?post=0` (no bloom, grain or vignette).
- Sizes differ when the two pages use different label text; compare height, padding and type before width.
- Some live entries are under `/blocks/`, and some demo components (`menu`) have no live page.
