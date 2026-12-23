import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import {
  bandPath,
  linePath,
  nearest,
  niceMax,
  plotWidth,
  pointerX,
  sum,
  toneOf,
  valuesOf,
  type ChartCurve,
  type ChartDatum,
  type ChartRange,
  type ChartSeries,
  type ChartTone,
  type Point,
} from '../chart.ts';
import {
  ChartFoot,
  ChartHead,
  ChartLegend,
  ChartTip,
} from './chart-parts.gts';

interface Signature {
  Args: {
    /** Rows in x order. Each row has the x field and one number per series key. */
    data: ChartDatum[];
    /** The field of each row that holds the x label. */
    xKey: string;
    /** The fields to draw, with their legend names and tones. */
    series: ChartSeries[];
    /**
     * How the points are joined.
     * @default 'natural'
     */
    curve?: ChartCurve;
    /**
     * Stack the areas on top of each other.
     * @default false
     */
    stacked?: boolean;
    /**
     * Stack and scale to 100% at every x.
     * @default false
     */
    expanded?: boolean;
    /**
     * Show y ticks; x labels always show.
     * @default false
     */
    axes?: boolean;
    /**
     * Show the series names under the plot.
     * @default false
     */
    legend?: boolean;
    /**
     * Plot height in px.
     * @default 220
     */
    height?: number;
    /** Heading of the card, and the accessible name of the chart. */
    title?: string;
    /** Secondary heading beside the title; needs `@title`. */
    titleJp?: string;
    /** Line under the title. */
    description?: string;
    /** Main line under the plot. */
    footer?: string;
    /** Muted line under the footer. */
    footerNote?: string;
    /** Buttons that keep the last `points` rows. The first one starts pressed. */
    ranges?: ChartRange[];
    /**
     * Writes an x label.
     * @default String
     */
    formatX?: (v: number | string) => string;
    /**
     * Writes a value in ticks and the tooltip.
     * @default 1234 as "1.2k", else rounded
     */
    formatY?: (v: number) => string;
  };
  /** The chart card. */
  Element: HTMLDivElement;
}

const TONES: ChartTone[] = ['amber', 'blue', 'red', 'mint'];

const short = (v: number) =>
  Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v));

export default class EvaAreaChart extends Component<Signature> {
  @tracked private width = 560;
  @tracked private hover: number | null = null;
  @tracked private range = this.args.ranges?.[0]?.points ?? 0;

  setWidth = (width: number) => (this.width = width);
  setRange = (points: number) => {
    this.hover = null;
    this.range = points;
  };

  get height() {
    return this.args.height ?? 220;
  }

  get viewBox() {
    return `0 0 ${this.width} ${this.height}`;
  }

  get ranges() {
    return this.args.ranges?.map((r) => ({
      ...r,
      pressed:
        r.points === this.range ? ('true' as const) : ('false' as const),
    }));
  }

  get rows() {
    return this.range ? this.args.data.slice(-this.range) : this.args.data;
  }

  private x = (v: number | string) => (this.args.formatX ?? String)(v);

  private y = (v: number) => (this.args.formatY ?? short)(v);

  get items() {
    return this.args.series.map((s, k) => ({
      key: s.key,
      label: s.label,
      tone: toneOf(s, k, TONES),
    }));
  }

  @cached
  get geo() {
    const { series, axes, expanded = false, curve = 'natural' } = this.args;
    const rows = this.rows;
    const stack = this.args.stacked || expanded;
    const padL = axes ? 40 : 8;
    const padT = 10;
    const width = this.width;
    const iw = width - padL - 8;
    const ih = this.height - padT - 26;
    const n = rows.length;
    const xs = rows.map(
      (_, i) => padL + (n > 1 ? (i * iw) / (n - 1) : iw / 2),
    );
    const vals = valuesOf(rows, series);
    const tot = vals.map(sum);
    const max = Math.max(0, ...(stack ? tot : vals.flat()));
    const ymax = expanded ? 1 : niceMax(max * 1.05);
    const y = (v: number) => padT + ih - (v / ymax) * ih;
    const tops: Point[][] = [];
    const bands = this.items.map((item, k) => {
      const top: Point[] = [];
      const base: Point[] = [];
      vals.forEach((v, i) => {
        const scale = expanded ? 1 / (tot[i] || 1) : 1;
        const below = stack ? sum(v.slice(0, k)) * scale : 0;
        top.push([xs[i]!, y(below + v[k]! * scale)]);
        base.push([xs[i]!, y(below)]);
      });
      tops.push(top);
      return {
        key: item.key,
        tone: item.tone,
        area: bandPath(top, base, curve),
        line: linePath(top, curve),
      };
    });
    const ticks = [0, 1, 2, 3, 4].map((i) => {
      const t = (ymax * i) / 4;
      return {
        i,
        y: y(t),
        label: expanded ? `${Math.round(t * 100)}%` : this.y(t),
      };
    });
    const every = Math.max(
      1,
      Math.ceil(n / Math.max(2, Math.floor(iw / 72))),
    );
    const labels = rows.flatMap((r, i) =>
      i % every === 0
        ? [
            {
              i,
              x: xs[i]!,
              anchor: i === 0 ? 'start' : 'middle',
              text: this.x(r[this.args.xKey]!),
            },
          ]
        : [],
    );
    return {
      width,
      padL,
      padT,
      right: width - 8,
      tickX: padL - 8,
      labelY: this.height - 8,
      bottom: padT + ih,
      xs,
      tops,
      vals,
      tot,
      bands,
      ticks,
      labels,
    };
  }

