import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { guidFor } from '@ember/object/internals';
import { modifier } from 'ember-modifier';
import drawSync, { type SyncDraw } from '../modifiers/draw-sync.ts';
import {
  clamp,
  signed,
  syncSource,
  type SyncSourceArgs,
  type SyncState,
} from '../sync-model.ts';

/* geometry, viewBox units; same 1000-wide scale as the plot and scope in the block */
const STRIP0 = 24;
const ROW = 46;
const SH = 36;
const WIDE = { W: 1000, LABEL_W: 98, VAL_W: 76, TAG_W: 174, TAG_GAP: 14 };
/** under this rendered width the 1000-unit drawing would shrink its type below
 * 7 px, so the strips are laid out again at one unit per pixel instead */
const COMPACT_BELOW = 560;
const SHORT_TAG: Record<SyncState, string> = {
  lock: 'LOCK',
  drift: 'DRIFT',
  out: 'OUT',
};

/**
 * The tag wording for each channel state (`lock`, `drift`, `out`); `jp` is the
 * small second word.
 */
export type OffsetStripTags = Partial<
  Record<SyncState, { label: string; jp?: string }>
>;

const DEFAULT_TAGS: Required<OffsetStripTags> = {
  lock: { label: 'LOCK', jp: '同期' },
  drift: { label: 'DRIFT', jp: '偏差' },
  out: { label: 'OUT OF PHASE', jp: '位相逸脱' },
};

/** Reports the element's rendered width. */
const measure = modifier(
  (element: Element, [report]: [(width: number) => void]) => {
    let raf = 0;
    const observer = new ResizeObserver(([e]) => {
      const width = Math.round(e!.contentRect.width);
      // a new layout changes the height: apply it outside the observer
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => report(width));
    });
    observer.observe(element);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  },
);

interface Signature {
  Args: SyncSourceArgs & {
    /**
     * Caption at the top left; null or "" hides it.
     * @default 'OFFSET HISTORY'
     */
    caption?: string | null;
    /**
     * Second part of the caption; null hides it.
     * @default '位相偏差履歴'
     */
    captionJp?: string | null;
    /**
     * Text at the top right; null hides it.
     * @default "±<range>° · LAST <history> s"
     */
    unit?: string | null;
    /**
     * Show channel names.
     * @default true
     */
    showLabels?: boolean;
    /**
     * Show the current offset.
     * @default true
     */
    showValues?: boolean;
    /**
     * Show the state tag.
     * @default true
     */
    showTags?: boolean;
    /**
     * Show seconds under the strips.
     * @default true
     */
    showTimeAxis?: boolean;
    /** Tag wording per state. */
    tags?: OffsetStripTags;
    /**
     * Accessible name of the drawing.
     * @default "<caption>: N channels over the last H seconds, …"
     */
    ariaLabel?: string;
  };
  /** The SVG, an image with a summary as its name. */
  Element: SVGSVGElement;
}

const given = <T,>(value: T | undefined, fallback: T) =>
  value === undefined ? fallback : value;

/** Each channel's offset over the last seconds against the limit band. */
export default class EvaOffsetStrips extends Component<Signature> {
  #source = syncSource();
  id = guidFor(this);
  @tracked boxWidth = 0;

  @cached
  get model() {
    return this.#source(this.args);
  }

  setWidth = (width: number) => (this.boxWidth = width);

  get caption() {
    return given(this.args.caption, 'OFFSET HISTORY');
  }
  get captionJp() {
    return given(this.args.captionJp, '位相偏差履歴');
  }
  get unit() {
    const { range, history } = this.model;
    return given(this.args.unit, `±${range}° · LAST ${history} s`);
  }

  // a hidden or unlaid-out box measures 0: keep the wide layout then
  get compact() {
    return this.boxWidth > 0 && this.boxWidth < COMPACT_BELOW;
  }

