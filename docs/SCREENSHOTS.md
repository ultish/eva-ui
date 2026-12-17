# Compare a demo component with the live Eva page

## Take the screenshots

You need Google Chrome on the machine. The live side is read from `baselines/<name>/` in the repo, so a comparison makes no request to `www.ff.bio`. `pnpm screenshots <name> --refresh` fetches the live values and screenshots again and saves them (needs network).

From the repo root:

```sh
pnpm install
pnpm screenshots button
```

The argument is a component name, such as `button`, `input` or `tooltip`. An unknown name prints the list of names the demo has.

The command starts its own demo server on a free port and stops it when it finishes, so it never touches a server another checkout is running. It writes these files to `screenshots/button/` (ignored by git):

| file | content |
|---|---|
| `eva-original-demo.png`, `eva-modern-demo.png`, `eva-mono-demo.png` | the component's section of the demo page |
| `eva-original-live.webp`, `eva-modern-live.webp`, `eva-mono-live.webp` | the live Eva page for the component, as saved |
| the same names ending `-390` | both at 390px wide with touch emulation, so `max-width: 600px` and `pointer: coarse` rules apply |
| `styles.txt` | computed styles, keyboard focus outline and reduced-motion behaviour of each part, live beside demo, per theme and width. `~` marks an expected difference, `!` an unexpected one. |
| `cards.txt` | charts only: computed styles, text and box of every element of every card, the hover tooltips and SPIKE/RESET, per theme and width. Only differences are listed, one line each, marked as in `styles.txt`. Boxes may differ by 3px. |
| `index.html` | demo and live side by side, per theme and width. Open it in a browser. |

`styles.txt` needs to know which elements to compare: the `PARTS` list in `scripts/screenshots.mjs`. A component with no entry there gets screenshots, font checks and the offline check. For a one-off look at one pair of parts, pass `--live <selector> --demo <selector> --refresh`; it writes what it fetched to the output folder and leaves `baselines/` alone.

The command prints `screenshots: ok` and exits 0 when only the differences listed in `baselines/<name>/expected.json` remain. It exits 1 and prints any other difference. It also exits 1 if a selector matches nothing, a font the demo asks for never loads, or the demo requests another host.

For `dialog`, `alert-dialog`, `popover` and `tooltip` the script also opens the component on both sides and writes `<theme>-demo-open.png` and `<theme>-live-open.webp`.

If a page overflows the viewport, Chrome lays it out wider and zooms out. The command then prints a `note:` line with the real width, and those shots are not true 390px. The command fails if the mouse does not reach a trigger it has to open.

The live pages are captured with `?post=0`, which turns off bloom, grain and vignette, because the demo does not have them.

A component with no live Eva page (for example `menu`) gets demo screenshots only, and the command says so. That is saved too, so it needs no network either.

Styles are read with every endless animation (blinking lamps and alarms) held at the start of its first run, so the result does not depend on when they are read.

## Compare computed styles

With your own demo server running, `node scripts/controls.mjs <its url>` prints size, colour, type and keyboard focus ring of each form control, demo beside live, in all three themes. Lines marked `!` differ. For the slider it also reads the thumb and fill from a screenshot (`thumbHeight`, `thumbAboveLine`, `fillHeight`). `--shots <dir>` also saves each demo control while it has focus.

## Popups and keyboard

`node scripts/popups.mjs` opens the popups by mouse, and the modal and select by keyboard, in all three themes. It also drives the popover, alert dialog, toast, segmented control, toggle group and input clear button by keyboard. It holds the mouse down on a segment and a toggle to check the press scale, with and without reduced motion.

## Options

- `--refresh` fetches and saves the live side. `--accept` adds the current unexpected differences to `expected.json`, to be given a reason by hand.
- `--deadline <seconds>` (default 240) bounds the whole run. The script prints `step: …` before each step, and past the deadline it names that step, stops its browser and server, and exits 1.
- `--out <dir>` writes to `<dir>/<component>/` instead of `screenshots/<component>/`.
- `CHROME_PATH=/path/to/chrome` uses that browser instead of the installed Google Chrome.

The live site is a reference for comparison only. Nothing the app ships loads from it.

## Demo pages and `?theme=`

Each component group is one page: `/actions`, `/forms`, `/feedback`, `/data` and `/navigation`. Add `?theme=eva-original`, `?theme=eva-modern` or `?theme=eva-mono` to any of them to select a theme. The query parameter wins over the theme remembered from the switcher.

## Add a component to the demo

Add a `<Specimen @name="..." @title="...">` to the group's template in `demo-app/app/templates/`. Set `@name` to the component's name in the live site URL (`/ui/evangelion/components/<name>`), so `pnpm screenshots <name>` finds both sides.

Then run `pnpm screenshots <name> --refresh` once and commit `baselines/<name>/`.

To add a group, add one line to `demo-app/app/pages.ts` and a template with the same name.
