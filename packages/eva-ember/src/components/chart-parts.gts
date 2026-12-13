// The pieces every chart card shares: head, tooltip, legend and footer.
import type { TOC } from '@ember/component/template-only';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { px, style, type ChartStatus, type ChartTone } from '../chart.ts';

export interface ChartRangeOption {
  label: string;
  points: number;
  pressed: 'true' | 'false';
}

export const ChartHead: TOC<{
  Args: {
    title?: string | undefined;
    titleJp?: string | undefined;
    description?: string | undefined;
    status?: ChartStatus[] | undefined;
    ranges?: ChartRangeOption[] | undefined;
    onRange?: (points: number) => void;
  };
}> = <template>
  <div class="eu-ac-head">
    <div class="eu-ac-titles">
      {{#if @title}}
        <div class="eu-ac-title">
          {{@title}}
          {{#if @titleJp}}<span class="eu-ac-jp">{{@titleJp}}</span>{{/if}}
        </div>
      {{/if}}
      {{#if @description}}
        <div class="eu-ac-desc">{{@description}}</div>
      {{/if}}
    </div>
    {{#if @status.length}}
      <ul class="eu-chart-status" aria-label="Status">
        {{#each @status key="label" as |line i|}}
          <li
            data-tone={{if line.tone line.tone "amber"}}
            style={{statusOrder i}}
          >
            <span>{{line.label}}</span>
            <b>{{line.value}}</b>
          </li>
        {{/each}}
      </ul>
    {{/if}}
    {{#if @ranges}}
      <div class="eu-ac-ranges" role="group" aria-label="Range">
        {{#each @ranges key="label" as |range|}}
          <button
            type="button"
            class="eu-ac-range"
            aria-pressed={{range.pressed}}
            {{on "click" (fn (pick @onRange) range.points)}}
          >{{range.label}}</button>
        {{/each}}
      </div>
    {{/if}}
  </div>
</template>;

const statusOrder = (i: number) => style(`--i: ${i}`);
const pick = (onRange?: (points: number) => void) => (points: number) =>
  onRange?.(points);

export interface ChartTipRow {
  label: string;
  tone: ChartTone;
  value: string;
}

export interface ChartTipData {
  x: string;
  /** the hovered column, px from the left of the plot */
  at: number;
  width: number;
  rows: ChartTipRow[];
}

/** Past 62% of the width the box sits left of the cursor. */
const tipPlace = ({ at, width }: ChartTipData) =>
  style(
    at > width * 0.62
      ? `right: ${px(width - at + 12)}`
      : `left: ${px(at + 12)}`,
  );

export const ChartTip: TOC<{ Args: { tip: ChartTipData } }> = <template>
  <div class="eu-ac-tip" style={{tipPlace @tip}}>
    <div class="eu-ac-tip-x">{{@tip.x}}</div>
    {{#each @tip.rows key="label" as |row|}}
      <div class="eu-ac-tip-row" data-tone={{row.tone}}>
        <i></i>
        <span>{{row.label}}</span>
        <b>{{row.value}}</b>
      </div>
    {{/each}}
  </div>
</template>;

export const ChartLegend: TOC<{
  Args: { items: { label: string; tone: ChartTone }[] };
}> = <template>
  <div class="eu-ac-legend">
    {{#each @items key="label" as |item|}}
      <span data-tone={{item.tone}}><i></i>{{item.label}}</span>
    {{/each}}
  </div>
</template>;

export const ChartFoot: TOC<{
  Args: { footer?: string | undefined; note?: string | undefined };
}> = <template>
  <div class="eu-ac-foot">
    {{#if @footer}}<div class="eu-ac-foot-main">{{@footer}}</div>{{/if}}
    {{#if @note}}<div class="eu-ac-foot-note">{{@note}}</div>{{/if}}
  </div>
</template>;
