import DocsNav from '../components/docs-nav.gts';

<template>
  <div class="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
    <DocsNav />
    <div class="min-w-0">
      {{outlet}}
    </div>
  </div>
</template>
