import { EvaAlertFlash } from 'eva-ember';

<template>
  <div class="relative h-56">
    <EvaAlertFlash
      @contained={{true}}
      @variant="alert"
      @word="LOCKDOWN"
      @tag="SECTOR 7"
      @align="center"
      @rate={{1}}
    />
  </div>
</template>
