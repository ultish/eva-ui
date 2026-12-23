import { rangeFill } from 'eva-ember';

<template>
  <input
    type="range"
    class="range w-full"
    min="0"
    max="100"
    value="40"
    aria-label="Sync threshold"
    {{rangeFill}}
  />
</template>
