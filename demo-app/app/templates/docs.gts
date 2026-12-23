import DocsNav from '../components/docs-nav.gts';

import { LinkTo } from '@ember/routing';

<template>
  <div class="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
    <div class="min-w-0 space-y-2">
      <p class="flex gap-4 text-xs uppercase tracking-widest">
        <LinkTo @route="docs.index" class="link link-primary">Index</LinkTo>
        <LinkTo @route="docs.getting-started" class="link link-primary">Getting
          started</LinkTo>
      </p>
      <DocsNav />
    </div>
    <div class="min-w-0">
      {{outlet}}
    </div>
  </div>
</template>
