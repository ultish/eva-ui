import { EvaTopoMap, type EvaTopoZone, type TopoSurface } from 'eva-ember-topo';

const MATRIX: TopoSurface = {
  type: 'grid',
  data: [
    [420, 450, 500, 560, 640],
    [330, 380, 540, 780, 1110],
    [130, 160, 310, 860, 940],
    [-20, -80, -140, 270, 420],
    [40, 20, 20, 120, 370],
  ],
};

const ZONES: EvaTopoZone[] = [
  { id: 'a', label: 'ZONE A', tone: 'red', x: 0.2, z: -0.1, radius: 0.3 },
];

const HEADER = { title: 'LATENCY', subtitle: 'by region', badge: 'LIVE' };

<template>
  <EvaTopoMap
    @surface={{MATRIX}}
    @zones={{ZONES}}
    @header={{HEADER}}
    @unit="MS"
    @height={{360}}
    @ariaLabel="Latency surface"
  />
</template>
