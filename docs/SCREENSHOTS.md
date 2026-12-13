# Compare a demo component with the live Eva page

## Take the screenshots

You need Google Chrome on the machine and network access to `www.ff.bio`.
From the repo root:

```sh
pnpm install
pnpm screenshots button
```

The argument is a component name, such as `button`, `input` or `tooltip`. An unknown name prints the list of names the demo has.

The command starts the demo server itself, on port 4300 or the next free port, and stops it when it finishes. It writes these files to `screenshots/button/` (ignored by git):

| file | content |
|---|---|
| `eva-original-demo.png`, `eva-modern-demo.png`, `eva-mono-demo.png` | the component's section of the demo page |
| `eva-original-live.png`, `eva-modern-live.png`, `eva-mono-live.png` | the live Eva page for the component |
| `index.html` | demo and live side by side, per theme. Open it in a browser. |

For `dialog`, `alert-dialog`, `popover` and `tooltip` the script also opens the component on both sides and writes `<theme>-demo-open.png` and `<theme>-live-open.png`.

The live pages are captured with `?post=0`, which turns off bloom, grain and vignette, because the demo does not have them.

A component with no live Eva page (for example `menu`) gets demo screenshots only, and the command says so.

## Compare computed styles

With the demo running, `node scripts/controls.mjs http://localhost:4300` prints size, colour, type and keyboard focus ring of each form control, demo beside live, in all three themes. Lines marked `!` differ. For the slider it also reads the thumb and fill from a screenshot (`thumbHeight`, `thumbAboveLine`, `fillHeight`). `--shots <dir>` also saves each demo control while it has focus.

## Options

- `--out <dir>` writes to `<dir>/<component>/` instead of `screenshots/<component>/`.
- `CHROME_PATH=/path/to/chrome` uses that browser instead of the installed Google Chrome.

The live site is a reference for comparison only. Nothing the app ships loads from it.

## Demo pages and `?theme=`

Each component group is one page: `/actions`, `/forms`, `/feedback`, `/data` and `/navigation`. Add `?theme=eva-original`, `?theme=eva-modern` or `?theme=eva-mono` to any of them to select a theme. The query parameter wins over the theme remembered from the switcher.

## Add a component to the demo

Add a `<Specimen @name="..." @title="...">` to the group's template in `demo-app/app/templates/`. Set `@name` to the component's name in the live site URL (`/ui/evangelion/components/<name>`), so `pnpm screenshots <name>` finds both sides.

To add a group, add one line to `demo-app/app/pages.ts` and a template with the same name.