  @cached
  get layout() {
    const { showLabels = true, showValues = true } = this.args;
    const showTags = this.args.showTags ?? true;
    const timeAxis = this.args.showTimeAxis ?? true;
    const { W, LABEL_W, VAL_W, TAG_W, TAG_GAP } = this.compact
      ? {
          W: Math.max(this.boxWidth, 300),
          LABEL_W: 58,
          VAL_W: 58,
          TAG_W: 58,
          TAG_GAP: 8,
        }
      : WIDE;
    const tagX = showTags ? W - TAG_W : W;
    const valX = showTags ? tagX - TAG_GAP : W;
    const x0 = showLabels ? LABEL_W : 0;
    const x1 = showValues ? valX - VAL_W : tagX - (showTags ? TAG_GAP : 0);
    const n = this.model.channels.length;
    return {
      W,
      height: STRIP0 + n * ROW + (timeAxis ? 26 : 0),
      showLabels,
      showValues,
      showTags,
      timeAxis,
      tagX,
      valX,
      x0,
      x1,
      width: x1 - x0,
      tagWidth: W - tagX - 1,
      tagTextX: tagX + (this.compact ? 7 : 10),
    };
  }

  get viewBox() {
    return `0 0 ${this.layout.W} ${this.layout.height}`;
  }

  get name() {
    const { channels, history, threshold } = this.model;
    return (
      this.args.ariaLabel ??
      `${this.caption || 'Offset history'}: ${channels.length} channels over the last ${history} seconds, limit ±${threshold} degrees`
    );
  }

  get rows() {
    const { channels, reading, range, threshold } = this.model;
    const { x0, x1 } = this.layout;
    const half = (Math.min(threshold, range) / range) * (SH / 2);
    const words = { ...DEFAULT_TAGS, ...this.args.tags };
    return channels.map((c, k) => {
      const state = reading.states[c.id] ?? 'lock';
      const off = reading.offsets[c.id];
      const top = STRIP0 + k * ROW;
      const bandTop = top + SH / 2 - half;
      const bandBottom = top + SH / 2 + half;
      const inId = `${this.id}-in-${k}`;
      const outId = `${this.id}-out-${k}`;
      return {
        id: c.id,
        label: c.label,
        state,
        value: off === undefined ? '' : `${signed(off)}°`,
        word:
          this.compact && !this.args.tags?.[state]
            ? SHORT_TAG[state]
            : words[state].label,
        jp: this.compact ? undefined : words[state].jp,
        top,
        middle: top + SH / 2,
        labelY: top + SH / 2 + 4,
        valueY: top + SH / 2 + 5,
        tagY: top + 1,
        nowTop: top - 2,
        nowBottom: top + SH + 2,
        bandTop,
        bandBottom,
        bandHeight: bandBottom - bandTop,
        inId,
        outId,
        inUrl: `url(#${inId})`,
        outUrl: `url(#${outId})`,
        outPath: `M${x0} ${top - 2}H${x1}V${bandTop}H${x0}Z M${x0} ${bandBottom}H${x1}V${top + SH + 2}H${x0}Z`,
      };
    });
  }

  get ticks() {
    if (!this.layout.timeAxis) return [];
    const { history, channels } = this.model;
    const { x0, x1 } = this.layout;
    const compact = this.compact;
    const step =
      history <= 6
        ? compact
          ? 2
          : 1
        : history <= 15
          ? compact
            ? 6
            : 3
          : compact
            ? 10
            : 5;
    const y = STRIP0 + channels.length * ROW - 6;
    const out = [];
    for (let s = 0; s <= history + 1e-9; s += step) {
      const x = x1 - (s / history) * (x1 - x0);
      out.push({
        x,
        y,
        y2: y + 5,
        textY: y + 18,
        zero: s === 0,
        anchor: s === 0 ? 'end' : x - x0 < 12 ? 'start' : 'middle',
        label: s === 0 ? 'NOW' : `−${s} s`,
      });
    }
    return out;
  }

