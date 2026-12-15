import Component from '@glimmer/component';
import { cached } from '@glimmer/tracking';
import drawSync, { type SyncDraw } from '../modifiers/draw-sync.ts';
import {
  clamp,
  syncSource,
  tickLabel,
  vnoise,
  type SyncSourceArgs,
} from '../sync-model.ts';

/* geometry, viewBox units */
const SX1 = 480;
const SY0 = 30;
const SY1 = 226;
const N = 240;
const MID = (SY0 + SY1) / 2;
const HALF = ((SY1 - SY0) / 2) * 0.74;
const sx = (j: number) => (j / (N - 1)) * SX1;
const phaseAt = (j: number) => -4 * Math.PI + (j / (N - 1)) * 8 * Math.PI;
const tracePath = (y: (theta: number, j: number) => number) => {
  let d = '';
  for (let j = 0; j < N; j++) {
    d += `${j ? 'L' : 'M'}${sx(j).toFixed(1)} ${(MID - y(phaseAt(j), j) * HALF).toFixed(1)}`;
  }
  return d;
};

/* the reference never moves */
const REF_PATH = tracePath((theta) => Math.sin(theta));
const GRID_X = Array.from({ length: 9 }, (_, i) => ({
  x: (i * SX1) / 8,
  zero: i === 4,
}));
const GRID_Y = Array.from({ length: 5 }, (_, i) => ({
  y: SY0 + (i * (SY1 - SY0)) / 4,
  zero: i === 2,
}));
const SCALE = [0, 2, 4, 6, 8].map((i) => ({
  x: (i * SX1) / 8,
  zero: i === 4,
  anchor: i === 0 ? 'start' : i === 8 ? 'end' : 'middle',
  label: tickLabel((i - 4) * 90),
}));

interface Signature {
  Args: SyncSourceArgs & {
    /** Caption at the top left; null or "" hides it. */
    caption?: string | null;
    captionJp?: string | null;
    unit?: string | null;
    showReference?: boolean;
    showGrid?: boolean;
    showScale?: boolean;
    /** Plate shown while any channel is past the limit; null or "" hides it. */
    alarm?: string | null;
    alarmJp?: string | null;
    ariaLabel?: string;
  };
  Element: SVGSVGElement;
}

const given = <T,>(value: T | undefined, fallback: T) =>
  value === undefined ? fallback : value;

/** A scope triggered on the reference: a channel in phase stands still on it. */
export default class EvaScope extends Component<Signature> {
  #source = syncSource();

  @cached
  get model() {
    return this.#source(this.args);
  }

  get caption() {
    return given(this.args.caption, 'REFERENCE SCOPE');
  }
  get captionJp() {
    return given(this.args.captionJp, '基準波形');
  }
  get unit() {
    return given(this.args.unit, 'REF PHASE °');
  }
  get showReference() {
    return this.args.showReference ?? true;
  }
  get showGrid() {
    return this.args.showGrid ?? true;
  }
  get showScale() {
    return this.args.showScale ?? true;
  }
  get alarm() {
    return given(this.args.alarm, 'OUT OF PHASE');
  }
  get alarmJp() {
    return given(this.args.alarmJp, '位相逸脱');
  }

  get name() {
    return (
      this.args.ariaLabel ??
      `${this.caption || 'Reference scope'}: ${this.model.channels.length} channels against a reference`
    );
  }

  get traces() {
    const { channels, reading } = this.model;
    return channels.map((c, k) => ({
      id: c.id,
      index: k,
      state: reading.states[c.id] ?? 'lock',
    }));
  }

  get draw(): SyncDraw {
    const { channels, frequency } = this.model;
    return (svg, f) => {
      const traces = svg.querySelectorAll('[data-sync-scope]');
      channels.forEach((c, k) => {
        const ratio = c.frequency / frequency;
        const phase = ((f.offsets[k] ?? 0) * Math.PI) / 180;
        const jitter = f.controlled ? 0 : Math.min(0.06, c.noise * 0.01);
        const d = tracePath((theta, j) => {
          let y = c.amplitude * Math.sin(theta * ratio + phase);
          if (f.loss > 0) {
            y +=
              f.loss *
              0.34 *
              Math.sin(3 * theta * ratio + f.t * (1.1 + k * 0.37) + k);
          }
          if (jitter) y += jitter * vnoise(j * 0.9 + f.t * 24, k + 31);
          return clamp(y, -1.25, 1.25);
        });
        traces[k]?.setAttribute('d', d);
      });
    };
  }

  <template>
    <svg
      class="eu-sync-svg eu-sync-part eu-sync-scope"
      data-bloom
      viewBox="0 0 480 266"
      data-state={{this.model.reading.state}}
      role="img"
      aria-label={{this.name}}
      {{drawSync this.model this.draw}}
      ...attributes
    >
      {{#if this.caption}}
        <text class="eu-sync-cap" x="0" y="12">{{this.caption}}{{#if this.captionJp}} <tspan class="eu-sync-cap-jp">{{this.captionJp}}</tspan>{{/if}}</text>
      {{/if}}
      <rect class="eu-sync-scope-bg" x="0" y="30" width="480" height="196"></rect>
      {{#if this.showGrid}}
        {{#each GRID_X key="x" as |grid|}}
          <line class="eu-sync-grid" data-zero={{if grid.zero ""}} x1={{grid.x}} x2={{grid.x}} y1="30" y2="226"></line>
        {{/each}}
        {{#each GRID_Y key="y" as |grid|}}
          <line class="eu-sync-grid" data-zero={{if grid.zero ""}} x1="0" x2="480" y1={{grid.y}} y2={{grid.y}}></line>
        {{/each}}
      {{/if}}
      {{#if this.showReference}}
        <path class="eu-sync-ref" d={{REF_PATH}}></path>
      {{/if}}
      {{#each this.traces key="id" as |trace|}}
        <path class="eu-sync-trace" data-sync-scope data-ch={{trace.index}} data-state={{trace.state}}></path>
      {{/each}}
      <rect class="eu-sync-scope-frame" x="0" y="30" width="480" height="196"></rect>
      {{#if this.showScale}}
        {{#each SCALE key="x" as |mark|}}
          <text class="eu-sync-num" data-zero={{if mark.zero ""}} x={{mark.x}} y="248" text-anchor={{mark.anchor}}>{{mark.label}}</text>
        {{/each}}
      {{/if}}
      {{#if this.unit}}
        <text class="eu-sync-unit" x="480" y="12" text-anchor="end">{{this.unit}}</text>
      {{/if}}
      {{#if this.alarm}}
        <g class="eu-sync-alarm" transform="translate(12 42)">
          <rect width="182" height="50"></rect>
          <text x="10" y="22">{{this.alarm}}</text>
          {{#if this.alarmJp}}
            <text class="eu-sync-alarm-jp" x="10" y="42">{{this.alarmJp}}</text>
          {{/if}}
        </g>
      {{/if}}
    </svg>
  </template>
}
