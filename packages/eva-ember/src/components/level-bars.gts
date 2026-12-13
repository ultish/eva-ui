import Component from '@glimmer/component';
import { htmlSafe } from '@ember/template';
import type { GaugeTone } from './meter.gts';

export interface LevelBarsColumn {
  key: string;
  /** Text under the column, and its accessible name. */
  label?: string;
  value: number;
  /** Top of this column's scale; defaults to @max. */
  max?: number;
  /** Fixed colour; omit to turn red below the threshold. */
  tone?: GaugeTone;
}

interface Signature {
  Args: {
    columns: LevelBarsColumn[];
    /** Cells per column. */
    segments?: number;
    max?: number;
    /** A level in max units: columns below it turn red, and a line marks it. */
    threshold?: number;
    /** false keeps the red columns but hides the line. */
    thresholdLine?: boolean;
    /** Text at the right of the heading, e.g. "MIN 55%". */
    thresholdLabel?: string;
    label?: string;
    /** Show the column labels row. */
    labels?: boolean;
    box?: boolean;
  };
  Element: HTMLDivElement;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export default class EvaLevelBars extends Component<Signature> {
  get limit() {
    const { threshold, max = 100 } = this.args;
    return threshold === undefined
      ? undefined
      : clamp01(threshold / (max || 1));
  }

  get columns() {
    const count = Math.max(1, Math.round(this.args.segments ?? 8));
    const limit = this.limit;
    return this.args.columns.map((c) => {
      const max = c.max ?? this.args.max ?? 100;
      const frac = clamp01(c.value / (max || 1));
      const lit =
        c.value <= 0 ? 0 : Math.max(1, Math.round(frac * count));
      const below = limit !== undefined && frac < limit;
      const percent = `${Math.round(frac * 100)}%`;
      return {
        key: c.key,
        label: c.label,
        name: c.label ?? c.key,
        max,
        now: Math.min(max, Math.max(0, c.value)),
        text: below ? `${percent}, below threshold` : percent,
        bad: String(c.tone === 'red' || (c.tone === undefined && below)),
        tone: c.tone === 'amber' || c.tone === 'grey' ? c.tone : undefined,
        cells: Array.from({ length: count }, (_, i) => String(count - i <= lit)),
      };
    });
  }

  get line() {
    if (this.limit === undefined || this.args.thresholdLine === false) return;
    return htmlSafe(`bottom: ${(this.limit * 100).toFixed(3)}%`);
  }

  get showHead() {
    return Boolean(this.args.label || this.args.thresholdLabel);
  }

  get showLabels() {
    return (
      this.args.labels !== false &&
      this.args.columns.some((c) => c.label !== undefined)
    );
  }

  <template>
    <div
      class="eu-mtr eu-mtr-lb {{if @box 'eu-life-box eu-mtr-box'}}"
      role="group"
      aria-label={{@label}}
      ...attributes
    >
      {{#if this.showHead}}
        <div class="eu-life-head" aria-hidden={{if @label "true"}}>
          <span>{{@label}}</span>
          {{#if @thresholdLabel}}
            <span class="eu-txt-alert">{{@thresholdLabel}}</span>
          {{/if}}
        </div>
      {{/if}}
      <div class="eu-mtr-lb-plot">
        {{#if this.line}}
          <div
            class="eu-safety-line"
            style={{this.line}}
            aria-hidden="true"
          ></div>
        {{/if}}
        {{#each this.columns key="key" as |c|}}
          <div
            class="eu-life-segs"
            role="meter"
            aria-label={{c.name}}
            aria-valuemin="0"
            aria-valuemax={{c.max}}
            aria-valuenow={{c.now}}
            aria-valuetext={{c.text}}
            data-tone={{c.tone}}
          >
            {{#each c.cells key="@index" as |lit|}}
              <span
                class="eu-life-seg"
                data-lit={{lit}}
                data-bad={{c.bad}}
                data-tone={{c.tone}}
              ></span>
            {{/each}}
          </div>
        {{/each}}
      </div>
      {{#if this.showLabels}}
        <div class="eu-mtr-lb-labels" aria-hidden="true">
          {{#each this.columns key="key" as |c|}}
            <span
              class="eu-life-lbl"
              data-bad={{c.bad}}
              data-tone={{c.tone}}
            >{{c.label}}</span>
          {{/each}}
        </div>
      {{/if}}
    </div>
  </template>
}
