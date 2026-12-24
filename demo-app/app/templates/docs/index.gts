import { LinkTo } from '@ember/routing';
import { pageTitle } from 'ember-page-title';
import DocsIndex from '../../components/docs-index.gts';

<template>
  {{pageTitle "Docs"}}
  <div class="space-y-4 [&_p]:max-w-2xl" data-docs-landing>
    <section class="card card-border">
      <div class="card-body">
        <h2 class="card-title">New here? Start here</h2>
        <p>Install the packages, load the theme and render a first component.</p>
        <div class="card-actions">
          <LinkTo @route="docs.getting-started" class="btn btn-primary">Getting
            started</LinkTo>
          <LinkTo @route="docs.class-names" class="btn">Eva class names</LinkTo>
        </div>
      </div>
    </section>
    <h2 class="text-xl font-bold uppercase tracking-widest">Component index</h2>
    <p>Search by name, such as “meter” or “EvaMeter”; Enter opens the first
      match, Escape clears.</p>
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
