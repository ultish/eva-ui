import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import {
  linePath,
  nearest,
  niceMax,
  plotWidth,
  pointerX,
  style,
  toneOf,
  valuesOf,
  type ChartCurve,
  type ChartDatum,
  type ChartSeries,
  type ChartStatus,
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
    /** a value line; reaching it raises the alarm boxes */
    limit?: number;
    /**
     * alarm box words
     * @default ['NEAR LIMIT', 'DANGER']
     */
    alarm?: string[];
    /** Readouts in the card head; the head needs `@title` or `@status`. */
    status?: ChartStatus[];
    /**
     * Number of y steps.
     * @default 6
     */
    ticks?: number;
    /** Fixed y maximum; without it the data and the limit set it. */
    max?: number;
    /**
     * Mark each point.
     * @default false
     */
    dots?: boolean;
    /**
     * Show the series names under the plot.
     * @default false
     */
    legend?: boolean;
    /**
     * Plot height in px.
     * @default 260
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
    /**
     * Writes an x label.
     * @default String
     */
    formatX?: (v: number | string) => string;
    /**
     * Writes a value in ticks and the tooltip.
     * @default 1234 as "1.2k", else up to one decimal
     */
    formatY?: (v: number) => string;
  };
  /** The chart card. */
  Element: HTMLDivElement;
}

const TONES: ChartTone[] = ['amber', 'mint', 'blue', 'red'];
const ALARM = ['NEAR LIMIT', 'DANGER'];

const short = (v: number) =>
  Math.abs(v) >= 1000
    ? `${(v / 1000).toFixed(1)}k`
    : Number.isInteger(v)
      ? String(v)
      : v.toFixed(1);

export default class EvaLineChart extends Component<Signature> {
  @tracked private width = 560;
  @tracked private hover: number | null = null;

  setWidth = (width: number) => (this.width = width);

  get height() {
    return this.args.height ?? 260;
  }

  get viewBox() {
    return `0 0 ${this.width} ${this.height}`;
  }

  get items() {
    return this.args.series.map((s, k) => ({
      key: s.key,
      label: s.label,
      tone: toneOf(s, k, TONES),
    }));
  }

  private x = (v: number | string) => (this.args.formatX ?? String)(v);

  private y = (v: number) => (this.args.formatY ?? short)(v);

  @cached
  get geo() {
    const { data, series, limit, curve = 'natural', ticks = 6 } = this.args;
    const padL = 46;
    const padT = 10;
    const width = this.width;
    const iw = width - padL - 10;
    const ih = this.height - padT - 26;
    const base = padT + ih;
    const n = data.length;
    const xs = data.map(
      (_, i) => padL + (n > 1 ? (i * iw) / (n - 1) : iw / 2),
    );
    const vals = valuesOf(data, series);
    const top =
      this.args.max ??
      niceMax(Math.max(1, limit ?? 0, ...vals.flat()) * 1.05);
    const y = (v: number) => base - (Math.min(v, top) / top) * ih;
    const points = series.map((_, k) =>
      vals.map((v, i): Point => [xs[i]!, y(v[k]!)]),
    );
    const lines = this.items.map((item, k) => ({
      key: item.key,
      tone: item.tone,
      d: linePath(points[k]!, curve),
      style: style(`--k: ${k}`),
      dots: points[k]!.map(([cx, cy], i) => ({ i, cx, cy })),
    }));
    const yTicks = Array.from({ length: ticks + 1 }, (_, i) => {
      const t = (top * i) / ticks;
      return { i, y: y(t), label: this.y(t) };
    });
    const minor = Array.from(
      { length: ticks * 4 + 1 },
      (_, i) => base - (i * ih) / (ticks * 4),
    );
    // column rules every quarter, + marks on the eighths
    const cols = Array.from({ length: 5 }, (_, i) => padL + (i * iw) / 4);
    const crosses = Array.from(
      { length: 8 },
      (_, i) => padL + ((i + 0.5) * iw) / 8,
    ).flatMap((cx, i) =>
      yTicks.slice(1).map((t) => ({
        key: `${i}-${t.i}`,
        d: `M${cx - 4},${t.y}H${cx + 4}M${cx},${t.y - 4}V${t.y + 4}`,
      })),
    );
    const every = Math.max(
      1,
      Math.ceil(n / Math.max(2, Math.floor(iw / 64))),
    );
    const labels = data.flatMap((r, i) =>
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
      base,
      xs,
      points,
      vals,
      lines,
      yTicks,
      minor,
      cols,
      crosses,
      labels,
      limitY: limit == null ? null : { y: y(limit) },
      tripped: limit != null && vals.some((v) => v.some((q) => q >= limit)),
      right: width - 10,
      ruleTop: padT - 6,
      spine: padL - 8,
      tickStart: padL - 12,
      labelX: padL - 14,
      labelY: this.height - 6,
    };
  }

