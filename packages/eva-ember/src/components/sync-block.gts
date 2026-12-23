import Component from '@glimmer/component';
import { cached } from '@glimmer/tracking';
import drawSync from '../modifiers/draw-sync.ts';
import {
  signed,
  syncSource,
  type SyncSourceArgs,
  type SyncState,
} from '../sync-model.ts';
import EvaOffsetStrips from './offset-strips.gts';
import EvaPhasePlot from './phase-plot.gts';
import EvaScope from './scope.gts';
import EvaStatTile, { type StatTone } from './stat-tile.gts';
import EvaStatusPlate, { type StatusTone } from './status-plate.gts';

const PLATE: Record<
  SyncState,
  { tone: StatusTone; label: string; jp: string }
> = {
  lock: { tone: 'ok', label: 'IN PHASE', jp: '同期' },
  drift: { tone: 'warn', label: 'PHASE DRIFT', jp: '位相偏差' },
  out: { tone: 'alert', label: 'OUT OF PHASE', jp: '位相逸脱' },
};

interface Signature {
  Args: SyncSourceArgs & {
    /**
     * Title plate; null hides it.
     * @default 'SYNCHRONIZATION'
     */
    title?: string | null;
    /**
     * Second title; null hides it.
     * @default '同期'
     */
    titleJp?: string | null;
    /**
     * Shown beside the title; null hides it.
     * @default 'KESTREL-04 · PHASE MONITOR'
     */
    source?: string | null;
    /** Line under the source; defaults to channels, reference and limit; null hides it. */
    meta?: string | null;
    /**
     * Show the title row.
     * @default true
     */
    showHeader?: boolean;
    /**
     * Show the state plate in the header.
     * @default true
     */
    showStatus?: boolean;
    /**
     * The scope's alarm plate; null hides it.
     * @default 'OUT OF PHASE'
     */
    scopeAlarm?: string | null;
    /**
     * Second line of the scope alarm plate; null hides it.
     * @default '位相逸脱'
     */
    scopeAlarmJp?: string | null;
    /**
     * Show the four readout tiles.
     * @default true
     */
    showReadouts?: boolean;
    /**
     * Show the phase plot.
     * @default true
     */
    showPlot?: boolean;
    /**
     * Show the reference scope.
     * @default true
     */
    showScope?: boolean;
    /**
     * Show the offset history.
     * @default true
     */
    showStrips?: boolean;
  };
  /** The dashboard root. */
  Element: HTMLDivElement;
}

const given = <T,>(value: T | undefined, fallback: T) =>
  value === undefined ? fallback : value;

/** A synchronization dashboard: every sync part on one clock. */
export default class EvaSyncBlock extends Component<Signature> {
  #source = syncSource();

  @cached
  get model() {
    return this.#source(this.args);
  }

  get title() {
    return given(this.args.title, 'SYNCHRONIZATION');
  }
  get titleJp() {
    return given(this.args.titleJp, '同期');
  }
  get source() {
    return given(this.args.source, 'KESTREL-04 · PHASE MONITOR');
  }
  get meta() {
    const { channels, frequency, threshold } = this.model;
    return given(
      this.args.meta,
      `${channels.length} CH · REF ${frequency.toFixed(2)} Hz · LIMIT ±${threshold}°`,
    );
  }
  get scopeAlarm() {
    return given(this.args.scopeAlarm, 'OUT OF PHASE');
  }
  get scopeAlarmJp() {
    return given(this.args.scopeAlarmJp, '位相逸脱');
  }
  get showHeader() {
    return this.args.showHeader ?? true;
  }
  get showStatus() {
    return this.args.showStatus ?? true;
  }
  get showReadouts() {
    return this.args.showReadouts ?? true;
  }
  get showPlot() {
    return this.args.showPlot ?? true;
  }
  get showScope() {
    return this.args.showScope ?? true;
  }
  get showStrips() {
    return this.args.showStrips ?? true;
  }
  get plots() {
    return this.showPlot || this.showScope || this.showStrips;
  }

  get scenario() {
    return this.args.offsets ? 'controlled' : (this.args.scenario ?? 'locked');
  }

  get plate() {
    return PLATE[this.model.reading.state];
  }

  get readouts() {
    const { reading: r, channels, threshold } = this.model;
    const tone: StatTone =
      r.state === 'out' ? 'alert' : r.state === 'drift' ? 'warn' : 'default';
    return {
      ratio: r.ratio.toFixed(1),
      worst: signed(r.worst.offset),
      worstCaption: r.worst.label
        ? `${signed(r.worst.ms)} ms · ${r.worst.label}`
        : '',
      worstTone: tone,
      drift: signed(r.drift),
      fastest: r.fastest.label,
      out: `${r.out.length}/${channels.length}`,
      limit: `LIMIT ±${threshold}°`,
      outTone: (r.state === 'out' ? 'alert' : 'default') as StatTone,
    };
  }

  <template>
    <div
      class="eu-sync"
      data-state={{this.model.reading.state}}
      data-scenario={{this.scenario}}
      {{drawSync this.model}}
      ...attributes
    >
      {{#if this.showHeader}}
        <div class="eu-sync-head">
          {{#if (either this.title this.titleJp)}}
            <div class="eu-sync-title">
              {{#if this.title}}<span class="eu-sync-title-en">{{this.title}}</span>{{/if}}
              {{#if this.titleJp}}<span class="eu-sync-title-jp">{{this.titleJp}}</span>{{/if}}
            </div>
          {{/if}}
          {{#if (either this.source this.meta)}}
            <div class="eu-sync-source">
              {{#if this.source}}<span>{{this.source}}</span>{{/if}}
              {{#if this.meta}}<span class="eu-sync-meta">{{this.meta}}</span>{{/if}}
            </div>
          {{/if}}
          {{#if this.showStatus}}
            <EvaStatusPlate @tone={{this.plate.tone}} @label={{this.plate.label}} @labelJp={{this.plate.jp}} />
          {{/if}}
        </div>
      {{/if}}

      {{#if this.showReadouts}}
        <div class="eu-sync-readouts">
          <EvaStatTile @label="SYNC RATIO" @labelJp="同期率" @value={{this.readouts.ratio}} @unit="%" @caption="MEAN COS Δφ" />
          <EvaStatTile @label="WORST OFFSET" @labelJp="最大偏差" @value={{this.readouts.worst}} @unit="°" @caption={{this.readouts.worstCaption}} @tone={{this.readouts.worstTone}} />
          <EvaStatTile @label="DRIFT RATE" @labelJp="偏差速度" @value={{this.readouts.drift}} @unit="°/s" @caption={{this.readouts.fastest}} />
          <EvaStatTile @label="OUT OF PHASE" @labelJp="逸脱" @value={{this.readouts.out}} @caption={{this.readouts.limit}} @tone={{this.readouts.outTone}} />
        </div>
      {{/if}}

      {{#if this.plots}}
        <div class="eu-sync-scroll">
          <div class="eu-sync-plots" data-plot={{if this.showPlot ""}} data-scope={{if this.showScope ""}}>
            {{#if this.showPlot}}<EvaPhasePlot @model={{this.model}} />{{/if}}
            {{#if this.showScope}}<EvaScope @model={{this.model}} @alarm={{this.scopeAlarm}} @alarmJp={{this.scopeAlarmJp}} />{{/if}}
            {{#if this.showStrips}}<EvaOffsetStrips @model={{this.model}} class="eu-sync-plots-wide" />{{/if}}
          </div>
        </div>
      {{/if}}
    </div>
  </template>
}

const either = (a: unknown, b: unknown) => Boolean(a) || Boolean(b);
