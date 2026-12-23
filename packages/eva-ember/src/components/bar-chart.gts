import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { guidFor } from '@ember/object/internals';
import { on } from '@ember/modifier';
import { modifier } from 'ember-modifier';
import {
  niceMax,
  plotWidth,
  pointerX,
  px,
  style,
  sum,
  toneOf,
  valuesOf,
  type ChartDatum,
  type ChartRange,
  type ChartSeries,
  type ChartStatus,
  type ChartTone,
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
    /** The fields to draw, stacked bottom to top in order. */
    series: ChartSeries[];
    /** Column indexes in `@data` drawn as capsule stacks (Original) or accent bars. */
    highlight?: number[];
    /** a column total at or past this turns amber */
    warn?: number;
    /** a column total at or past this turns red */
    alert?: number;
    /** True slams every column to the ceiling. Passing true or false keeps headroom for it. */
    spike?: boolean;
    /**
     * the tallest resting column sits at 1/spikeScale of the plot
     * @default 2.8
     */
    spikeScale?: number;
    /** Readouts in the card head; the head needs `@title` or `@status`. */
    status?: ChartStatus[];
    /** outlined tags under the plot */
    tags?: string[];
    /**
     * Show y ticks.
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
     * @default 240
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

const TONES: ChartTone[] = ['mint', 'blue', 'amber', 'red'];
const GRADIENTS: ChartTone[] = ['mint', 'blue', 'amber', 'red', 'grey'];

// spike timing, ms: one column's rise, the left to right cascade, the white
// strike on impact, and how often a landed column moves
const RISE = 150;
const SPREAD = 150;
const STRIKE = 40;
const JITTER_MS = 83;
const CAPSULE = 15;

type Clock =
  | { phase: 'rest' }
  | { phase: 'rise'; t: number }
  | { phase: 'live'; tick: number };

/** A repeatable 0..1 per column per tick; tick 0 is the landing itself. */
const jitter = (i: number, tick: number) => {
  if (!tick) return 0.5;
  const x = Math.sin(i * 12.9898 + tick * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const stagger = (columns: number) =>
  Math.min(26, SPREAD / Math.max(1, columns - 1));

/** Drives the spike frame by frame; CSS only eases the columns back down. */
const spikeClock = modifier(
  (
    _element: Element,
    [spike, columns, set]: [boolean | undefined, number, (c: Clock) => void],
  ) => {
    let frame = 0;
    let interval = 0;
    const live = () => {
      let tick = 0;
      set({ phase: 'live', tick });
      interval = window.setInterval(
        () => set({ phase: 'live', tick: ++tick }),
        JITTER_MS,
      );
    };
    if (!spike) {
      frame = requestAnimationFrame(() => set({ phase: 'rest' }));
    } else if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame = requestAnimationFrame(() => set({ phase: 'live', tick: 0 }));
    } else {
      const start = performance.now();
      const end = (columns - 1) * stagger(columns) + RISE + STRIKE;
      const step = () => {
        const t = performance.now() - start;
        if (t >= end) return live();
        set({ phase: 'rise', t });
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(interval);
    };
  },
);

const short = (v: number) =>
  Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v));

const barStyle = (y: number, height: number, i: number) =>
  style(`y: ${px(y)}; height: ${px(Math.max(0, height))}; --i: ${i}`);

export default class EvaBarChart extends Component<Signature> {
  @tracked private width = 560;
  @tracked private hover: number | null = null;
  @tracked private range = this.args.ranges?.[0]?.points ?? 0;
  @tracked private clock: Clock = { phase: 'rest' };

  private uid = guidFor(this);
  private clip = `url(#${this.uid}-clip)`;

  setWidth = (width: number) => (this.width = width);
  setClock = (clock: Clock) => (this.clock = clock);
  setRange = (points: number) => {
    this.hover = null;
    this.range = points;
  };

  get height() {
    return this.args.height ?? 240;
  }

  get viewBox() {
    return `0 0 ${this.width} ${this.height}`;
  }

  /** A new range draws a new SVG, so the entry animations play again. */
  get drawing() {
    return [this.range];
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

  get columns() {
    return this.rows.length;
  }

  get spiking() {
    return this.args.spike ? '' : undefined;
  }

  get headroom() {
    return this.args.spike !== undefined;
  }

  get items() {
    return this.args.series.map((s, k) => ({
      key: s.key,
      label: s.label,
      tone: toneOf(s, k, TONES),
    }));
  }

  get gradients() {
    return GRADIENTS.map((tone) => ({ tone, id: `${this.uid}-${tone}` }));
  }

  private x = (v: number | string) => (this.args.formatX ?? String)(v);

  private y = (v: number) => (this.args.formatY ?? short)(v);

  @cached
  get geo() {
    const { series, axes, warn, alert, spike, spikeScale = 2.8 } = this.args;
    const rows = this.rows;
    const clock = this.clock;
    const offset = this.args.data.length - rows.length;
    const hi = new Set((this.args.highlight ?? []).map((i) => i - offset));
    const padL = axes ? 40 : 6;
    const padT = 6;
    const width = this.width;
    const iw = width - padL - 6;
    const ih = this.height - padT - 40;
    const base = padT + ih;
    const n = rows.length;
    const band = iw / Math.max(1, n);
    const calm = valuesOf(rows, series);
    const calmTot = calm.map(sum);
    const tallest = Math.max(1, ...calmTot);
    // With spike set, resting columns leave room for the columns to surge.
    const ymax = this.headroom
      ? tallest * Math.max(1.2, spikeScale)
      : niceMax(tallest * 1.08);
    // each column lands between 94% and 106% of the plot
    const goal = calmTot.map((_, i) => (0.94 + ((i * 37) % 11) / 80) * ymax);
    const step = stagger(n);
    const now = calmTot.map((b, i) => {
      if (!spike || clock.phase === 'rest') return b;
      if (clock.phase === 'rise') {
        const p = Math.min(1, Math.max(0, (clock.t - i * step) / RISE));
        return b + (goal[i]! - b) * p;
      }
      return goal[i]! * (1 + (jitter(i, clock.tick) - 0.5) * 0.07);
    });
    const vals = calm.map((v, i) => {
      const [was, is] = [calmTot[i]!, now[i]!];
      if (is === was) return v;
      return v.map((q) => (was ? (q * is) / was : is / v.length));
    });
    const tot = vals.map(sum);
    // live columns keep their landed level, so the flash never restarts
    const shown = spike && clock.phase === 'live' ? goal : tot;
    const level = (i: number) =>
      alert != null && shown[i]! >= alert
        ? 'alert'
        : warn != null && shown[i]! >= warn
          ? 'warn'
          : undefined;
    const y = (v: number) => base - (v / ymax) * ih;
    const x0 = (i: number) => padL + i * band;

    const bars = vals.flatMap((v, i) => {
      let acc = 0;
      return v.map((value, k) => {
        const top = y(acc + value);
        const height = y(acc) - top;
        acc += value;
        const last = k === v.length - 1;
        return {
          key: `${i}-${k}`,
          tone: hi.has(i) ? 'amber' : toneOf(series[k]!, k, TONES),
          level: level(i),
          top: last ? '' : undefined,
          x: x0(i) + band * 0.16,
          width: band * 0.68,
          rx: last ? 4 : 0,
          style: barStyle(top, height, i),
        };
      });
    });

    // columns that touch, so the tops read as one stepped silhouette
    const plate = vals.flatMap((v, i) => {
      if (hi.has(i)) return [];
      let acc = 0;
      return v.map((value, k) => {
        const top = y(acc + value);
        const height = y(acc) - top;
        acc += value;
        const lv = level(i);
        const tone =
          lv === 'alert'
            ? 'red'
            : lv === 'warn'
              ? 'amber'
              : toneOf(series[k]!, k, TONES);
        return {
          key: `${i}-${k}`,
          level: lv,
          x: x0(i) - 0.3,
          width: band + 0.6,
          fill: `url(#${this.uid}-${tone})`,
          style: barStyle(top, height, i),
        };
      });
    });

    const caps = [...hi]
      .filter((i) => i >= 0 && i < n)
      .flatMap((i) => {
        const count = Math.max(
          1,
          Math.round((tot[i]! / ymax) * (ih / CAPSULE)),
        );
        return Array.from({ length: count }, (_, j) => ({
          key: `${i}-${j}`,
          x: x0(i) + band * 0.06,
          width: band * 0.88,
          y: base - (j + 1) * CAPSULE + 2,
          style: style(`--j: ${j}`),
        }));
      });

    // the columns hitting the ceiling this frame get a white cap
    const impacts = tot.flatMap((_, i) => {
      if (!spike || clock.phase !== 'rise') return [];
      const since = clock.t - (i * step + RISE);
      if (since < 0 || since >= STRIKE) return [];
      return [
        {
          i,
          barX: x0(i) + band * 0.16,
          barWidth: band * 0.68,
          plateX: x0(i) - 0.3,
          plateWidth: band + 0.6,
        },
      ];
    });

    const topTicks = Array.from({ length: Math.floor(iw / 9) }, (_, j) => j)
      .filter((j) => j % 12 !== 11)
      .map((j) => ({
        x: padL + 4 + j * 9,
        major: j % 6 === 0 ? '' : undefined,
        y2: padT + (j % 6 === 0 ? 11 : 8),
      }));
    const axisTicks = Array.from(
      { length: Math.floor(iw / 6) + 1 },
      (_, j) => ({
        x: padL + j * 6,
        major: j % 5 === 0 ? '' : undefined,
        y1: base + (j % 5 === 0 ? 2 : 5),
        y2: base + (j % 5 === 0 ? 12 : 9),
      }),
    );
    const guides = Array.from(
      { length: Math.ceil(iw / 36) + 2 },
      (_, j) => padL + j * 36,
    );
    const yTicks = [0, 1, 2, 3, 4].map((i) => {
      const t = (ymax * i) / 4;
      return { i, y: y(t), label: this.y(t) };
    });
    const every = Math.max(
      1,
      Math.ceil(n / Math.max(2, Math.floor(iw / 56))),
    );
    const labels = rows.flatMap((r, i) =>
      i % every === 0
        ? [{ i, x: x0(i) + band / 2, text: this.x(r[this.args.xKey]!) }]
        : [],
    );
    return {
      width,
      padL,
      padT,
      iw,
      ih,
      base,
      band,
      n,
      x0,
      vals,
      bars,
      plate,
      caps,
      impacts,
      ceilingHit: impacts.length ? '' : undefined,
      impactHeight: padT + ih * 0.08,
      topTicks,
      axisTicks,
      guides,
      guideTop: padT + 16,
      yTicks,
      labels,
      right: width - 6,
      end: padL + iw,
      tickX: padL - 8,
      labelY: this.height - 8,
      axisY: base + 1,
      axisY2: base + 12,
    };
  }

  get hoverX() {
    const i = this.hover;
    return i === null || i >= this.geo.n ? null : { x: this.geo.x0(i) };
  }

  get tip() {
    const i = this.hover;
    const { geo } = this;
    if (i === null || i >= geo.n) return null;
    return {
      x: this.x(this.rows[i]![this.args.xKey]!),
      at: geo.x0(i) + geo.band / 2,
      width: geo.width,
      rows: this.items.map((item, k) => ({
        ...item,
        value: this.y(geo.vals[i]![k]!),
      })),
    };
  }

  move = (event: PointerEvent) => {
    const i = Math.floor((pointerX(event) - this.geo.padL) / this.geo.band);
    this.hover = i >= 0 && i < this.geo.n ? i : null;
  };

  leave = () => (this.hover = null);

  <template>
    <div
      class="eu-ac eu-bc"
      data-spike={{this.spiking}}
      {{spikeClock @spike this.columns this.setClock}}
      ...attributes
    >
      {{#if (any @title @ranges @status)}}
        <ChartHead
          @title={{@title}}
          @titleJp={{@titleJp}}
          @description={{@description}}
          @status={{@status}}
          @ranges={{this.ranges}}
          @onRange={{this.setRange}}
        />
      {{/if}}
      <div class="eu-ac-plot" {{plotWidth this.setWidth}}>
        {{#each this.drawing key="@identity"}}
          <svg
            width={{this.width}}
            height={{this.height}}
            viewBox={{this.viewBox}}
            data-bloom
            role="img"
            aria-label={{if @title @title "Bar chart"}}
            {{on "pointermove" this.move}}
            {{on "pointerleave" this.leave}}
          >
            <defs>
              <clipPath id="{{this.uid}}-clip">
                <rect
                  x={{this.geo.padL}}
                  y="0"
                  width={{this.geo.iw}}
                  height={{this.geo.base}}
                ></rect>
              </clipPath>
              {{#each this.gradients key="tone" as |g|}}
                <linearGradient id={{g.id}} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0"
                    class="eu-bc-stop-top"
                    data-tone={{g.tone}}
                  ></stop>
                  <stop
                    offset="1"
                    class="eu-bc-stop-low"
                    data-tone={{g.tone}}
                  ></stop>
                </linearGradient>
              {{/each}}
            </defs>

            {{#each this.geo.yTicks key="i" as |tick|}}
              <line
                class="eu-ac-grid"
                x1={{this.geo.padL}}
                x2={{this.geo.right}}
                y1={{tick.y}}
                y2={{tick.y}}
              ></line>
            {{/each}}
            {{#if @axes}}
              {{#each this.geo.yTicks key="i" as |tick|}}
                <text
                  class="eu-ac-tick"
                  x={{this.geo.tickX}}
                  y={{tick.y}}
                  text-anchor="end"
                  dominant-baseline="central"
                >{{tick.label}}</text>
              {{/each}}
            {{/if}}

            {{#if this.hoverX}}
              <rect
                class="eu-bc-hover"
                x={{this.hoverX.x}}
                y={{this.geo.padT}}
                width={{this.geo.band}}
                height={{this.geo.ih}}
              ></rect>
            {{/if}}

            {{! shadcn bars (Modern, Mono) }}
            <g class="eu-bc-bars">
              {{#each this.geo.bars key="key" as |bar|}}
                <rect
                  class="eu-bc-bar"
                  data-tone={{bar.tone}}
                  data-level={{bar.level}}
                  data-top={{bar.top}}
                  x={{bar.x}}
                  width={{bar.width}}
                  rx={{bar.rx}}
                  style={{bar.style}}
                ></rect>
              {{/each}}
              {{#each this.geo.impacts key="i" as |hit|}}
                <rect
                  class="eu-bc-impact"
                  x={{hit.barX}}
                  width={{hit.barWidth}}
                  y="0"
                  height={{this.geo.impactHeight}}
                ></rect>
              {{/each}}
            </g>

            {{! the energy plate (Original) }}
            <g class="eu-bc-plate" clip-path={{this.clip}}>
              <g>
                <g class="eu-bc-guides">
                  {{#each this.geo.guides key="@identity" as |gx|}}
                    <line
                      x1={{gx}}
                      x2={{gx}}
                      y1={{this.geo.guideTop}}
                      y2={{this.geo.base}}
                    ></line>
                  {{/each}}
                </g>
                <g class="eu-bc-ruler">
                  {{#each this.geo.topTicks key="x" as |t|}}
                    <line
                      data-major={{t.major}}
                      x1={{t.x}}
                      x2={{t.x}}
                      y1={{this.geo.padT}}
                      y2={{t.y2}}
                    ></line>
                  {{/each}}
                </g>
                <g class="eu-bc-rise">
                  {{#each this.geo.plate key="key" as |step|}}
                    <rect
                      class="eu-bc-step"
                      data-level={{step.level}}
                      x={{step.x}}
                      width={{step.width}}
                      fill={{step.fill}}
                      style={{step.style}}
                    ></rect>
                  {{/each}}
                </g>
                {{#each this.geo.impacts key="i" as |hit|}}
                  <rect
                    class="eu-bc-impact"
                    x={{hit.plateX}}
                    width={{hit.plateWidth}}
                    y="0"
                    height={{this.geo.impactHeight}}
                  ></rect>
                {{/each}}
                <g class="eu-bc-caps">
                  {{#each this.geo.caps key="key" as |cap|}}
                    <rect
                      class="eu-bc-cap"
                      x={{cap.x}}
                      y={{cap.y}}
                      width={{cap.width}}
                      height="11"
                      rx="5.5"
                      style={{cap.style}}
                    ></rect>
                  {{/each}}
                </g>
              </g>
            </g>

            {{! the ceiling the spike punches through }}
            {{#if this.headroom}}
              <line
                class="eu-bc-ceiling"
                data-hit={{this.geo.ceilingHit}}
                x1={{this.geo.padL}}
                x2={{this.geo.end}}
                y1={{this.geo.padT}}
                y2={{this.geo.padT}}
              ></line>
            {{/if}}

            {{! the floor: a tick ruler (Original), a hairline (Modern, Mono) }}
            <g class="eu-bc-axis">
              <line
                class="eu-bc-axis-line"
                x1={{this.geo.padL}}
                x2={{this.geo.end}}
                y1={{this.geo.axisY}}
                y2={{this.geo.axisY}}
              ></line>
              <line
                class="eu-bc-axis-line2"
                x1={{this.geo.padL}}
                x2={{this.geo.end}}
                y1={{this.geo.axisY2}}
                y2={{this.geo.axisY2}}
              ></line>
              {{#each this.geo.axisTicks key="x" as |t|}}
                <line
                  class="eu-bc-axis-tick"
                  data-major={{t.major}}
                  x1={{t.x}}
                  x2={{t.x}}
                  y1={{t.y1}}
                  y2={{t.y2}}
                ></line>
              {{/each}}
            </g>
            {{#each this.geo.labels key="i" as |label|}}
              <text
                class="eu-ac-tick eu-bc-xlabel"
                x={{label.x}}
                y={{this.geo.labelY}}
                text-anchor="middle"
              >{{label.text}}</text>
            {{/each}}
          </svg>
        {{/each}}
        {{#if this.tip}}<ChartTip @tip={{this.tip}} />{{/if}}
      </div>
      {{#if @tags.length}}
        <ul class="eu-chart-tags">
          {{#each @tags key="@identity" as |tag|}}<li>{{tag}}</li>{{/each}}
        </ul>
      {{/if}}
      {{#if @legend}}<ChartLegend @items={{this.items}} />{{/if}}
      {{#if (any @footer @footerNote)}}
        <ChartFoot @footer={{@footer}} @note={{@footerNote}} />
      {{/if}}
    </div>
  </template>
}

const any = (...values: unknown[]) =>
  values.some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v)));
