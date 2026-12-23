import { LinkTo } from '@ember/routing';

<template>
  <p>Eva themes for daisyUI. Pick a component group above.</p>
  <p><LinkTo
      @route="docs.component"
      @model="theme"
      class="link link-primary"
    >The theme service</LinkTo>: switch and remember the theme.</p>
</template>
