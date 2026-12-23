import { EvaEmergencyHex } from 'eva-ember';

<template>
  <div class="flex flex-wrap items-center justify-center gap-4">
    <EvaEmergencyHex @size={{120}} />
    <EvaEmergencyHex @size={{120}} @word="EVACUATE" @tone="amber" />
    <EvaEmergencyHex @size={{120}} @word="STANDBY" @tone="grey" />
    <EvaEmergencyHex @size={{120}} @lit={{true}} @grain={{false}} />
  </div>
</template>
