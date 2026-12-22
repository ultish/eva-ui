import { hash } from '@ember/helper';
import { EvaTopoMap, type EvaTopoLayer, type EvaTopoMarker, type EvaTopoSpike, type EvaTopoZone, type TopoGridSurface, type TopoSurface } from 'eva-ember-topo';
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

const MATRIX: TopoGridSurface = {
  type: 'grid',
  data: [
    [420, 450, 500, 560, 640, 730, 800, 760, 690],
    [380, 420, 480, 570, 710, 900, 980, 860, 740],
    [330, 380, 440, 540, 780, 1110, 1160, 970, 770],
    [240, 300, 370, 480, 890, 1400, 1230, 990, 750],
    [130, 160, 210, 310, 560, 860, 940, 760, 620],
    [30, -70, -150, -200, 240, 480, 600, 580, 510],
    [-20, -80, -130, -140, 80, 270, 420, 470, 450],
    [10, -40, -70, -60, 40, 170, 310, 390, 410],
    [40, 20, 0, 20, 60, 120, 240, 330, 370],
  ],
};

const MATRIX_MARKERS: EvaTopoMarker[] = [
  { id: 'high', label: 'NORTHEAST HIGH', x: 0.25, z: -0.25, tone: 'amber' },
  { id: 'low', label: 'SOUTHWEST LOW', x: -0.25, z: 0.25, tone: 'mint' },
];

// Close to the centre, so a phone-width stage still shows all three.
const ZONES: EvaTopoZone[] = [
  {
    id: 'polygon',
    label: 'POLYGON',
    tone: 'red',
    points: [[-0.44, -0.3], [-0.12, -0.36], [-0.02, -0.12], [-0.16, -0.08], [-0.1, 0.12], [-0.4, 0.1]],
  },
  { id: 'circle', label: 'CIRCLE', tone: 'blue', x: 0.16, z: -0.14, radius: 0.2 },
  { id: 'radial', label: 'RADIAL', tone: 'yellow', shape: 'radial', x: 0.02, z: 0.22, radius: 0.22, sectors: 14 },
];

// Bottom to top; the legend reads the other way.
const LAYERS: EvaTopoLayer[] = [
  { id: 'thermal', kind: 'heatmap', label: 'THERMAL', tone: 'amber', surface: MATRIX },
  { id: 'isolines', kind: 'contours', label: 'ISOLINES', tone: 'mint', relief: 0.3 },
  { id: 'index', kind: 'grid', label: 'INDEX GRID', tone: 'yellow', tilt: 8 },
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
      />
    </div>
    <div class="w-full flex flex-col gap-2">
      <h3 class="text-xs uppercase tracking-widest text-base-content/60">
        Local elevation matrix · Northeast high, southwest low
      </h3>
      <EvaTopoMap
        @ariaLabel="Local elevation matrix"
        @surface={{MATRIX}}
        @markers={{MATRIX_MARKERS}}
        @defaultView="top"
        @relief={{0.35}}
        @height={{320}}
        @elevationRuler={{true}}
      />
    </div>
    <div class="w-full flex flex-col gap-2">
      <h3 class="text-xs uppercase tracking-widest text-base-content/60">
        Flat datum, no header
      </h3>
      <EvaTopoMap @surface="flat" @height={{260}} @frame={{true}} />
    </div>
    <div class="w-full flex flex-col gap-2">
      <h3 class="text-xs uppercase tracking-widest text-base-content/60">
        Draped zones · Polygon, circle, radial
      </h3>
      <EvaTopoMap @ariaLabel="Draped zones" @surface={{TERRAIN}} @zones={{ZONES}} @height={{420}} />
    </div>
    <div class="w-full flex flex-col gap-2">
      <h3 class="text-xs uppercase tracking-widest text-base-content/60">
        Stacked layers · Heatmap, contours, index grid
      </h3>
      <EvaTopoMap @ariaLabel="Stacked layers" @surface={{TERRAIN}} @layers={{LAYERS}} @defaultView="stack" @telemetry={{true}} />
    </div>
  </Specimen>
</template>