  get words() {
    return this.geo.tripped ? (this.args.alarm ?? ALARM) : [];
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
        y: geo.points[k]![i]![1],
      })),
    };
  }

  get tip() {
    const i = this.hover;
    const { geo } = this;
    if (i === null || i >= geo.xs.length) return null;
    return {
      x: this.x(this.args.data[i]![this.args.xKey]!),
      at: geo.xs[i]!,
      width: geo.width,
      rows: this.items.map((item, k) => ({
        ...item,
        value: this.y(geo.vals[i]![k]!),
      })),
    };
  }

  move = (event: PointerEvent) =>
    (this.hover = nearest(this.geo.xs, pointerX(event)));

  leave = () => (this.hover = null);

  <template>
    <div class="eu-ac eu-lc" ...attributes>
      {{#if (either @title @status)}}
        <ChartHead
          @title={{@title}}
          @titleJp={{@titleJp}}
          @description={{@description}}
          @status={{@status}}
        />
      {{/if}}
      <div class="eu-ac-plot" {{plotWidth this.setWidth}}>
        <svg
          width={{this.width}}
          height={{this.height}}
          viewBox={{this.viewBox}}
          data-bloom
          role="img"
          aria-label={{if @title @title "Line chart"}}
          {{on "pointermove" this.move}}
          {{on "pointerleave" this.leave}}
        >
          {{! horizontal grid (Modern, Mono) }}
          {{#each this.geo.yTicks key="i" as |tick|}}
            <line
              class="eu-ac-grid eu-lc-row"
              x1={{this.geo.padL}}
              x2={{this.geo.right}}
              y1={{tick.y}}
              y2={{tick.y}}
            ></line>
          {{/each}}
          {{! column rules and + field (Original) }}
          <g class="eu-lc-cols">
            {{#each this.geo.cols key="@identity" as |cx|}}
              <line
                x1={{cx}}
                x2={{cx}}
                y1={{this.geo.ruleTop}}
                y2={{this.geo.base}}
              ></line>
            {{/each}}
          </g>
          <g class="eu-lc-cross">
            {{#each this.geo.crosses key="key" as |cross|}}
              <path d={{cross.d}}></path>
            {{/each}}
          </g>
          {{! the ruler: signed ticks down the left }}
          <g class="eu-lc-ruler">
            <line
              class="eu-lc-ruler-spine"
              x1={{this.geo.spine}}
              x2={{this.geo.spine}}
              y1={{this.geo.ruleTop}}
              y2={{this.geo.base}}
            ></line>
            {{#each this.geo.minor key="@index" as |my|}}
              <line
                class="eu-lc-ruler-tick"
                x1={{this.geo.tickStart}}
                x2={{this.geo.spine}}
                y1={{my}}
                y2={{my}}
              ></line>
            {{/each}}
          </g>
          {{#each this.geo.yTicks key="i" as |tick|}}
            <text
              class="eu-ac-tick eu-lc-ylabel"
              x={{this.geo.labelX}}
              y={{tick.y}}
              text-anchor="end"
              dominant-baseline="central"
            >{{tick.label}}</text>
          {{/each}}
          <line
            class="eu-lc-floor"
            x1={{this.geo.spine}}
            x2={{this.geo.right}}
            y1={{this.geo.base}}
            y2={{this.geo.base}}
          ></line>
          {{#each this.geo.labels key="i" as |label|}}
            <text
              class="eu-ac-tick eu-lc-xlabel"
              x={{label.x}}
              y={{this.geo.labelY}}
              text-anchor={{label.anchor}}
            >{{label.text}}</text>
          {{/each}}

          {{#if this.geo.limitY}}
            <line
              class="eu-lc-limit"
              x1={{this.geo.padL}}
              x2={{this.geo.right}}
              y1={{this.geo.limitY.y}}
              y2={{this.geo.limitY.y}}
            ></line>
          {{/if}}

          {{#each this.geo.lines key="key" as |line|}}
            <g class="eu-ac-series" data-tone={{line.tone}}>
              <path
                class="eu-lc-line"
                d={{line.d}}
                pathLength="1"
                style={{line.style}}
              ></path>
              {{#if @dots}}
                {{#each line.dots key="i" as |dot|}}
                  <circle
                    class="eu-lc-dot"
                    cx={{dot.cx}}
                    cy={{dot.cy}}
                    r="3"
                  ></circle>
                {{/each}}
              {{/if}}
            </g>
          {{/each}}

          {{#if this.cursor}}
            <g class="eu-ac-cursor">
              <line
                x1={{this.cursor.x}}
                x2={{this.cursor.x}}
                y1={{this.geo.padT}}
                y2={{this.geo.base}}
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
        <div class="eu-lc-alarm" aria-live="polite">
          {{#each this.words key="@identity" as |word|}}
            <span>{{word}}</span>
          {{/each}}
        </div>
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
