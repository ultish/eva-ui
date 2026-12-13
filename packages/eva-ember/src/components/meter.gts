import Component from '@glimmer/component';
import { guidFor } from '@ember/object/internals';
import { htmlSafe } from '@ember/template';

/** The colour a gauge draws in. Each theme maps it (Mono to greys only). */
export type GaugeTone = 'mint' | 'amber' | 'red' | 'grey';
/** Track thickness. */
export type GaugeSize = 'sm' | 'md' | 'lg';
/** Where the value falls against low / high / optimum (as HTML meter reads it). */
export type MeterLevel = 'optimum' | 'suboptimal' | 'critical';

export interface GaugeValueDetails {
  min: number;
  max: number;
  /** Where the value sits between min and max, 0 to 100. */
  percent: number;
}

interface Signature {
  Args: {
    value: number;
    min?: number;
    max?: number;
    low?: number;
    high?: number;
    /** Below `low` means low is good, above `high` means high is good. */
    optimum?: number;
    /** Text above the gauge, left. */
    label?: string;
    /** Show the value above the gauge, right. */
    showValue?: boolean;
    /** Replaces the default "64%"; also read to screen readers. */
    formatValue?: (
      value: number,
      details: GaugeValueDetails,
    ) => string | number;
    /** Tick marks under the gauge: true for 10 intervals, or the count. */
    ticks?: boolean | number;
    /** Draw as this many cells instead of a continuous bar. */
    segments?: number;
    /** Fixed colour. Omit to derive it from low / high / optimum. */
    tone?: GaugeTone;
    /** Mark low and high on the track; on when either is given. */
    marks?: boolean;
    size?: GaugeSize;
    /** Draw the framed box around the gauge. */
    box?: boolean;
  };
  Element: HTMLDivElement;
}

const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));

/** The HTML <meter> region algorithm. */
export function meterLevel(
  value: number,
  {
    min = 0,
    max = 100,
    low,
    high,
    optimum,
  }: Pick<Signature['Args'], 'min' | 'max' | 'low' | 'high' | 'optimum'>,
): MeterLevel {
  const v = clamp(value, min, max);
  const lo = clamp(low ?? min, min, max);
  const hi = clamp(high ?? max, lo, max);
  const opt = clamp(optimum ?? (min + max) / 2, min, max);
  if (opt < lo)
    return v <= lo ? 'optimum' : v <= hi ? 'suboptimal' : 'critical';
  if (opt > hi)
    return v >= hi ? 'optimum' : v >= lo ? 'suboptimal' : 'critical';
  return v >= lo && v <= hi ? 'optimum' : 'suboptimal';
}

const LEVEL_TONE: Record<MeterLevel, GaugeTone> = {
  optimum: 'mint',
  suboptimal: 'amber',
  critical: 'red',
};

export default class EvaMeter extends Component<Signature> {
  labelId = `${guidFor(this)}-label`;

  get min() {
    return this.args.min ?? 0;
  }

  get max() {
    return this.args.max ?? 100;
  }

  get level() {
    return meterLevel(this.args.value, this.args);
  }

  get tone() {
    return this.args.tone ?? LEVEL_TONE[this.level];
  }

  /** 0 to 1: where n sits on the scale. */
  fraction(n: number) {
    return clamp((n - this.min) / (this.max - this.min || 1), 0, 1);
  }

  at(n: number) {
    return htmlSafe(
      `inset-inline-start: ${(this.fraction(n) * 100).toFixed(3)}%`,
    );
  }

  get now() {
    return clamp(this.args.value, this.min, this.max);
  }

  get formatted() {
    const { value, formatValue } = this.args;
    if (!formatValue) {
      return new Intl.NumberFormat(undefined, { style: 'percent' }).format(
        value / 100,
      );
    }
    const { min, max } = this;
    const percent = this.fraction(value) * 100;
    return String(formatValue(value, { min, max, percent }));
  }

  get fill() {
    return htmlSafe(`width: ${this.fraction(this.args.value) * 100}%`);
  }

  get cells() {
    const count = Math.round(this.args.segments ?? 0);
    const lit = Math.round(this.fraction(this.args.value) * count);
    return Array.from({ length: Math.max(0, count) }, (_, i) => i < lit);
  }

  get marks() {
    const { low, high, marks } = this.args;
    if (!(marks ?? (low !== undefined || high !== undefined))) return [];
    return [low, high]
      .filter(
        (n): n is number => n !== undefined && n > this.min && n < this.max,
      )
      .map((n) => this.at(n));
  }

  get ticks() {
    const { ticks } = this.args;
    const count =
      ticks === true
        ? 10
        : typeof ticks === 'number'
          ? Math.max(1, Math.round(ticks))
          : 0;
    if (!count) return [];
    return Array.from({ length: count + 1 }, (_, i) => ({
      major: i === 0 || i === count || i * 2 === count,
      style: htmlSafe(`inset-inline-start: ${((i / count) * 100).toFixed(3)}%`),
    }));
  }

  <template>
    <div
      class="eu-progress eu-mtr {{if @box 'eu-life-box eu-mtr-box'}}"
      data-tone={{this.tone}}
      data-level={{this.level}}
      role="meter"
      aria-valuemin={{this.min}}
      aria-valuemax={{this.max}}
      aria-valuenow={{this.now}}
      aria-valuetext={{this.formatted}}
      aria-label={{unless @label "Meter"}}
      aria-labelledby={{if @label this.labelId}}
      ...attributes
    >
      {{#if (or @label @showValue)}}
        <div class="eu-prog-head">
          {{#if @label}}
            <span class="eu-field-label" id={{this.labelId}}>{{@label}}</span>
          {{/if}}
          {{#if @showValue}}
            <span
              class="eu-ctrl-val eu-mtr-val"
              aria-hidden="true"
            >{{this.formatted}}</span>
          {{/if}}
        </div>
      {{/if}}
      <div class="eu-mtr-rail">
        {{#if this.cells.length}}
          <div class="eu-mtr-cells" data-size={{if @size @size "md"}}>
            {{#each this.cells key="@index" as |lit|}}
              <span class="eu-mtr-cell" data-lit={{if lit ""}}></span>
            {{/each}}
          </div>
        {{else}}
          <div class="eu-prog-track" data-size={{if @size @size "md"}}>
            <div class="eu-prog-fill eu-mtr-fill" style={{this.fill}}></div>
          </div>
        {{/if}}
        {{#each this.marks key="@index" as |style|}}
          <span class="eu-mtr-mark" style={{style}} aria-hidden="true"></span>
        {{/each}}
      </div>
      {{#if this.ticks.length}}
        <div class="eu-mtr-ticks" aria-hidden="true">
          {{#each this.ticks key="@index" as |tick|}}
            <span
              class="eu-mtr-tick"
              data-major={{if tick.major ""}}
              style={{tick.style}}
            ></span>
          {{/each}}
        </div>
      {{/if}}
    </div>
  </template>
}

const or = (a: unknown, b: unknown) => Boolean(a) || Boolean(b);
