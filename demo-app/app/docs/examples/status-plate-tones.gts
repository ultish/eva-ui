import { EvaStatusPlate } from 'eva-ember';

<template>
  <div class="flex flex-wrap items-center gap-3">
    <EvaStatusPlate @live={{false}} />
    <EvaStatusPlate @tone="ok" @live={{false}} />
    <EvaStatusPlate @tone="warn" @live={{false}} />
    <EvaStatusPlate @tone="alert" @label="OUT OF PHASE" @labelJp="逸脱" />
  </div>
</template>
