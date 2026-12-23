import { LinkTo } from '@ember/routing';
import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import {
  EvaOffsetStrips,
  EvaPhasePlot,
  EvaScope,
  EvaSegmented,
  EvaStatTile,
  EvaStatusPlate,
  EvaSyncBlock,
  SyncModel,
  syncPreset,
  type SyncScenario,
} from 'eva-ember';
import Specimen from './specimen.gts';

const critical = syncPreset('critical');
const SIX = critical.channels;
const THREE = SIX.slice(0, 3);
const REPLICAS = THREE.concat(SIX[3]!).map((c, i) => ({
  ...c,
  label: `REPLICA ${i + 1}`,
}));
const LAG = { l1: 3, l2: -6, l3: 41, l4: 12 };
const TAGS = {
  lock: { label: 'CURRENT' },
  drift: { label: 'CURRENT' },
  out: { label: 'BEHIND' },
};
const SCENARIOS = ['locked', 'drifting', 'lost'].map((value) => ({
  value,
  label: value.toUpperCase(),
}));
const SPREADS = [
  { value: '1', label: 'SPREAD 1×' },
  { value: '2.5', label: '2.5×' },
];
const PLATES = [
  { value: 'on', label: 'PLATES ON' },
  { value: 'off', label: 'OFF' },
];

/** A specimen's own scenario switch. */
class Scenario extends Component<{
  Args: { initial: SyncScenario };
  Blocks: { default: [SyncScenario] };
}> {
  @tracked chosen?: SyncScenario;

  get scenario() {
    return this.chosen ?? this.args.initial;
  }

  set = (value: string) => (this.chosen = value as SyncScenario);

  <template>
    <div class="flex w-full flex-col items-center gap-3">
      <EvaSegmented
        @label="Scenario"
        @options={{SCENARIOS}}
        @value={{this.scenario}}
        @onChange={{this.set}}
      />
      {{yield this.scenario}}
    </div>
  </template>
}

/** One model drives a tile, a plate and a plot. */
class SharedModel extends Component {
  @cached
  get model() {
    return new SyncModel(THREE, { scenario: 'drifting' });
  }

  get worst() {
    const { worst, state } = this.model.reading;
    return {
      value: `${worst.offset > 0 ? '+' : '−'}${Math.abs(worst.offset).toFixed(1)}`,
      label: worst.label,
      tone: state === 'out' ? ('alert' as const) : ('default' as const),
      plate: state === 'out' ? ('alert' as const) : ('ok' as const),
      word: state === 'out' ? 'OUT' : 'IN PHASE',
    };
  }

  <template>
    <div class="flex w-full max-w-[560px] flex-col gap-3">
      <div class="flex items-center justify-between">
        <EvaStatTile
          @label="WORST"
          @value={{this.worst.value}}
          @unit="°"
          @caption={{this.worst.label}}
          @tone={{this.worst.tone}}
        />
        <EvaStatusPlate @tone={{this.worst.plate}} @label={{this.worst.word}} />
      </div>
      <EvaPhasePlot @model={{this.model}} />
      <LinkTo
        @route="docs.component"
        @model="sync-model"
        class="text-xs uppercase tracking-widest underline text-primary touch-manipulation [-webkit-tap-highlight-color:transparent]"
      >How to share a sync model</LinkTo>
    </div>
  </template>
}

class BlockDemo extends Component {
  @tracked spread = '1';
  @tracked plates = 'on';

  setSpread = (value: string) => (this.spread = value);
  setPlates = (value: string) => (this.plates = value);

  get spreadValue() {
    return Number(this.spread);
  }
  get on() {
    return this.plates === 'on';
  }
  get alarm() {
    return this.on ? undefined : null;
  }

  <template>
    <Scenario @initial="locked" as |scenario|>
      <div class="flex flex-wrap justify-center gap-3">
        <EvaSegmented
          @label="Spread"
          @options={{SPREADS}}
          @value={{this.spread}}
          @onChange={{this.setSpread}}
        />
        <EvaSegmented
          @label="Plates"
          @options={{PLATES}}
          @value={{this.plates}}
          @onChange={{this.setPlates}}
        />
      </div>
      <div class="w-full max-w-[716px]">
        <EvaSyncBlock
          @channels={{SIX}}
          @scenario={{scenario}}
          @spread={{this.spreadValue}}
          @showStatus={{this.on}}
          @scopeAlarm={{this.alarm}}
        />
      </div>
    </Scenario>
  </template>
}

<template>
  <Specimen @name="phase-plot" @title="Phase Plot">
    <Scenario @initial="drifting" as |scenario|>
      <div class="w-full max-w-[560px]">
        <EvaPhasePlot @channels={{SIX}} @scenario={{scenario}} />
      </div>
    </Scenario>
    <div class="w-full max-w-[420px]">
      <EvaPhasePlot
        @channels={{SIX}}
        @scenario="drifting"
        @caption={{null}}
        @unit={{null}}
        @showScale={{false}}
        @showLabels={{false}}
      />
    </div>
    <SharedModel />
  </Specimen>

  <Specimen @name="scope" @title="Scope">
    <Scenario @initial="drifting" as |scenario|>
      <div class="w-full max-w-[560px]">
        <EvaScope @channels={{SIX}} @scenario={{scenario}} />
      </div>
    </Scenario>
    <div class="w-full max-w-[420px]">
      <EvaScope
        @channels={{SIX}}
        @scenario="drifting"
        @caption={{null}}
        @unit={{null}}
        @showScale={{false}}
        @showGrid={{false}}
        @alarm={{null}}
      />
    </div>
    <div class="w-full max-w-[420px]">
      <EvaScope @channels={{SIX}} @scenario="lost" />
    </div>
  </Specimen>

  <Specimen @name="offset-strips" @title="Offset Strips">
    <Scenario @initial="drifting" as |scenario|>
      <div class="w-full max-w-[716px]">
        <EvaOffsetStrips @channels={{THREE}} @scenario={{scenario}} />
      </div>
    </Scenario>
    <div class="w-full max-w-[560px]">
      <EvaOffsetStrips
        @channels={{THREE}}
        @scenario="drifting"
        @caption={{null}}
        @unit={{null}}
        @showValues={{false}}
        @showTags={{false}}
        @showTimeAxis={{false}}
      />
    </div>
    <div class="w-full max-w-[716px]">
      <EvaOffsetStrips @channels={{REPLICAS}} @offsets={{LAG}} @tags={{TAGS}} />
    </div>
  </Specimen>

  <Specimen @name="sync-block" @title="Sync Block">
    <BlockDemo />
    <div class="w-full max-w-[716px]">
      <EvaSyncBlock
        @channels={{THREE}}
        @scenario="drifting"
        @showReadouts={{false}}
        @showPlot={{false}}
        @showScope={{false}}
      />
    </div>
    <div class="w-full max-w-[716px]">
      <EvaSyncBlock
        @channels={{REPLICAS}}
        @offsets={{LAG}}
        @source="ORDERS DB · REPLICATION"
      />
    </div>
    <div class="w-full max-w-[716px]">
      <EvaSyncBlock @channels={{SIX}} @scenario="lost" />
    </div>
  </Specimen>
</template>
