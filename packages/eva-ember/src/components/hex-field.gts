import Component from '@glimmer/component';
import { registerDestructor } from '@ember/destroyable';
import type Owner from '@ember/owner';
import Modifier, { type ArgsFor } from 'ember-modifier';
import { hexFieldEngine, type HexFieldSettings } from '../hex-field-engine.ts';

/** What the field shows. */
export type HexFieldMode = 'operation' | 'breach' | 'spread';
/** How the spread front advances over time; a function maps 0..1 time to 0..1 reach. */
export type HexFieldCurve =
  | 'linear'
  | 'exponential'
  | 'logistic'
  | 'ease-out'
  | ((t: number) => number);
/** A callout tag drawn at the top left of the field. */
export interface HexFieldTag {
  /** Short code; tags are keyed by it. */
  code: string;
  /** What the code names. */
  label: string;
}

interface LatticeSignature {
  Element: HTMLDivElement;
  Args: { Positional: [HexFieldSettings] };
}

class LatticeModifier extends Modifier<LatticeSignature> {
  engine?: ReturnType<typeof hexFieldEngine>;

  constructor(owner: Owner, args: ArgsFor<LatticeSignature>) {
    super(owner, args);
    registerDestructor(this, () => this.engine?.destroy());
  }

  modify(stage: HTMLDivElement, [settings]: [HexFieldSettings]) {
    this.engine ??= hexFieldEngine(stage, stage.querySelector('canvas')!);
    this.engine.update(settings);
  }
}

interface Signature {
  Args: {
    /**
     * A centred ember cluster, a red breach, or a front spreading over the field.
     * @default 'operation'
     */
    mode?: HexFieldMode;
    /**
     * 0 to 100: how strong the field reads.
     * @default 74
     */
    intensity?: number;
    /**
     * false removes the plate, tags and alarm.
     * @default true
     */
    label?: boolean;
    /** Small line at the top of the plate. */
    eyebrow?: string;
    /**
     * The plate's main line; null drops it.
     * @default 'FIELD ACTIVE'
     */
    title?: string | null;
    /** Line under the title. */
    subtitle?: string;
    /** Text in the plate on the top band; omit for a plain band. */
    nameplate?: string;
    /**
     * Caution bands above and below the field.
     * @default true
     */
    bands?: boolean | 'top' | 'bottom';
    /**
     * Draw the outer frame.
     * @default true
     */
    frame?: boolean;
    /**
     * Pointer glow and click ripples.
     * @default true
     */
    interactive?: boolean;
    /** Callouts at the top left of the field. */
    tags?: HexFieldTag[];
    /** A large warning at the bottom of the field: an optional small line and the word. */
    alarm?: { line?: string; word: string } | null;
    /**
     * Spread mode: seconds for the front to cover the field.
     * @default 8
     */
    spreadDuration?: number;
    /**
     * Spread mode: how the front advances over time.
     * @default 'linear'
     */
    spreadCurve?: HexFieldCurve;
    /**
     * When covered, hold and start again.
     * @default false
     */
    spreadLoop?: boolean;
    /** Spread mode: drive the front yourself, 0 to 1. */
    spreadProgress?: number;
    /**
     * Accessible name of the drawing.
     * @default "Hex field, <mode>, <intensity>%"
     */
    ariaLabel?: string;
  };
  /** The root around the bands and the canvas. */
  Element: HTMLDivElement;
}

/**
 * A live hexagonal lattice on a canvas (Eva's A.T. field), with an optional
 * label plate, callouts and caution bands.
 */
export default class EvaHexField extends Component<Signature> {
  get mode() {
    return this.args.mode ?? 'operation';
  }

  get intensity() {
    return this.args.intensity ?? 74;
  }

  get title() {
    return this.args.title === undefined ? 'FIELD ACTIVE' : this.args.title;
  }

  get showTop() {
    const bands = this.args.bands ?? true;
    return bands === true || bands === 'top';
  }

  get showBottom() {
    const bands = this.args.bands ?? true;
    return bands === true || bands === 'bottom';
  }

  /** undefined when both bands show, as the reference's data-bands. */
  get bands() {
    if (this.showTop) return this.showBottom ? undefined : 'top';
    return this.showBottom ? 'bottom' : 'none';
  }

  get frame() {
    return this.args.frame === false ? 'none' : undefined;
  }

  get labelled() {
    return this.args.label ?? true;
  }

  get callouts() {
    return this.labelled && Boolean(this.args.tags?.length || this.args.alarm);
  }

  get plate() {
    const { eyebrow, subtitle } = this.args;
    return this.labelled && Boolean(eyebrow || this.title || subtitle);
  }

  get name() {
    return (
      this.args.ariaLabel ??
      `Hex field, ${this.mode}, ${Math.round(this.intensity)}%`
    );
  }

  get settings(): HexFieldSettings {
    return {
      mode: this.mode,
      intensity: this.intensity,
      interactive: this.args.interactive ?? true,
      spreadDuration: this.args.spreadDuration ?? 8,
      spreadCurve: this.args.spreadCurve ?? 'linear',
      spreadLoop: this.args.spreadLoop ?? false,
      spreadProgress: this.args.spreadProgress,
    };
  }

  <template>
    <div
      class="eu-atf"
      data-mode={{this.mode}}
      data-frame={{this.frame}}
      data-bands={{this.bands}}
      ...attributes
    >
      {{#if this.showTop}}
        <div
          class="eu-atf-band eu-atf-band-top"
          aria-hidden={{unless @nameplate "true"}}
        >{{#if @nameplate}}<div class="eu-atf-nameplate"><span
              >{{@nameplate}}</span></div>{{/if}}</div>
      {{/if}}

      <div class="eu-atf-stage" {{LatticeModifier this.settings}}>
        <canvas class="eu-atf-canvas" data-bloom role="img" aria-label={{this.name}}></canvas>

        {{#if this.callouts}}
          <div class="eu-atf-spread" aria-hidden="true">
            {{#if @tags.length}}
              <div class="eu-atf-tags">
                {{#each @tags key="code" as |tag|}}
                  <div class="eu-atf-tag">
                    <span class="eu-atf-tag-code">{{tag.code}}</span>
                    <span class="eu-atf-tag-label">{{tag.label}}</span>
                  </div>
                {{/each}}
              </div>
            {{/if}}
            {{#if @alarm}}
              <div class="eu-atf-alarm">
                {{#if @alarm.line}}
                  <span class="eu-atf-alarm-line">{{@alarm.line}}</span>
                {{/if}}
                <span class="eu-atf-alarm-word">{{@alarm.word}}</span>
              </div>
            {{/if}}
          </div>
        {{/if}}

        {{#if this.plate}}
          <div class="eu-atf-plate-outer" aria-live="polite">
            <div class="eu-atf-plate-inner">
              {{#if @eyebrow}}<div class="eu-atf-unit">{{@eyebrow}}</div>{{/if}}
              {{#if this.title}}
                <div class="eu-atf-headline">{{this.title}}</div>
                {{#if @subtitle}}
                  <div class="eu-atf-rule" aria-hidden="true"></div>
                {{/if}}
              {{/if}}
              {{#if @subtitle}}
                <div class="eu-atf-subline">{{@subtitle}}</div>
              {{/if}}
            </div>
          </div>
        {{/if}}
      </div>

      {{#if this.showBottom}}
        <div class="eu-atf-band eu-atf-band-bot" aria-hidden="true"></div>
      {{/if}}
    </div>
  </template>
}
