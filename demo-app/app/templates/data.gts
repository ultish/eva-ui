import { pageTitle } from 'ember-page-title';
import ChamberCard from '../components/chamber-card.gts';
import EvaGrid from '../components/eva-grid.gts';
import Specimen from '../components/specimen.gts';

<template>
  {{pageTitle "Data"}}

  <Specimen @name="card" @title="Card">
    <div class="card md:max-w-sm">
      <div class="card-body">
        <h3 class="card-title">Unit-01</h3>
        <p>Synchronisation 41.3%. Pilot: Ikari.</p>
        <div class="card-actions justify-end">
          <button type="button" class="btn btn-primary btn-sm">Deploy</button>
        </div>
      </div>
    </div>
    <div class="grid max-w-3xl gap-3.5 md:grid-cols-3">
      <article class="card eva-card-episode">
        <div class="eva-ep-kicker">EPISODE: 01</div>
        <div class="eva-ep-jp" lang="ja"><span>使</span><span
          >徒、襲来</span></div>
        <div class="eva-ep-sub">ANGEL ATTACK // MATISSE EB 800</div>
      </article>
      <article class="card eva-card-monolith">
        <div class="eva-mono-top">COUNCIL // 01</div>
        <div class="eva-mono-num">01</div>
        <div class="eva-mono-label">SOUND ONLY</div>
      </article>
      <ChamberCard />
    </div>
  </Specimen>

  <Specimen @name="table" @title="Table">
    <div class="overflow-x-auto">
      <table class="table">
        <thead><tr><th>Unit</th><th>Pilot</th><th>Sync</th><th
            >Status</th></tr></thead>
        <tbody>
          <tr><td>EVA-00</td><td>Ayanami</td><td>38.2</td><td><span
                class="badge badge-success"
              >Nominal</span></td></tr>
          <tr><td>EVA-01</td><td>Ikari</td><td>41.3</td><td><span
                class="badge badge-error"
              >Critical</span></td></tr>
          <tr><td>EVA-02</td><td>Langley</td><td>63.9</td><td><span
                class="badge"
              >Alert</span></td></tr>
        </tbody>
      </table>
    </div>
  </Specimen>

  <Specimen @name="data-grid" @title="Data grid (glide-data-grid-ember)">
    <EvaGrid />
  </Specimen>

  <Specimen @name="stat" @title="Stat">
    <div class="stats max-w-full">
      <div class="stat">
        <div class="stat-title">Sync ratio</div>
        <div class="stat-value">41.3%</div>
        <div class="stat-desc">Above activation threshold</div>
      </div>
      <div class="stat">
        <div class="stat-title">Internal battery</div>
        <div class="stat-value">04:53</div>
        <div class="stat-desc">Cable disconnected</div>
      </div>
    </div>
  </Specimen>

  <Specimen @name="kbd" @title="Kbd">
    <p>Press
      <kbd class="kbd">Ctrl</kbd>
      +
      <kbd class="kbd">K</kbd>
      to search the archive.</p>
  </Specimen>
</template>
