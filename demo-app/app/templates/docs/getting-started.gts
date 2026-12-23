import { LinkTo } from '@ember/routing';
import { pageTitle } from 'ember-page-title';
import { asset } from '../../asset.ts';
import DocCode from '../../components/doc-code.gts';
import Prose from '../../components/doc-prose.gts';
import guide from '../../docs/getting-started.json';

<template>
  {{pageTitle guide.title}}
  <article class="min-w-0 space-y-6 [&_p]:max-w-2xl" data-guide>
    <header class="space-y-1">
      <h2
        class="text-xl font-bold uppercase tracking-widest"
      >{{guide.title}}</h2>
      <p>{{guide.summary}}</p>
      <p><a
          class="link link-primary"
          href={{asset "docs/getting-started.md"}}
        >This page as markdown</a></p>
      <p><LinkTo @route="docs.class-names" class="link link-primary">Eva class
          names</LinkTo>: the classes added to daisyUI.</p>
    </header>
    {{#each guide.steps as |step|}}
      <section class="min-w-0 space-y-2">
        <h3
          class="text-sm uppercase tracking-widest text-primary"
        >{{step.title}}</h3>
        <p><Prose @text={{step.text}} /></p>
        <DocCode @code={{step.code}} @label={{step.title}} />
      </section>
    {{/each}}
  </article>
</template>
