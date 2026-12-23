import Tooltip from 'floating-ember/components/tooltip';
import tooltip from 'floating-ember/modifiers/tooltip';

<template>
  <div class="flex flex-wrap gap-3">
    <button
      type="button"
      class="btn"
      data-example-tooltip
      {{tooltip "Sync ratio 41.3%" placement="top" delay=0}}
    >Modifier</button>
    <Tooltip @placement="bottom" @arrow={{true}}>
      <:trigger as |trigger|>
        <button type="button" class="btn" {{trigger}}>With arrow</button>
      </:trigger>
      <:content>Umbilical cable connected.</:content>
    </Tooltip>
  </div>
</template>
