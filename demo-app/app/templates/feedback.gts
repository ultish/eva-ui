import { pageTitle } from 'ember-page-title';
import Specimen from '../components/specimen.gts';

<template>
  {{pageTitle "Feedback"}}

  <Specimen @name="alert" @title="Alerts">
    <div class="grid gap-4 md:grid-cols-2">
      <div class="alert">
        <span>MAGI consensus pending. Awaiting third vote.</span>
      </div>
      <div class="alert alert-success">
        <span>Synchronisation nominal.</span>
      </div>
      <div class="alert alert-warning">
        <span>A.T. field output unstable.</span>
      </div>
      <div class="alert alert-error">
        <span>EMERGENCY: containment breach in sector 7.</span>
      </div>
    </div>
  </Specimen>

  <Specimen @name="progress" @title="Progress">
    <progress class="progress w-full" value="60" max="100"></progress>
    <progress
      class="progress progress-success w-full"
      value="30"
      max="100"
    ></progress>
    <progress
      class="progress progress-error w-full"
      value="85"
      max="100"
    ></progress>
  </Specimen>

  <Specimen @name="tooltip" @title="Tooltip">
    <div class="pt-8">
      <div class="tooltip tooltip-open" data-tip="Tooltip">
        <button type="button" class="btn">Hover target</button>
      </div>
    </div>
  </Specimen>
</template>
