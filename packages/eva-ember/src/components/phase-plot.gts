import Component from '@glimmer/component';
import { cached } from '@glimmer/tracking';
import drawSync, { type SyncDraw } from '../modifiers/draw-sync.ts';
import {
  clamp,
  syncSource,
  tickLabel,
  type SyncSourceArgs,
} from '../sync-model.ts';

/* geometry, viewBox units; the block lays this beside the scope at 470:480 */
const FX0 = 16;
const FX1 = 470;
const F_AXIS = 226;
const F_ROW0 = 38;
const F_LEAD = 84;

interface Signature {
  Args: SyncSourceArgs & {
    /**
     * Caption at the top left; null or "" hides it.
     * @default 'PHASE CONVERGENCE'
     */
    caption?: string | null;
    /**
     * Second part of the caption; null hides it.
     * @default '位相収束'
     */
    captionJp?: string | null;
    /**
     * Text at the top right; null hides it.
     * @default 'OFFSET Δφ °'
     */
    unit?: string | null;
    /**
     * Show channel names.
     * @default true
     */
    showLabels?: boolean;
    /**
     * Number the offset axis.
     * @default true
     */
    showScale?: boolean;
    /**
     * Draw the limit band.
     * @default true
     */
    showLimit?: boolean;
    /**
     * Accessible name of the drawing.
     * @default "<caption>: N channels, limit ±T degrees"
     */
    ariaLabel?: string;
  };
  /** The SVG, an image with a summary as its name. */
  Element: SVGSVGElement;
}

const given = <T,>(value: T | undefined, fallback: T) =>
  value === undefined ? fallback : value;

/** One lead per channel bending down to its offset on a signed scale. */
export default class EvaPhasePlot extends Component<Signature> {
  #source = syncSource();

  @cached
  get model() {
    return this.#source(this.args);
  }

  get caption() {
    return given(this.args.caption, 'PHASE CONVERGENCE');
  }
  get captionJp() {
    return given(this.args.captionJp, '位相収束');
  }
  get unit() {
    return given(this.args.unit, 'OFFSET Δφ °');
  }
  get showLabels() {
    return this.args.showLabels ?? true;
  }
  get showScale() {
    return this.args.showScale ?? true;
  }
  get showLimit() {
    return this.args.showLimit ?? true;
  }

  get name() {
    const { channels, threshold } = this.model;
    return (
      this.args.ariaLabel ??
      `${this.caption || 'Phase convergence'}: ${channels.length} channels, limit ±${threshold} degrees`
    );
  }

  fx(deg: number) {
    const { range } = this.model;
    return (
      (FX0 + FX1) / 2 + (clamp(deg, -range, range) / range) * ((FX1 - FX0) / 2)
    );
  }

  get pitch() {
    const n = this.model.channels.length;
    return n > 1 ? Math.min(24, 136 / (n - 1)) : 0;
  }

  get rows() {
    const { channels, reading } = this.model;
    return channels.map((c, k) => ({
      id: c.id,
      label: c.label,
      state: reading.states[c.id] ?? 'lock',
      y: F_ROW0 + k * this.pitch + 4,
    }));
  }

  get band() {
    const { threshold } = this.model;
    const x1 = this.fx(-threshold);
    const x2 = this.fx(threshold);
    return { x1, x2, width: x2 - x1, top: F_AXIS - 10, bottom: F_AXIS + 6 };
  }

  get zeroEnd() {
    return this.fx(0) - 3.5;
  }

  get ticks() {
    const { range } = this.model;
    const step = range <= 60 ? 10 : range <= 120 ? 15 : 30;
    const out = [];
    for (let v = -range; v <= range + 1e-9; v += step) {
      const r = Math.round(v);
      const major = r % (step * 2) === 0;
      out.push({
        x: this.fx(r),
        zero: r === 0,
        major,
        y2: F_AXIS + (r === 0 ? 10 : major ? 7 : 4),
        label: tickLabel(r),
      });
    }
    return out;
  }

  get draw(): SyncDraw {
    const pitch = this.pitch;
    const lead = this.showLabels ? F_LEAD : FX0;
    const fx = (deg: number) => this.fx(deg);
    return (svg, frame) => {
      const lines = svg.querySelectorAll('[data-sync-fan]');
      const ends = svg.querySelectorAll('[data-sync-end]');
      frame.offsets.forEach((offset, k) => {
        const y = F_ROW0 + k * pitch;
        const x = fx(offset);
        lines[k]?.setAttribute(
          'd',
          `M${lead} ${y.toFixed(1)}H${150 + k * 6}L${x.toFixed(1)} ${F_AXIS}`,
        );
        ends[k]?.setAttribute('x', (x - 3.5).toFixed(1));
      });
    };
  }

  <template>
    <svg
      class="eu-sync-svg eu-sync-part eu-sync-phase"
      data-bloom
      viewBox="0 0 470 266"
      data-state={{this.model.reading.state}}
      role="img"
      aria-label={{this.name}}
      {{drawSync this.model this.draw}}
      ...attributes
    >
      {{#if this.caption}}
        <text class="eu-sync-cap" x="0" y="12">{{this.caption}}{{#if this.captionJp}} <tspan class="eu-sync-cap-jp">{{this.captionJp}}</tspan>{{/if}}</text>
      {{/if}}
      {{#if this.showLimit}}
        <rect class="eu-sync-band" x={{this.band.x1}} y={{this.band.top}} width={{this.band.width}} height="10"></rect>
        <line class="eu-sync-limit" x1={{this.band.x1}} x2={{this.band.x1}} y1={{this.band.top}} y2={{this.band.bottom}}></line>
        <line class="eu-sync-limit" x1={{this.band.x2}} x2={{this.band.x2}} y1={{this.band.top}} y2={{this.band.bottom}}></line>
      {{/if}}
      {{#each this.rows key="id" as |row|}}
        <g class="eu-sync-fan-row" data-state={{row.state}}>
          {{#if this.showLabels}}
            <text class="eu-sync-lbl" x="0" y={{row.y}}>{{row.label}}</text>
          {{/if}}
          <path class="eu-sync-fan" data-sync-fan></path>
          <rect class="eu-sync-end" data-sync-end x={{this.zeroEnd}} y="222.5" width="7" height="7"></rect>
        </g>
      {{/each}}
      <line class="eu-sync-axis" x1="16" x2="470" y1="226" y2="226"></line>
      {{#if this.showScale}}
        {{#each this.ticks key="x" as |tick|}}
          <g>
            <line class="eu-sync-tick" data-major={{if tick.major ""}} data-zero={{if tick.zero ""}} x1={{tick.x}} x2={{tick.x}} y1="226" y2={{tick.y2}}></line>
            {{#if tick.major}}
              <text class="eu-sync-num" data-zero={{if tick.zero ""}} x={{tick.x}} y="248" text-anchor="middle">{{tick.label}}</text>
            {{/if}}
          </g>
        {{/each}}
      {{/if}}
      {{#if this.unit}}
        <text class="eu-sync-unit" x="470" y="12" text-anchor="end">{{this.unit}}</text>
      {{/if}}
    </svg>
  </template>
}
