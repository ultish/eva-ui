import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { EvaSegmented } from 'eva-ember';
import {
  EvaSystemMap,
  SystemMapCascade,
  systemMapFleet,
  systemMapKubernetes,
  systemMapTriad,
  type EvaSystemMapData,
  type SystemMapNode,
} from 'eva-ember-topo';
import Specimen from './specimen.gts';

const VIEWS = [
  { value: 'triad', label: 'TRIAD' },
  { value: 'cluster', label: 'CLUSTER' },
  { value: 'fleet', label: 'FLEET' },
];

const DATA: Record<string, () => EvaSystemMapData> = {
  triad: () => systemMapTriad('contact'),
  cluster: () => systemMapKubernetes(),
  fleet: () => systemMapFleet(),
};

const pad = (n: number) => String(n).padStart(2, '0');

class MapDemo extends Component {
  @tracked view = 'triad';
  @tracked picked: SystemMapNode | null = null;

  setView = (value: string) => {
    this.view = value;
    this.cascade.reset();
    this.picked = null;
  };
  pick = (node: SystemMapNode | null) => (this.picked = node);

  @cached get base(): EvaSystemMapData {
    return DATA[this.view]!();
  }

  cascade = new SystemMapCascade(() => this.base);

  willDestroy() {
    super.willDestroy();
    this.cascade.stopLoop();
  }

  get failed() {
    return pad(
      this.cascade.data.nodes.filter((n) => n.status === 'fail').length,
    );
  }

  <template>
    <div class="eu-sysmap-demo max-w-[716px]">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <EvaSegmented
          @label="Layout"
          @options={{VIEWS}}
          @value={{this.view}}
          @onChange={{this.setView}}
        />
        <div class="flex items-center gap-3">
          <span
            class="eu-sysmap-demo-meta"
            data-hot={{if this.cascade.done ""}}
          >FAILED <strong>{{this.failed}}</strong></span>
          <button
            type="button"
            class="btn btn-sm"
            disabled={{this.cascade.running}}
            {{on "click" this.cascade.start}}
          >FAIL</button>
          <button
            type="button"
            class="btn btn-sm"
            {{on "click" this.cascade.reset}}
          >RESET</button>
        </div>
      </div>
      <EvaSystemMap
        @nodes={{this.cascade.data.nodes}}
        @links={{this.cascade.data.links}}
        @groups={{this.cascade.data.groups}}
        @center={{this.cascade.data.center}}
        @plate={{this.cascade.data.plate}}
        @layout={{this.cascade.data.layout}}
        @onSelect={{this.pick}}
      />
    </div>
  </template>
}

const BERSERK = systemMapTriad('berserk');
const COMPACT = systemMapTriad('standby');

<template>
  <Specimen @name="system-map" @title="System Map">
    <MapDemo />
    <div class="flex w-full flex-col gap-2">
      <h3 class="text-xs uppercase tracking-widest text-base-content/60">
        Triad, berserk: the third chamber rejects
      </h3>
      <EvaSystemMap
        @nodes={{BERSERK.nodes}}
        @links={{BERSERK.links}}
        @center={{BERSERK.center}}
        @plate={{BERSERK.plate}}
        @layout={{BERSERK.layout}}
      />
    </div>
    <div class="flex w-full max-w-[480px] flex-col gap-2">
      <h3 class="text-xs uppercase tracking-widest text-base-content/60">
        Compact
      </h3>
      <EvaSystemMap
        @nodes={{COMPACT.nodes}}
        @links={{COMPACT.links}}
        @center={{COMPACT.center}}
        @plate={{COMPACT.plate}}
        @layout={{COMPACT.layout}}
        @compact={{true}}
        @animate={{false}}
      />
    </div>
  </Specimen>
</template>
