import { EvaEmergencyTrigger, type EmergencyOptions } from 'eva-ember';

const evacuation: EmergencyOptions = {
  label: 'EVACUATE',
  message: 'Clear decks 7 through 9.',
  from: 'left',
  pulse: 'steady',
};

<template>
  <EvaEmergencyTrigger class="btn" @emergency={{evacuation}}>
    Raise evacuation
  </EvaEmergencyTrigger>
</template>
