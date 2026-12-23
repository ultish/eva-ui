import { LinkTo } from '@ember/routing';
import { pageTitle } from 'ember-page-title';

<template>
  {{pageTitle "Docs"}}
  <div class="max-w-prose space-y-4" data-docs-landing>
    <h2 class="text-xl font-bold uppercase tracking-widest">Pick a component</h2>
    <p>The list of components is grouped like the gallery. On a wide screen it
      is the sidebar; on a narrow one, open “Choose a component” above. Type
      part of a name in the filter to narrow it, and press Enter to open the
      first match.</p>
    <p>Each page starts with a live preview and its code. Below it, How to use
      has the setup, import, usage, API, keyboard and theme notes.</p>
    <p>Start with
      <LinkTo
        @route="components.component"
        @model="theme"
        class="link link-primary"
      >the theme service</LinkTo>
      to switch between the three themes.</p>
  </div>
</template>
