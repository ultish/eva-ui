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
