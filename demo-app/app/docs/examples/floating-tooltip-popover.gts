import Popover from 'floating-ember/components/popover';
import { modifier } from 'ember-modifier';

// the addon takes no attributes for its panel: name it from the title
const namesDialog = modifier((title: Element) => {
  title.closest('[role="dialog"]')?.setAttribute('aria-labelledby', title.id);
});

<template>
  <Popover @placement="bottom" @contentClass="eva-popover">
    <:trigger as |trigger|>
      <button type="button" class="btn" {{trigger}}>Inspect sector</button>
    </:trigger>
    <:content>
      <div class="eva-pop-jp" aria-hidden="true">胸部核隔壁</div>
      <h3 class="eva-pop-title" id="doc-sector" {{namesDialog}}>Bio-core</h3>
      <p class="eva-pop-desc">Containment integrity at 41%.</p>
    </:content>
  </Popover>
</template>