  get cursor() {
    const i = this.hover;
    const { geo } = this;
    if (i === null || i >= geo.xs.length) return null;
    return {
      x: geo.xs[i]!,
      dots: this.items.map((item, k) => ({
        key: item.key,
        tone: item.tone,
        y: geo.tops[k]![i]![1],
      })),
    };
  }

  get tip() {
    const i = this.hover;
    const { geo } = this;
    if (i === null || i >= geo.xs.length) return null;
    return {
      x: this.x(this.rows[i]![this.args.xKey]!),
      at: geo.xs[i]!,
      width: geo.width,
      rows: this.items.map((item, k) => ({
        ...item,
        value: this.args.expanded
          ? `${Math.round((geo.vals[i]![k]! / (geo.tot[i] || 1)) * 100)}%`
          : this.y(geo.vals[i]![k]!),
      })),
    };
  }

  move = (event: PointerEvent) =>
    (this.hover = nearest(this.geo.xs, pointerX(event)));

  leave = () => (this.hover = null);

  <template>
    <div class="eu-ac" ...attributes>
      {{#if (either @title @ranges)}}
        <ChartHead
          @title={{@title}}
          @titleJp={{@titleJp}}
          @description={{@description}}
          @ranges={{this.ranges}}
          @onRange={{this.setRange}}
        />
      {{/if}}
      <div class="eu-ac-plot" {{plotWidth this.setWidth}}>
        <svg
          width={{this.width}}
          height={{this.height}}
          viewBox={{this.viewBox}}
          data-bloom
          role="img"
          aria-label={{if @title @title "Area chart"}}
          {{on "pointermove" this.move}}
          {{on "pointerleave" this.leave}}
        >
          {{#each this.geo.ticks key="i" as |tick|}}
            <line
              class="eu-ac-grid"
              x1={{this.geo.padL}}
              x2={{this.geo.right}}
              y1={{tick.y}}
              y2={{tick.y}}
            ></line>
          {{/each}}
          {{#if @axes}}
            {{#each this.geo.ticks key="i" as |tick|}}
              <text
                class="eu-ac-tick"
                x={{this.geo.tickX}}
                y={{tick.y}}
                text-anchor="end"
                dominant-baseline="central"
              >{{tick.label}}</text>
            {{/each}}
          {{/if}}
          {{#each this.geo.labels key="i" as |label|}}
            <text
              class="eu-ac-tick"
              x={{label.x}}
              y={{this.geo.labelY}}
              text-anchor={{label.anchor}}
            >{{label.text}}</text>
          {{/each}}
          {{#each this.geo.bands key="key" as |band|}}
            <g class="eu-ac-series" data-tone={{band.tone}}>
              <path class="eu-ac-area" d={{band.area}}></path>
              <path class="eu-ac-line" d={{band.line}}></path>
            </g>
          {{/each}}
          {{#if this.cursor}}
            <g class="eu-ac-cursor">
              <line
                x1={{this.cursor.x}}
                x2={{this.cursor.x}}
                y1={{this.geo.padT}}
                y2={{this.geo.bottom}}
              ></line>
              {{#each this.cursor.dots key="key" as |dot|}}
                <circle
                  cx={{this.cursor.x}}
                  cy={{dot.y}}
                  r="3.5"
                  data-tone={{dot.tone}}
                ></circle>
              {{/each}}
            </g>
          {{/if}}
        </svg>
        {{#if this.tip}}<ChartTip @tip={{this.tip}} />{{/if}}
      </div>
      {{#if @legend}}<ChartLegend @items={{this.items}} />{{/if}}
      {{#if (either @footer @footerNote)}}
        <ChartFoot @footer={{@footer}} @note={{@footerNote}} />
      {{/if}}
    </div>
  </template>
}

const either = (a: unknown, b: unknown) => Boolean(a || b);
