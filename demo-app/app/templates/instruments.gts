import { associateDestroyableChild } from '@ember/destroyable';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { fn, hash } from '@ember/helper';
import { on } from '@ember/modifier';
import { pageTitle } from 'ember-page-title';
import {
  ConnectorsAutoplay,
  EvaAlertFlash,
  EvaConnectors,
  EvaCountdown,
  EvaCountdownDigits,
  EvaEmergency,
  EvaEmergencyHex,
  EvaEmergencyTrigger,
  EvaHexField,
  EvaLevelBars,
  EvaMeter,
  EvaStatTile,
  EvaStatusPlate,
  EvaWaveform,
  EvaSegmented,
  connectorsPreset,
  rangeFill,
  type ConnectorsLevel,
  type HexFieldMode,
  type AlertFlashVariant,
  type EmergencyOptions,
  type StatusTone,
} from 'eva-ember';
import {
  AreaChartDemo,
  BarChartDemo,
  LineChartDemo,
} from '../components/chart-demos.gts';
import {
  EVA_FLOW_SAMPLE,
  EVA_FLOW_SAMPLE_FIT,
  EvaFlow,
  EvaFlowIntrusion,
  type EvaFlowGraph,
  type EvaFlowInstance,
} from 'eva-ember-flow';
import Specimen from '../components/specimen.gts';
import SyncDemos from '../components/sync-demos.gts';
import SystemMapDemo from '../components/system-map-demo.gts';
import TopoMapDemo from '../components/topo-map-demo.gts';

const VARIANTS = ['emergency', 'danger', 'alert'] as const;
const ALIGNS = ['center', 'marquee'] as const;

const same = (a: string, b: string) => (a === b ? 'true' : 'false');

class AlertFlashDemo extends Component {
  @tracked variant: AlertFlashVariant = 'emergency';
  @tracked align: (typeof ALIGNS)[number] = 'center';
  @tracked firing = false;

  setVariant = (variant: AlertFlashVariant) => (this.variant = variant);
  setAlign = (align: (typeof ALIGNS)[number]) => (this.align = align);
  fire = () => (this.firing = true);
  done = () => (this.firing = false);

