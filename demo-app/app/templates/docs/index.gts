import { LinkTo } from '@ember/routing';
import { pageTitle } from 'ember-page-title';
import DocsIndex from '../../components/docs-index.gts';

<template>
  {{pageTitle "Docs"}}
  <div class="max-w-prose space-y-4" data-docs-landing>
    <h2 class="text-xl font-bold uppercase tracking-widest">Component index</h2>
    <p>Search by name, such as “meter” or “EvaMeter”; Enter opens the first
      match, Escape clears. New to the packages? Read
      <LinkTo @route="docs.getting-started" class="link link-primary">Getting
        started</LinkTo>. Using a standard daisyUI theme? See
      <LinkTo @route="docs.class-names" class="link link-primary">Eva class
        names</LinkTo>.</p>
    <p>Each page starts with a live preview and its code, then setup, API,
      keyboard and theme notes.
      <LinkTo
        @route="docs.component"
        @model="theme"
        class="link link-primary"
      >The theme service</LinkTo>
      switches between the three themes.</p>
    <DocsIndex />
  </div>
</template>