  get draw(): SyncDraw {
    const { range } = this.model;
    const { x0, x1 } = this.layout;
    return (svg, f) => {
      const inBand = svg.querySelectorAll('[data-sync-hist-in]');
      const outOfBand = svg.querySelectorAll('[data-sync-hist-out]');
      f.history.forEach((h, k) => {
        const yc = STRIP0 + k * ROW + SH / 2;
        let d = '';
        let prev = 0;
        for (let j = 0; j < h.length; j++) {
          const v = h[j]!;
          const x = x0 + (j / (h.length - 1)) * (x1 - x0);
          const y = yc - (clamp(v, -range, range) / range) * (SH / 2);
          d += `${j === 0 || Math.abs(v - prev) > 180 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
          prev = v;
        }
        inBand[k]?.setAttribute('d', d);
        outOfBand[k]?.setAttribute('d', d);
      });
    };
  }

  <template>
    <svg
      class="eu-sync-svg eu-sync-part eu-sync-strips"
      data-bloom
      viewBox={{this.viewBox}}
      data-state={{this.model.reading.state}}
      data-compact={{if this.compact ""}}
      role="img"
      aria-label={{this.name}}
      {{measure this.setWidth}}
      {{drawSync this.model this.draw}}
      ...attributes
    >
      <defs>
        {{#each this.rows key="id" as |row|}}
          <g>
            <clipPath id={{row.inId}}>
              <rect x={{this.layout.x0}} y={{row.bandTop}} width={{this.layout.width}} height={{row.bandHeight}}></rect>
            </clipPath>
            <clipPath id={{row.outId}}>
              <path d={{row.outPath}}></path>
            </clipPath>
          </g>
        {{/each}}
      </defs>
      {{#if this.caption}}
        <text class="eu-sync-cap" x="0" y="12">{{this.caption}}{{#if this.captionJp}}{{#unless this.compact}} <tspan class="eu-sync-cap-jp">{{this.captionJp}}</tspan>{{/unless}}{{/if}}</text>
      {{/if}}
      {{#if this.unit}}
        <text class="eu-sync-unit" x={{this.layout.x1}} y="12" text-anchor="end">{{this.unit}}</text>
      {{/if}}
      {{#each this.rows key="id" as |row|}}
        <g class="eu-sync-row" data-state={{row.state}}>
          {{#if this.layout.showLabels}}
            <text class="eu-sync-lbl" x="0" y={{row.labelY}}>{{row.label}}</text>
          {{/if}}
          <rect class="eu-sync-strip" x={{this.layout.x0}} y={{row.top}} width={{this.layout.width}} height="36"></rect>
          <rect class="eu-sync-band" x={{this.layout.x0}} y={{row.bandTop}} width={{this.layout.width}} height={{row.bandHeight}}></rect>
          <line class="eu-sync-zero" x1={{this.layout.x0}} x2={{this.layout.x1}} y1={{row.middle}} y2={{row.middle}}></line>
          <line class="eu-sync-edge" x1={{this.layout.x0}} x2={{this.layout.x1}} y1={{row.bandTop}} y2={{row.bandTop}}></line>
          <line class="eu-sync-edge" x1={{this.layout.x0}} x2={{this.layout.x1}} y1={{row.bandBottom}} y2={{row.bandBottom}}></line>
          <path class="eu-sync-hist" data-sync-hist-in clip-path={{row.inUrl}}></path>
          <path class="eu-sync-hist" data-out data-sync-hist-out clip-path={{row.outUrl}}></path>
          <line class="eu-sync-now" x1={{this.layout.x1}} x2={{this.layout.x1}} y1={{row.nowTop}} y2={{row.nowBottom}}></line>
          {{#if this.layout.showValues}}
            <text class="eu-sync-val" x={{this.layout.valX}} y={{row.valueY}} text-anchor="end">{{row.value}}</text>
          {{/if}}
          {{#if this.layout.showTags}}
            <g class="eu-sync-tag" data-bloom-skip>
              <rect x={{this.layout.tagX}} y={{row.tagY}} width={{this.layout.tagWidth}} height="34"></rect>
              <text x={{this.layout.tagTextX}} y={{row.labelY}}>{{row.word}}{{#if row.jp}} <tspan class="eu-sync-tag-jp">{{row.jp}}</tspan>{{/if}}</text>
            </g>
          {{/if}}
        </g>
      {{/each}}
      {{#each this.ticks key="x" as |tick|}}
        <g>
          <line class="eu-sync-tick" x1={{tick.x}} x2={{tick.x}} y1={{tick.y}} y2={{tick.y2}}></line>
          <text class="eu-sync-num" data-zero={{if tick.zero ""}} x={{tick.x}} y={{tick.textY}} text-anchor={{tick.anchor}}>{{tick.label}}</text>
        </g>
      {{/each}}
    </svg>
  </template>
}
