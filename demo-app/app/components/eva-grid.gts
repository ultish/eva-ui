import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { modifier } from 'ember-modifier';
import namePart from '../modifiers/name-part.ts';
import GlideDataGrid from 'glide-data-grid-ember/components/glide-data-grid';
import {
  resolveCssColor,
  themeOverlaysEqual,
} from 'glide-data-grid-ember/rendering/css-theme';
import {
  GridCellKind,
  type DrawHeaderCallback,
  type GridCell,
  type GridColumn,
  type Item,
  type Theme,
} from 'glide-data-grid-ember/rendering/index';

const COLUMNS: GridColumn[] = [
  { id: 'unit', title: 'UNIT', width: 160 },
  { id: 'pilot', title: 'PILOT', width: 160 },
  { id: 'sync', title: 'SYNC', width: 120, grow: 1 },
];

const ROWS = [
  ['EVA-00', 'Ayanami', '38.2'],
  ['EVA-01', 'Ikari', '41.3'],
  ['EVA-02', 'Langley', '63.9'],
];

const getCellContent = ([col, row]: Item): GridCell => {
  const value = ROWS[row]![col]!;
  return {
    kind: GridCellKind.Text,
    data: value,
    displayData: value,
    allowOverlay: false,
  };
};

const noVerticalBorder = () => false;

/**
 * The data grid in the current Eva theme. The canvas cannot read CSS, so its
 * colours and type are read from computed styles: ink, accent and lines from Eva's
 * tokens; header and fills from a hidden `.table`, so they match the Eva table. Read
 * again whenever <html data-theme> changes.
 */
export default class EvaGrid extends Component {
  @tracked theme?: Partial<Theme>;

  private headerFont = '';
  private headerTracking = '0px';

  drawHeader: DrawHeaderCallback = ({ ctx }, drawContent) => {
    // eslint-disable-next-line warp-drive/no-legacy-request-patterns -- a canvas, not a record
    ctx.save();
    ctx.font = this.headerFont;
    ctx.letterSpacing = this.headerTracking;
    drawContent();
    ctx.restore();
  };

  watchTheme = modifier((root: HTMLElement) => {
    const read = () => void this.readTheme(root);
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributeFilter: ['data-theme'],
    });
    // After this render: the first read sets tracked state the template uses.
    queueMicrotask(read);
    return () => observer.disconnect();
  });

  async readTheme(root: HTMLElement) {
    const head = getComputedStyle(root.querySelector('th')!);
    const cell = getComputedStyle(root.querySelector('td')!);
    const color = (expression: string) => resolveCssColor(root, expression)!;

    // Original fills the header and leaves the table clear over the page.
    // Modern and Mono fill the table (a card) and leave the header clear.
    const fill = (selector: string, under: string) => {
      const own = getComputedStyle(
        root.querySelector(selector)!,
      ).backgroundColor;
      return own === 'rgba(0, 0, 0, 0)' ? under : own;
    };
    const bgCell = fill('table', color('var(--color-base-100)'));
    const bgHeader = fill('thead', bgCell);
    const accent = color('var(--eu-accent)');
    const line = color('var(--eu-border-soft)');
    const muted = color('var(--eu-muted)');

    this.headerFont = `${head.fontWeight} ${head.fontSize} ${head.fontFamily}`;
    this.headerTracking =
      head.letterSpacing === 'normal' ? '0px' : head.letterSpacing;

    const next: Partial<Theme> = {
      accentColor: accent,
      accentFg: color('var(--eu-accent-ink)'),
      accentLight: color('var(--eva-grid-selection)'),
      textDark: cell.color,
      textMedium: muted,
      textLight: muted,
      textHeader: head.color,
      textHeaderSelected: color('var(--eu-accent-ink)'),
      bgCell,
      bgCellMedium: color('var(--color-base-200)'),
      bgHeader,
      bgHeaderHasFocus: bgHeader,
      // Eva has hover on buttons only.
      bgHeaderHovered: bgHeader,
      borderColor: line,
      horizontalBorderColor: line,
      headerBottomBorderColor: line,
      linkColor: accent,
      fontFamily: cell.fontFamily,
      baseFontStyle: cell.fontSize,
      cellHorizontalPadding: parseFloat(cell.paddingLeft),
      headerFontStyle: `${head.fontWeight} ${head.fontSize}`,
      roundingRadius: 0,
    };
    const changed = !this.theme || !themeOverlaysEqual(this.theme, next);
    if (changed) this.theme = next;

    // A canvas does not repaint when a web font arrives, so load then repaint.
    const fonts = [this.headerFont, `${cell.fontSize} ${cell.fontFamily}`];
    if (fonts.some((font) => !document.fonts.check(font))) {
      await Promise.all(fonts.map((font) => document.fonts.load(font)));
      if (!this.isDestroying) this.theme = { ...this.theme };
    }
  }

  <template>
    <div class="eva-grid border border-base-300" {{this.watchTheme}}>
      <table class="table" hidden aria-hidden="true">
        <thead><tr><th></th></tr></thead>
        <tbody><tr><td></td></tr></tbody>
      </table>
      <div
        class="h-[10.625rem]"
        {{namePart ".gdg-root" "Pilot sync data" role="group"}}
      >
        {{#if this.theme}}
          <GlideDataGrid
            @columns={{COLUMNS}}
            @rows={{ROWS.length}}
            @getCellContent={{getCellContent}}
            @theme={{this.theme}}
            @headerHeight={{38}}
            @rowHeight={{44}}
            @drawHeader={{this.drawHeader}}
            @verticalBorder={{noVerticalBorder}}
          />
        {{/if}}
      </div>
    </div>
  </template>
}
