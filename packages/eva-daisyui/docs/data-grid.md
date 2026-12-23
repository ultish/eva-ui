# Data grid (glide-data-grid-ember)

glide-data-grid-ember with a theme read from Eva's tokens. Package: `eva-daisyui`.

## When to use it

Use it for large or scrolling data. For a few rows use the table.

The grid paints a canvas, so CSS cannot colour it: you read the tokens and pass `@theme`, and read them again when the theme changes.

This page covers the Eva theme. For every argument see [glide-data-grid-ember](https://github.com/ultish/glide-data-grid-ember).

## Install and setup

Install `glide-data-grid-ember`. The addon imports its own CSS; your app imports the Eva theme:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

## Examples

### A themed grid

Give the grid a height, `eva-grid` around it, and `@theme`.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { modifier } from 'ember-modifier';
import GlideDataGrid from 'glide-data-grid-ember/components/glide-data-grid';
import { resolveCssColor } from 'glide-data-grid-ember/rendering/css-theme';
import {
  GridCellKind,
  type GridCell,
  type GridColumn,
  type Item,
  type Theme,
} from 'glide-data-grid-ember/rendering/index';

const COLUMNS: GridColumn[] = [
  { id: 'unit', title: 'UNIT', width: 140 },
  { id: 'pilot', title: 'PILOT', width: 140 },
];
const ROWS = [
  ['EVA-00', 'Ayanami'],
  ['EVA-01', 'Ikari'],
];

const getCellContent = ([col, row]: Item): GridCell => ({
  kind: GridCellKind.Text,
  data: ROWS[row]![col]!,
  displayData: ROWS[row]![col]!,
  allowOverlay: false,
});

export default class Pilots extends Component {
  @tracked theme?: Partial<Theme>;

  watchTheme = modifier((root: HTMLElement) => {
    const read = () => {
      const color = (token: string) => resolveCssColor(root, `var(${token})`)!;
      const style = getComputedStyle(root);
      this.theme = {
        accentColor: color('--eu-accent'),
        accentFg: color('--eu-accent-ink'),
        accentLight: color('--eva-grid-selection'),
        textDark: color('--eu-ink'),
        textMedium: color('--eu-muted'),
        textHeader: color('--eu-accent'),
        bgCell: color('--color-base-100'),
        bgHeader: color('--color-base-200'),
        bgHeaderHovered: color('--color-base-200'),
        borderColor: color('--eu-border-soft'),
        fontFamily: style.getPropertyValue('--eva-mono'),
        roundingRadius: 0,
      };
    };
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributeFilter: ['data-theme'],
    });
    queueMicrotask(read);
    return () => observer.disconnect();
  });

  <template>
    <div class="eva-grid border border-base-300" {{this.watchTheme}}>
      <div class="h-40">
        {{#if this.theme}}
          <GlideDataGrid
            @columns={{COLUMNS}}
            @rows={{ROWS.length}}
            @getCellContent={{getCellContent}}
            @theme={{this.theme}}
          />
        {{/if}}
      </div>
    </div>
  </template>
}
```

## API

### Classes

- `eva-grid`: Put it around the grid: it defines the selection colour and the focus ring.

### Required markup

- Required: a sized container, and `@theme` read from the tokens.

### CSS variables

- `--eva-grid-selection`: The selection fill, derived from the accent.

## Accessibility and keyboard

- The grid is one Tab stop and Tab moves on from it; once a cell is selected, arrows move the selection.
- The cells are drawn on a canvas and are not exposed to screen readers: offer the same data another way, such as a table, and give `.gdg-root` a `role="group"` and `aria-label`.

## Themes

- Original: accent header and selection.
- Modern: hairlines and Geist Mono cells.
- Mono: as Modern in greys.

## Related

- [Table](table.md): Small data.
