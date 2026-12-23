import DocsNav from '../components/docs-nav.gts';
import DocsSections from '../components/docs-sections.gts';

<template>
  <div class="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
    <div class="min-w-0">
      <DocsSections />
      <DocsNav />
    </div>
    <div class="min-w-0">
      {{outlet}}
    </div>
  </div>
</template>
