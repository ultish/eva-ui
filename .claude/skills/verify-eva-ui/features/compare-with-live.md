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

- Ends with `screenshots: ok` and exit status 0. It exits 1 if a part's selector matches nothing on either side, a demo font never loads, the demo requests another host, or (`topo-map` only) a body part differs.
- `$DIR/button/styles.txt` has one `## <theme> <width> <part>` section per theme, width (1440, 390) and part. `!` marks a line where live and demo differ.
- `## <theme> 390 media` must say `pointer:coarse=true max-width:600px=true` for both sides, or the touch pass tested nothing.

For `area-chart`, `bar-chart` and `line-chart`, `$DIR/<name>/cards.txt` compares every card, not only the first match of each part. Each section heading gives `differences=<n>`; explain every `!` line. These are the expected ones. A count or a line that does not fit this table is a difference to look into.

| chart | theme | `differences` at 1440 | at 390 | expected lines |
|---|---|---|---|---|
| area | original | 0 | 0 | none |
| area | modern, mono | 3 | 0 | card0 title block, title and description 336px wide, live 329 (text width) |
| bar | original | 5 | 5 | li margin |
| bar | modern, mono | 16 | 8 | li margin, status chips, JP title |
| line | original | 0 | 0 | none |
| line | modern, mono | 5 | 48 | 1440: status chips. 390: chip wrap |

- **li margin:** live has a `margin` of `4px 0px 0px` on the second `li` of the last bar card's `.eu-chart-tags`, so that card and its tags are 4px taller and the chip sits 4px lower. The margin comes from the live docs page's own stylesheet, not the component.
- **status chips:** each text run in a chip is up to about 2px wider or narrower on the demo, so the chips' `box` and the status list's `margin-left` shift by a few pixels.
- **JP title:** the first bar card's `.eu-ac-jp` starts 4px later on the demo (text width of the title before it).
- **chip wrap (visible):** on the line chart at 390px in Modern and Mono, the Link monitor card's two status chips wrap onto two lines on the demo and stay on one line live. The demo card is 509px tall, live 481, and everything below the chips sits 28px lower. Live has only 0.5px spare on that line.

In the text-width cases the computed font size, weight and letter-spacing match and only widths differ. The likely cause is that the demo bundles `@fontsource` Geist Sans and the live site ships its own Geist build (not proved by swapping the font).

For `hex-field` and `waveform`, run both comparisons and then the canvas check:

```sh
DIR="${YAGURA_EVIDENCE:-$(mktemp -d)}"
pnpm screenshots hex-field --out "$DIR" && pnpm screenshots waveform --out "$DIR" && node scripts/canvases.mjs --out "$DIR"
```

It ends with `canvases: ok` and exit status 0. It checks, in all three themes, that at 390px both components are as tall as live when given live's width; that the Original glow equals live's loaded without `?post=0`; that both canvases move, hold still under reduced motion, and repaint on a theme change without a reload; and that `styles.txt` has no `!` line other than these:

- `fontFamily`: fallback names differ; the nameplate is live's `mincho`, the demo's Shippori Mincho.
- `width`: the demo column is wider at 390px, and bundled Geist sets some text a few px wider or narrower.
- `boxShadow` on `.eu-atf` in Original: live is loaded with `?post=0`, which drops the glow.
- `height` at 390 on `.eu-atf`, `.eu-atf-stage` (the stage keeps its aspect ratio in a wider column) and the Original `.eu-wf` card (live's header wraps in its narrower column).

In Modern and Mono the Waveform card's title is about 4px wider with bundled Geist, so at exactly live's width the demo's readout wraps under the title while live has under 3px to spare; `canvases.mjs` gives the demo card those 4px.

These have their parts built in: `button`, `area-chart`, `bar-chart`, `line-chart`, `hex-field`, `waveform`, `connectors`, `meter`, `level-bars`, `phase-plot`, `scope`, `offset-strips`, `sync-block`, `system-map`, `topo-map`, `stat-tile` and `status-plate` (`PARTS` in `scripts/screenshots.mjs`). For any other component, name one pair of selectors:

```sh
pnpm screenshots badge --out "$DIR" --live '.eu-badge' --demo '.badge'
```

`--demo` is searched inside the component's demo section, `--live` inside the live page. Without them you get screenshots and font checks but no `styles.txt`.

## Emergency takeover

The takeover shows nothing until it is raised, so it has its own script:

```sh
DIR="${YAGURA_EVIDENCE:-$(mktemp -d)}"
node scripts/emergency.mjs --out "$DIR"
```

- Ends with `emergency: ok` and exit status 0.
- For all three themes at 1440px and 390px touch it raises each of the three live triggers on both sides and compares every part's computed style (strobe lit and dark), the tile layout and ignition delays, and reduced motion. On the demo it also checks that Tab stays on ACKNOWLEDGE, and that Escape and ACKNOWLEDGE (click or tap) close it, unlock scrolling and return focus to the trigger.
- `$DIR/emergency/styles.txt` lists every check; `!` lines are differences. Expected differences are not listed: ACKNOWLEDGE's noise, shadow and (outside reduced motion) transition, and dock text boxes within 8px in Modern and Mono. `<theme>-<width>-<demo|live>-<lit|dark>.png` are the open takeover.

## Gotchas

- A `!` line is not a failure by itself. Decide whether it is a defect.
- A `note: <theme> <demo|live> page is laid out <n>px wide, not 390px: it overflows` line means that side's `-390` shots and `390` styles are of an `<n>px` layout, zoomed out, even though `390 media` still says `max-width:600px=true`. Do not take them as true 390px. It does not fail the run.
- For `dialog`, `alert-dialog`, `popover` and `tooltip`, look at the `-open` shots. The script fails if the mouse does not reach the trigger, but it does not check that the component opened.
- Live pages are loaded with `?post=0` (no bloom, grain or vignette).
- `bar-chart` took about 215s of the default 240s deadline, and both it and `hex-field` have run past it. If a run ends with `deadline of 240s passed during step: …`, run it again with `--deadline 600`.
- Sizes differ when the two pages use different label text; compare height, padding and type before width.
- Some live entries are under `/blocks/`, and some demo components (`menu`) have no live page.

For `connectors`, `pnpm screenshots connectors --out "$DIR"` ends with `screenshots: ok`. The wall is sized in `cqw`, so every size differs in proportion to the column width (live 716px, demo 976px at 1440; 302/324px against 342px at 390). The only `!` lines are those widths and heights, the sizes and `boxShadow`/`lineHeight`/`letterSpacing` that scale with them, `fontFamily` fallback names, `fontWeight` 460 against 400 on the section's inherited body text, and `touchAction` `manipulation` live against `auto` on the demo for the two `.eu-cb-bar` parts (a known gap, `docs/COVERAGE.md`: the port does not copy the live shell's rule). Any `!` on a colour, `opacity`, `border*`, `backgroundColor` or `focus` line is a defect.
