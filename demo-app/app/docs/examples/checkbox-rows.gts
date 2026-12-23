import { modifier } from 'ember-modifier';

// indeterminate has no HTML attribute: set the property
const indeterminate = modifier((box: HTMLInputElement) => {
  box.indeterminate = true;
});

<template>
  <label class="eva-row">
    <input type="checkbox" class="checkbox" checked />
    <span class="eva-row-label">LCL Pressurization</span>
    <span class="eva-jp">LCL注水</span>
  </label>
  <label class="eva-row">
    <input type="checkbox" class="checkbox" />
    <span class="eva-row-label">Umbilical Cable Lock</span>
    <span class="eva-jp">外部電源</span>
  </label>
  <label class="eva-row">
    <input type="checkbox" class="checkbox" {{indeterminate}} />
    <span class="eva-row-label">All restraints</span>
    <span class="eva-jp">拘束具</span>
  </label>
</template>
