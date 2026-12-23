import { EvaSystemMap, systemMapTriad } from 'eva-ember-topo';

const TRIAD = systemMapTriad('contact');

<template>
  <EvaSystemMap
    @nodes={{TRIAD.nodes}}
    @links={{TRIAD.links}}
    @center={{TRIAD.center}}
    @plate={{TRIAD.plate}}
    @compact={{true}}
    @ariaLabel="Decision system"
  />
</template>
