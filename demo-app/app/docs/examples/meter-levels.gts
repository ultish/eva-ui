import { EvaMeter } from 'eva-ember';

<template>
  <div class="grid gap-4">
    <EvaMeter @label="Sync ratio" @value={{72}} @showValue={{true}} />
    <EvaMeter
      @label="Internal battery"
      @value={{18}}
      @low={{25}}
      @high={{60}}
      @optimum={{90}}
      @showValue={{true}}
      @box={{true}}
    />
  </div>
</template>