  <template>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="join">
        {{#each VARIANTS as |variant|}}
          <button
            type="button"
            class="btn btn-sm join-item"
            aria-pressed={{same variant this.variant}}
            {{on "click" (fn this.setVariant variant)}}
          >{{variant}}</button>
        {{/each}}
      </div>
      <div class="join">
        {{#each ALIGNS as |align|}}
          <button
            type="button"
            class="btn btn-sm join-item"
            aria-pressed={{same align this.align}}
            {{on "click" (fn this.setAlign align)}}
          >{{align}}</button>
        {{/each}}
      </div>
      <button
        type="button"
        class="btn btn-sm btn-error"
        {{on "click" this.fire}}
      >
        Fire full screen · 3 s
      </button>
    </div>
    <div class="relative aspect-video">
      <EvaAlertFlash
        @contained={{true}}
        @variant={{this.variant}}
        @align={{this.align}}
      />
    </div>
    <EvaAlertFlash
      @open={{this.firing}}
      @variant={{this.variant}}
      @align={{this.align}}
      @duration={{3000}}
      @onDone={{this.done}}
    />
  </template>
}

const WITH_MESSAGE: EmergencyOptions = {
  code: 'K4-ALM-0712 · SECTOR 9',
  message:
    'Containment pressure lost in the lower cage. KESTREL-04 restraint bolts are holding on reserve power.',
};
const EVACUATION: EmergencyOptions = {
  label: 'EVACUATE',
  code: 'K4-EVC-0031',
  message: 'Lower cage venting. Clear decks 7 through 9.',
  from: 'left',
  pulse: 'blink',
};

class EmergencyDemo extends Component {
  @tracked open = false;
  @tracked options: EmergencyOptions = {};

  raise = (options: EmergencyOptions) => {
    this.options = options;
    this.open = true;
  };
  change = (open: boolean) => (this.open = open);

  <template>
    <p class="text-center">
      ALARM STATE:
      <strong class={{if this.open "text-error" "text-success"}}>
        {{if this.open "RAISED" "CLEAR"}}
      </strong>
    </p>
    <div class="flex flex-wrap items-center justify-center gap-3">
      <button
        type="button"
        class="btn btn-emergency"
        data-raise="default"
        {{on "click" (fn this.raise (hash))}}
      >RAISE EMERGENCY</button>
      <button
        type="button"
        class="btn"
        {{on "click" (fn this.raise WITH_MESSAGE)}}
      >RAISE WITH MESSAGE</button>
      <EvaEmergency
        @open={{this.open}}
        @onOpenChange={{this.change}}
        @label={{this.options.label}}
        @message={{this.options.message}}
        @code={{this.options.code}}
      />
    </div>
    <div class="flex flex-wrap items-center justify-center gap-3">
      <EvaEmergencyTrigger class="btn btn-emergency" />
      <EvaEmergencyTrigger class="btn" @emergency={{EVACUATION}}>
        RAISE EVACUATION
      </EvaEmergencyTrigger>
    </div>
  </template>
}

const LEVELS = ['standby', 'contact', 'critical', 'berserk'] as const;

class ConnectorsDemo extends Component {
  @tracked seated: string[] = connectorsPreset('critical');
  @tracked level: ConnectorsLevel | '' = 'critical';
  @tracked sweep = 0;
  autoplay = new ConnectorsAutoplay(this, connectorsPreset('contact'));

  setLevel = (level: ConnectorsLevel) => {
    this.level = level;
    this.seated = connectorsPreset(level);
  };
  change = (ids: string[]) => {
    this.level = '';
    this.seated = ids;
  };
  replay = () => (this.sweep += 1);
  toggleAutoplay = () => (this.autoplay.running = !this.autoplay.running);

  <template>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap gap-2">
        {{#each LEVELS as |level|}}
          <button
            type="button"
            class="btn btn-sm"
            data-level={{level}}
            aria-pressed={{same level this.level}}
            {{on "click" (fn this.setLevel level)}}
          >{{level}}</button>
        {{/each}}
      </div>
      <button type="button" class="btn btn-sm" {{on "click" this.replay}}>
        REPLAY SWEEP
      </button>
    </div>
    <EvaConnectors
      @value={{this.seated}}
      @onValueChange={{this.change}}
      @sweepKey={{this.sweep}}
      @sweepOnMount={{true}}
    />
    <div class="flex items-center justify-between gap-3">
      <span class="text-xs">COUPLING · AUTOPLAY</span>
      <button
        type="button"
        class="btn btn-sm"
        aria-pressed={{if this.autoplay.running "true" "false"}}
        {{on "click" this.toggleAutoplay}}
      >AUTOPLAY</button>
    </div>
    <EvaConnectors
      @variant="coupling"
      @value={{this.autoplay.seated}}
      @interactive={{false}}
      @labels="codes"
    />
  </template>
}

const TWO_STACKS: EvaFlowGraph = {
  nodes: [
    {
      id: 'a',
      type: 'stack',
      position: { x: 0, y: 0 },
      name: 'IOQsys',
      tags: [
        { at: 0, label: 'A-1' },
        { at: 6, label: 'B-1' },
      ],
      cells: [
        'ldwrd',
        '',
        'rdblk',
        'close',
        '',
        '',
        'stbyte',
        'header',
        '',
        'xchg',
      ].map((label, i) => ({ id: `a${i}`, label: label || undefined })),
    },
    {
      id: 'b',
      type: 'stack',
      position: { x: 250, y: 30 },
      name: 'RXsys',
      tags: [{ at: 0, label: 'A-2' }],
      cells: ['popq', 'popl', '', 'flags', 'rts', '', 'close'].map(
        (label, i) => ({
          id: `b${i}`,
          label: label || undefined,
        }),
      ),
    },
  ],
  links: [
    { id: 'a-b', from: 'a.a3', to: 'b.b0', weight: 2 },
    { id: 'a-b2', from: 'a.a7', to: 'b.b4', double: true },
  ],
};
const TWO_STACKS_BREACHED = ['a3', 'b0', 'b1'];

class FlowDemo extends Component {
  run = associateDestroyableChild(
    this,
    new EvaFlowIntrusion(EVA_FLOW_SAMPLE, { protect: ['main'], origin: 'kr' }),
  );
  @tracked overrides = new Map<string, boolean>();
  flow?: EvaFlowInstance;

  get breached() {
    const breached = new Set(this.run.breached);
    for (const [id, state] of this.overrides) {
      if (state) breached.add(id);
      else breached.delete(id);
    }
    return [...breached];
  }
  change = (next: string[]) => {
    const current = new Set(this.breached);
    const changed = new Set(next);
    const overrides = new Map(this.overrides);
    for (const id of current) if (!changed.has(id)) overrides.set(id, false);
    for (const id of changed) if (!current.has(id)) overrides.set(id, true);
    this.overrides = overrides;
  };
  start = () => {
    this.overrides = new Map();
    this.run.start();
  };
  purge = () => {
    this.overrides = new Map();
    this.run.purge();
  };
  ready = (flow: EvaFlowInstance) => (this.flow = flow);
  fit = () => this.flow?.fitView();

  <template>
    <div class="eu-flow-demo">
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="btn btn-sm btn-emergency"
          data-flow="intrusion"
          {{on "click" this.start}}
        >
          INTRUDE
        </button>
        <button
          type="button"
          class="btn btn-sm btn-nominal"
          data-flow="purge"
          disabled={{if this.breached.length false true}}
          {{on "click" this.purge}}
        >
          PURGE
        </button>
        <button
          type="button"
          class="btn btn-sm btn-secondary"
          data-flow="fit"
          {{on "click" this.fit}}
        >
          FIT
        </button>
        <span
          class="eu-flow-demo-meta"
          role="status"
          data-flow="meta"
          data-hot={{if this.breached.length ""}}
        >
          {{if this.breached.length "INTRUSION " "LOGIC NOMINAL"}}{{if
            this.breached.length
            this.breached.length
          }}{{if this.breached.length " CELLS"}}
        </span>
      </div>
      <EvaFlow
        @graph={{EVA_FLOW_SAMPLE}}
        @fitViewOptions={{EVA_FLOW_SAMPLE_FIT}}
        @breached={{this.breached}}
        @onBreachedChange={{this.change}}
        @onInit={{this.ready}}
        @height={{600}}
      />
    </div>
  </template>
}

const DISKS = [86, 34, 44, 72, 92].map((value, i) => ({
  key: `d${i + 1}`,
  label: `DISK ${i + 1}`,
  value,
}));
const TONES = ['neutral', 'ok', 'warn', 'alert'] as const;
const hot = (value: number) => `${value} °C`;

class StatusPlateDemo extends Component {
  @tracked tone: StatusTone = 'ok';

  setTone = (tone: StatusTone) => (this.tone = tone);

  <template>
    <div class="flex flex-wrap items-center justify-center gap-3">
      <div class="join">
        {{#each TONES as |tone|}}
          <button
            type="button"
            class="btn btn-sm join-item"
            aria-pressed={{same tone this.tone}}
            {{on "click" (fn this.setTone tone)}}
          >{{tone}}</button>
        {{/each}}
      </div>
      <EvaStatusPlate @tone={{this.tone}} @label="IN STEP" />
    </div>
  </template>
}

const MODES = [
  { value: 'operation', label: 'OPERATION' },
  { value: 'breach', label: 'BREACH' },
  { value: 'spread', label: 'SPREAD' },
];
const TAGS = [{ code: 'ZONE A-17', label: 'EDGE CACHE' }];
const ALARM = { line: 'AFFECTED AREA', word: 'ALERT' };

class HexFieldDemo extends Component {
  @tracked mode: HexFieldMode = 'operation';
  @tracked intensity = 74;
  @tracked labelled = true;
  @tracked bands = true;

  setMode = (mode: string) => (this.mode = mode as HexFieldMode);
  setIntensity = (event: Event) =>
    (this.intensity = Number((event.target as HTMLInputElement).value));
  toggleLabel = () => (this.labelled = !this.labelled);
  toggleBands = () => (this.bands = !this.bands);

  get headline() {
    return this.mode === 'breach' ? 'SHIELD BREACHED' : 'SHIELD HOLDING';
  }

  <template>
    <div class="flex w-full max-w-[448px] flex-col gap-3">
      <EvaHexField
        @mode={{this.mode}}
        @intensity={{this.intensity}}
        @label={{this.labelled}}
        @bands={{this.bands}}
        @eyebrow="KESTREL-04"
        @title={{this.headline}}
        @subtitle="LOAD AT 74% OF LIMIT"
        @nameplate="防壁"
      />
      <EvaSegmented
        @label="Mode"
        @options={{MODES}}
        @value={{this.mode}}
        @onChange={{this.setMode}}
      />
      <div class="flex items-center gap-3">
        <input
          type="range"
          class="range range-primary grow"
          aria-label="Intensity"
          value={{this.intensity}}
          {{rangeFill this.intensity}}
          {{on "input" this.setIntensity}}
        />
        <span class="w-10 text-right text-xs">{{this.intensity}}%</span>
        <button
          type="button"
          class="btn btn-sm"
          aria-pressed={{if this.labelled "true" "false"}}
          {{on "click" this.toggleLabel}}
        >LABEL</button>
        <button
          type="button"
          class="btn btn-sm"
          aria-pressed={{if this.bands "true" "false"}}
          {{on "click" this.toggleBands}}
        >BANDS</button>
      </div>
    </div>
  </template>
}

const percent = (n: number) => `${n}%`;
const PERCENT_TICKS = { min: 0, max: 100, step: 25, format: percent };
const TOKEN_COLORS = {
  carrier: 'var(--eu-border-soft)',
  reference: ['var(--eu-accent)', 'var(--eu-ink)'] as [string, string],
};
const OFFSET = { label: 'OFFSET', unit: '°' };

class WaveformDemo extends Component {
  @tracked phase = 14;
  @tracked reference = false;
  @tracked axis = true;

  setPhase = (event: Event) =>
    (this.phase = Number((event.target as HTMLInputElement).value));
  toggleReference = () => (this.reference = !this.reference);
  toggleAxis = () => (this.axis = !this.axis);

  <template>
    <div class="flex w-full max-w-[620px] flex-col gap-3">
      <div class="eu-harmonics-frame">
        <EvaWaveform
          @phase={{this.phase}}
          @reference={{this.reference}}
          @axis={{this.axis}}
          @ariaLabel="KESTREL-04 phase waveform"
        />
      </div>
      <div class="flex items-center gap-3">
        <input
          type="range"
          class="range range-primary grow"
          aria-label="Phase"
          min="-50"
          max="50"
          value={{this.phase}}
          {{rangeFill this.phase}}
          {{on "input" this.setPhase}}
        />
        <span class="w-10 text-right text-xs">{{this.phase}}</span>
        <button
          type="button"
          class="btn btn-sm"
          aria-pressed={{if this.reference "true" "false"}}
          {{on "click" this.toggleReference}}
        >REFERENCE</button>
        <button
          type="button"
          class="btn btn-sm"
          aria-pressed={{if this.axis "true" "false"}}
          {{on "click" this.toggleAxis}}
        >AXIS</button>
      </div>
    </div>
  </template>
}

<template>
  {{pageTitle "Instruments"}}

  <Specimen @name="alert-flash" @title="Alert Flash">
    <AlertFlashDemo />
    <div class="relative h-56">
      <EvaAlertFlash
        @contained={{true}}
        @variant="danger"
        @word="OVERHEAT"
        @jp="過熱"
        @tag="CORE"
      />
    </div>
    <div class="relative h-56">
      <EvaAlertFlash
        @contained={{true}}
        @variant="alert"
        @word="LOCKDOWN"
        @tag="SECTOR 7"
        @align="center"
        @rate={{1}}
      />
    </div>
    <div class="relative h-56">
      <EvaAlertFlash @contained={{true}} @word="KESTREL-04" @speed={{0.3}} />
    </div>
  </Specimen>

  <Specimen @name="emergency-hex" @title="Emergency Hex">
    <div
      class="relative mx-auto aspect-[420/372] w-full max-w-[420px]"
      role="group"
      aria-label="Three emergency tiles"
    >
      <EvaEmergencyHex
        @decorative={{true}}
        class="absolute top-[25.6%] left-0 h-auto w-[47.6%]"
      />
      <EvaEmergencyHex
        @decorative={{true}}
        class="absolute top-0 left-[38.4%] h-auto w-[47.6%]"
      />
      <EvaEmergencyHex
        @decorative={{true}}
        class="absolute top-[50.4%] left-[38.4%] h-auto w-[47.6%]"
      />
    </div>
    <div class="flex flex-wrap items-center justify-center gap-4">
      <EvaEmergencyHex @size={{96}} />
      <EvaEmergencyHex @size={{96}} @word="EVACUATE" @tone="amber" />
      <EvaEmergencyHex @size={{96}} @word="STANDBY" @tone="grey" />
      <EvaEmergencyHex @size={{96}} @lit={{true}} />
    </div>
    <div class="flex flex-wrap items-center justify-center gap-4">
      <EvaEmergencyHex />
      <EvaEmergencyHex @word="LOCKDOWN" @size={{140}} @tone="amber" />
      <EvaEmergencyHex @word="STANDBY" @size={{140}} @tone="grey" />
      <EvaEmergencyHex
        @word="KESTREL-04"
        @size={{160}}
        @lit={{true}}
        @grain={{false}}
        @ignite={{true}}
      />
    </div>
  </Specimen>

  <Specimen @name="emergency" @title="Emergency">
    <EmergencyDemo />
  </Specimen>

  <Specimen @name="connectors" @title="Connectors">
    <ConnectorsDemo />
  </Specimen>

  <Specimen @name="flow" @title="Logic Flow">
    <FlowDemo />
    <h3 class="text-sm">Two stacks, one line taken</h3>
    <p class="text-sm text-base-content/60">
      Breached cell ids turn the lines that touch them red, and interactive off
      keeps the graph still.
    </p>
    <div class="mx-auto max-w-[560px]" data-flow="still">
      <EvaFlow
        @graph={{TWO_STACKS}}
        @defaultBreached={{TWO_STACKS_BREACHED}}
        @interactive={{false}}
        @height={{300}}
      />
    </div>
  </Specimen>

  <Specimen @name="countdown" @title="Countdown">
    <EvaCountdown class="mx-auto max-w-[680px]" />
    <div
      class="eu-countdown-chassis mx-auto max-w-[420px]"
      data-power="internal"
    >
      <EvaCountdownDigits @mins="4" @secs="54" @centis="08" />
    </div>
    <div
      class="eu-countdown-chassis mx-auto max-w-[420px]"
      data-power="external"
    >
      <EvaCountdownDigits @mins="4" @secs="54" @centis="08" />
    </div>
    <div
      class="eu-countdown-chassis mx-auto max-w-[420px]"
      data-power="internal"
    >
      <EvaCountdownDigits @mins="0" @secs="09" @centis="87" />
    </div>
  </Specimen>

  <Specimen @name="meter" @title="Meter">
    <div class="flex w-full max-w-[480px] flex-col gap-3.5">
      <EvaMeter
        @label="CPU LOAD"
        @value={{64}}
        @low={{60}}
        @high={{85}}
        @optimum={{0}}
        @showValue={{true}}
        @ticks={{true}}
        @box={{true}}
      />
      <EvaMeter
        @label="COOLANT"
        @value={{92}}
        @low={{60}}
        @high={{85}}
        @optimum={{0}}
        @showValue={{true}}
        @formatValue={{hot}}
        @segments={{20}}
      />
      <EvaMeter @value={{40}} @size="sm" @tone="grey" aria-label="Small" />
      <EvaMeter @value={{70}} @size="lg" aria-label="Large" />
    </div>
  </Specimen>

  <Specimen @name="level-bars" @title="Level Bars">
    <div class="w-full max-w-[480px]">
      <EvaLevelBars
        @label="KESTREL-04 // FREE SPACE"
        @columns={{DISKS}}
        @threshold={{55}}
        @thresholdLabel="MIN 55%"
        @box={{true}}
      />
    </div>
  </Specimen>

  <Specimen @name="stat-tile" @title="Stat Tile">
    <div class="flex flex-wrap gap-7">
      <EvaStatTile
        @label="QUEUE DEPTH"
        @labelJp="待機"
        @value="1,284"
        @unit="jobs"
        @caption="KESTREL-04 · INGEST"
      />
      <EvaStatTile
        @label="P99 LATENCY"
        @value="482"
        @unit="ms"
        @caption="BUDGET 400 ms"
        @tone="warn"
      />
      <EvaStatTile
        @label="ERROR RATE"
        @value="2.4"
        @unit="%"
        @caption="LIMIT 1.0 %"
        @tone="alert"
      />
      <EvaStatTile @label="UPTIME" @value="99.98" @unit="%" @tone="ok" />
    </div>
  </Specimen>

  <Specimen @name="status-plate" @title="Status Plate">
    <div class="flex flex-wrap justify-center gap-3">
      <EvaStatusPlate />
      <EvaStatusPlate @tone="ok" />
      <EvaStatusPlate @tone="warn" />
      <EvaStatusPlate @tone="alert" />
    </div>
    <StatusPlateDemo />
  </Specimen>

  <AreaChartDemo />

  <BarChartDemo />

  <LineChartDemo />

  <SyncDemos />

  <SystemMapDemo />

  <TopoMapDemo />

  <Specimen @name="hex-field" @title="Hex Field">
    <HexFieldDemo />
    <div class="w-full max-w-[320px]">
      <EvaHexField
        @label={{false}}
        @bands={{false}}
        @frame={{false}}
        @interactive={{false}}
      />
    </div>
    <div class="w-full max-w-[320px]">
      <EvaHexField @intensity={{58}} @title="QUOTA HOLDING" />
    </div>
    <div class="w-full max-w-[320px]">
      <EvaHexField
        @mode="breach"
        @intensity={{86}}
        @eyebrow="KESTREL-04"
        @title="SHIELD BREACHED"
        @subtitle="ISOLATE THE ZONE"
        @nameplate="防壁"
      />
    </div>
    <div class="w-full max-w-[320px]">
      <EvaHexField
        @mode="spread"
        @spreadCurve="exponential"
        @spreadDuration={{6}}
        @spreadLoop={{true}}
        @title={{null}}
        @bands="bottom"
        @tags={{TAGS}}
        @alarm={{ALARM}}
      />
    </div>
    <div class="w-full max-w-[320px]">
      <EvaHexField
        @mode="spread"
        @spreadProgress={{0.4}}
        @title="40% OF HOSTS"
      />
    </div>
  </Specimen>

  <Specimen @name="waveform" @title="Waveform">
    <WaveformDemo />
    <div class="w-full max-w-[520px]">
      <EvaWaveform @height={{140}} @axis={{false}} @grid={{false}} />
    </div>
    <div class="w-full max-w-[560px]">
      <EvaWaveform
        @phase={{31}}
        @title="KESTREL-04"
        @subtitle="Phase alignment · out of tolerance"
        @readout={{OFFSET}}
        @legend={{true}}
      />
    </div>
    <div class="w-full max-w-[560px]">
      <EvaWaveform
        @reference={{true}}
        @title="Reference carrier"
        @colors={{TOKEN_COLORS}}
        @ticks={{PERCENT_TICKS}}
        @legend={{true}}
      />
    </div>
  </Specimen>
</template>
