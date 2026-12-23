import { EvaMeter } from 'eva-ember';

const depth = (value: number) => `${value} m`;

<template>
  <div class="grid gap-4">
    <EvaMeter
      @label="Depth"
      @value={{640}}
      @max={{1000}}
      @formatValue={{depth}}
      @showValue={{true}}
      @ticks={{true}}
      @tone="grey"
    />
    <EvaMeter @label="LCL reserve" @value={{55}} @segments={{20}} @size="lg" />
  </div>
</template>
