import { LinkTo } from '@ember/routing';
import { pageTitle } from 'ember-page-title';

<template>
  {{pageTitle "Page not found"}}
  <h2 class="text-xl font-bold uppercase tracking-widest">Page not found</h2>
  <p><LinkTo @route="index" class="link link-primary">Go to the overview</LinkTo></p>
</template>
