import { hash } from '@ember/helper';
import { EvaTopoMap, type EvaTopoMarker, type EvaTopoSpike, type TopoSurface } from 'eva-ember-topo';
import Specimen from './specimen.gts';

const TERRAIN: TopoSurface = {
  type: 'custom',
  seed: 7,
  range: [0, 3200],
  roughness: 0.55,
  features: [
    { kind: 'peak', x: -0.35, z: 0.1, height: 0.75, radius: 0.34 },
    { kind: 'caldera', x: 0.38, z: -0.3, height: 0.6, radius: 0.3 },
    { kind: 'ridge', x: 0, z: 0.5, height: 0.5, radius: 0.3, angle: 20 },
  ],
};

const MARKERS: EvaTopoMarker[] = [
  { id: 'hq', label: 'GEOFRONT', detail: 'NERV HQ, 6th layer', x: -0.35, z: 0.1, tone: 'red', altitude: 300, shape: 'octahedron', locked: true },
  { id: 'sentry', label: 'OUTPOST 03', detail: 'AT field relay', x: 0.38, z: -0.3, tone: 'amber', altitude: 220 },
  { id: 'lake', label: 'LAKE ASHINOKO', detail: 'Sensor buoy array', x: 0.1, z: 0.6, tone: 'mint', shape: 'diamond' },
];

const SPIKES: EvaTopoSpike[] = [{ x: 0.38, z: -0.3, amplitude: 1.35, radius: 0.24, tone: 'red' }];

const READOUTS = [
  { label: 'ALT', value: '3,200M', progress: 0.82, tone: 'amber' as const },
  { label: 'SIG', value: '0.94', progress: 0.94, tone: 'mint' as const },
];

<template>
  <Specimen @name="topo-map" @title="Topo Map">
    <div class="w-full flex flex-col gap-2">
      <h3 class="text-xs uppercase tracking-widest text-base-content/60">
        Procedural terrain, header, markers, spike, readouts
      </h3>
      <EvaTopoMap
        @surface={{TERRAIN}}
        @markers={{MARKERS}}
        @spikes={{SPIKES}}
        @readouts={{READOUTS}}
        @telemetry={{true}}
        @elevationRuler={{true}}
        @header={{hash title="TOPOLOGY" jp="地形図" subtitle="GEOFRONT SECTOR 07" badge="LIVE" badgeTone="red"}}
        @footer="CONTOUR INTERVAL 150M · DATUM MSL"
        @height={{460}}
      />
    </div>
    <div class="w-full flex flex-col gap-2">
      <h3 class="text-xs uppercase tracking-widest text-base-content/60">
        Flat datum, no header
      </h3>
      <EvaTopoMap @surface="flat" @height={{260}} @frame={{true}} />
    </div>
  </Specimen>
</template>
