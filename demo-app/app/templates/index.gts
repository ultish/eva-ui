import { LinkTo } from '@ember/routing';

<template>
  <p>Eva themes for daisyUI. Pick a component group above.</p>
  <div class="flex flex-wrap gap-3">
    <LinkTo @route="docs.getting-started" class="btn btn-primary">Getting
      started</LinkTo>
    <LinkTo @route="docs.index" class="btn">Component index</LinkTo>
  </div>
  <p><LinkTo
      @route="docs.component"
      @model="theme"
      class="link link-primary"
    >The theme service</LinkTo>: switch and remember the theme.</p>
</template>
