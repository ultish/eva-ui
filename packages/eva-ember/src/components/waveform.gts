import Component from '@glimmer/component';
import { registerDestructor } from '@ember/destroyable';
import type Owner from '@ember/owner';
import { htmlSafe } from '@ember/template';
import Modifier, { type ArgsFor } from 'ember-modifier';
import { styleVars, type StyleVar } from '../style-vars.ts';
import { waveformEngine, type WaveformSettings } from '../waveform-engine.ts';

/** Colour overrides; each also reads from a --wf-* property on the root. */
export interface WaveformColors {
  background?: string;
  grid?: string;
  carrier?: string;
  signal?: string | [string, string, string];
  offset?: string | [string, string];
  reference?: string | [string, string];
  rail?: string;
  scale?: string;
}
export type WaveformTone = 'signal' | 'offset' | 'carrier' | 'reference';
export interface WaveformLegendItem {
  label: string;
  /** Which tube the swatch borrows its colour from; default "signal". */
  tone?: WaveformTone;
  color?: string;
}
export interface WaveformTicks {
  min?: number;
  max?: number;
  step?: number;
  format?: (n: number) => string;
}
export interface WaveformReadout {
  label?: string;
  /** Defaults to the signed phase. */
  value?: string | number;
  unit?: string;
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const repeat = (v: string | string[] | undefined, n: number) =>
  v === undefined ? [] : typeof v === 'string' ? Array<string>(n).fill(v) : v;

/** The colour args as CSS variables for the root, so they win over a stylesheet's. */
function colorVars(c: WaveformColors | undefined): StyleVar[] {
  if (!c) return [];
  const [m1, m2, m3] = repeat(c.signal, 3);
  const [o1, o2] = repeat(c.offset, 2);
  const [r1, r2] = repeat(c.reference, 2);
  const vars = {
    bg: c.background,
    grid: c.grid,
    back: c.carrier,
    rail: c.rail,
    scale: c.scale,
    'main-1': m1,
    'main-2': m2,
    'main-3': m3,
    offset: o1,
    'offset-alert': o2,
    'ref-1': r1,
    'ref-2': r2,
  };
  return Object.entries(vars).flatMap(([name, value]) =>
    value ? [[`--wf-${name}`, value]] : [],
  );
}

interface WaveSignature {
  Element: HTMLDivElement;
  Args: { Positional: [WaveformSettings, WaveformColors | undefined] };
}

class WaveModifier extends Modifier<WaveSignature> {
  engine?: ReturnType<typeof waveformEngine>;
  vars?: ReturnType<typeof styleVars>;

  constructor(owner: Owner, args: ArgsFor<WaveSignature>) {
    super(owner, args);
    registerDestructor(this, () => {
      this.engine?.destroy();
      this.vars?.destroy();
    });
  }

  modify(
    box: HTMLDivElement,
    [settings, colors]: [WaveformSettings, WaveformColors | undefined],
  ) {
    // on the root, and before the engine reads them to paint
    this.vars ??= styleVars(box.parentElement!);
    this.vars.set(colorVars(colors));
    this.engine ??= waveformEngine(
      box.parentElement!,
      box,
      box.querySelector('canvas')!,
    );
    this.engine.update(settings);
  }
}

interface Signature {
  Args: {
    /** Separation of the offset tube from the signal, -50 to +50. */
    phase?: number;
    /** |phase| above this paints the offset tube in its alert colour. */
    tolerance?: number;
    /** One steady reference tube instead of signal and offset. */
    reference?: boolean;
    amplitude?: number;
    speed?: number;
    cycles?: number;
    paused?: boolean;
    axis?: boolean;
    ticks?: WaveformTicks;
    grid?: boolean;
    rails?: boolean;
    title?: string;
    subtitle?: string;
    /** A value box in the header; true shows the signed phase. */
    readout?: boolean | WaveformReadout;
    /** Items under the plot; true lists the visible tubes. */
    legend?: boolean | WaveformLegendItem[];
    header?: boolean;
    colors?: WaveformColors;
    /** Plot height in px (or any CSS length). */
    height?: number | string;
    ariaLabel?: string;
  };
  Element: HTMLDivElement;
}

/**
 * Live dual-phase waveform ribbon on a canvas. With no text args it is the bare
 * plot and fills its parent; title, readout and legend each add chrome.
 */
export default class EvaWaveform extends Component<Signature> {
  get phase() {
    return this.args.phase ?? 12;
  }

