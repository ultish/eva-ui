import { pageTitle } from 'ember-page-title';
import Specimen from '../components/specimen.gts';

<template>
  {{pageTitle "Actions"}}

  <Specimen @name="button" @title="Buttons">
    <div class="flex flex-wrap gap-3">
      <button type="button" class="btn btn-primary">Primary</button>
      <button type="button" class="btn btn-secondary">Secondary</button>
      <button type="button" class="btn btn-nominal">Nominal</button>
      <button type="button" class="btn btn-emergency">Emergency</button>
      <button type="button" class="btn btn-monolith">Monolith</button>
      <button type="button" class="btn btn-ghost">Ghost</button>
      <button type="button" class="btn" disabled>Disabled</button>
    </div>
  </Specimen>

  <Specimen @name="badge" @title="Badges">
    <div class="flex flex-wrap gap-2">
      <span class="badge">Default</span>
      <span class="badge badge-info">Blue</span>
      <span class="badge badge-nominal">Mint</span>
      <span class="badge badge-emergency">Emergency</span>
      <span class="badge badge-monolith">Monolith</span>
      <span class="badge badge-plate">Red plate</span>
    </div>
  </Specimen>

  <Specimen @name="toggle-group" @title="Toggle group">
    <div class="flex flex-wrap gap-1.5" role="group" aria-label="Overrides">
      <button type="button" class="btn" aria-pressed="true">A.T. field</button>
      <button type="button" class="btn" aria-pressed="false">Dummy plug</button>
      <button type="button" class="btn" aria-pressed="false">Berserk</button>
    </div>
  </Specimen>

  <Specimen @name="join" @title="Join">
    <div class="join" role="group" aria-label="Range">
      <button
        type="button"
        class="btn join-item"
        aria-pressed="true"
      >Day</button>
      <button type="button" class="btn join-item">Week</button>
      <button type="button" class="btn join-item">Month</button>
    </div>
  </Specimen>
</template>
