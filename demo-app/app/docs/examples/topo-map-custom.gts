import { EvaTopoMap, type TopoSurface } from 'eva-ember-topo';

const TERRAIN: TopoSurface = {
  type: 'custom',
  seed: 7,
  range: [0, 3200],
  features: [{ kind: 'peak', x: -0.3, z: 0.1, height: 0.75, radius: 0.34 }],
};

const MARKERS = [
  { id: 'hq', label: 'GEOFRONT', x: -0.3, z: 0.1, altitude: 300 },
];

<template>
  <EvaTopoMap
    @surface={{TERRAIN}}
    @markers={{MARKERS}}
    @height={{360}}
    @ariaLabel="Sector terrain"
  />
</template>