  get alert() {
    return (
      !this.args.reference &&
      Math.abs(this.phase) > (this.args.tolerance ?? 22)
    );
  }

  get readout() {
    const { readout } = this.args;
    if (!readout) return undefined;
    if (readout === true) return { label: 'PHASE', value: signed(this.phase) };
    return { ...readout, value: readout.value ?? signed(this.phase) };
  }

  get showHeader() {
    const { header = true, title, subtitle } = this.args;
    return header && Boolean(title || subtitle || this.readout);
  }

  get legend() {
    const { legend, reference } = this.args;
    const items: WaveformLegendItem[] =
      legend === true
        ? reference
          ? [
              { label: 'REFERENCE', tone: 'reference' },
              { label: 'CARRIER', tone: 'carrier' },
            ]
          : [
              { label: 'SIGNAL', tone: 'signal' },
              { label: 'OFFSET', tone: 'offset' },
              { label: 'CARRIER', tone: 'carrier' },
            ]
        : legend || [];
    const vars: Record<WaveformTone, string> = {
      signal: 'main-2',
      offset: this.alert ? 'offset-alert' : 'offset',
      carrier: 'back',
      reference: 'ref-1',
    };
    return items.map((item) => {
      const name = vars[item.tone ?? 'signal'];
      const color = item.color ?? `var(--wf-${name}, var(--wf-skin-${name}))`;
      return { label: item.label, style: htmlSafe(`background: ${color}`) };
    });
  }

  get chrome() {
    return this.showHeader || this.legend.length > 0 ? 'true' : undefined;
  }

  get plotStyle() {
    const { height } = this.args;
    if (height === undefined) return undefined;
    const length = typeof height === 'number' ? `${height}px` : height;
    return htmlSafe(`height: ${length}; flex: none`);
  }

  get name() {
    const { ariaLabel, title } = this.args;
    return (
      ariaLabel ??
      (title ? `${title}: live waveform` : 'Live dual-phase waveform')
    );
  }

  get settings(): WaveformSettings {
    const a = this.args;
    return {
      phase: this.phase,
      tolerance: a.tolerance ?? 22,
      reference: a.reference ?? false,
      amplitude: a.amplitude ?? 0.36,
      speed: a.speed ?? 1,
      cycles: a.cycles ?? 1.25,
      paused: a.paused ?? false,
      axis: a.axis ?? true,
      grid: a.grid ?? true,
      rails: a.rails ?? true,
      tickMin: a.ticks?.min ?? -5,
      tickMax: a.ticks?.max ?? 5,
      tickStep: a.ticks?.step ?? 1,
      tickFormat: a.ticks?.format ?? signed,
    };
  }

  <template>
    <div
      class="eu-wf"
      data-chrome={{this.chrome}}
      data-alert={{if this.alert "true"}}
      ...attributes
    >
      {{#if this.showHeader}}
        <div class="eu-wf-head">
          {{#if (either @title @subtitle)}}
            <div class="eu-wf-titles">
              {{#if @title}}<div class="eu-wf-title">{{@title}}</div>{{/if}}
              {{#if @subtitle}}<div class="eu-wf-sub">{{@subtitle}}</div>{{/if}}
            </div>
          {{/if}}
          {{#if this.readout}}
            <div class="eu-wf-readout" aria-live="polite">
              {{#if this.readout.label}}
                <span class="eu-wf-readout-lbl">{{this.readout.label}}</span>
              {{/if}}
              <span class="eu-wf-readout-val">{{this.readout.value}}{{#if
                  this.readout.unit
                }}<small>{{this.readout.unit}}</small>{{/if}}</span>
            </div>
          {{/if}}
        </div>
      {{/if}}
      <div
        class="eu-wf-plot"
        style={{this.plotStyle}}
        {{WaveModifier this.settings @colors}}
      >
        <canvas class="eu-wf-canvas" data-bloom role="img" aria-label={{this.name}}></canvas>
      </div>
      {{#if this.legend.length}}
        <div class="eu-wf-legend">
          {{#each this.legend key="@index" as |item|}}
            <span><i style={{item.style}} aria-hidden="true"></i>{{item.label}}</span>
          {{/each}}
        </div>
      {{/if}}
    </div>
  </template>
}

const either = (a: unknown, b: unknown) => Boolean(a) || Boolean(b);
