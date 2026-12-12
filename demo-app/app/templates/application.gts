import { pageTitle } from 'ember-page-title';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import rangeFill from '../modifiers/range-fill.ts';

const THEMES = ['eva-original', 'eva-modern', 'eva-mono'] as const;

class Gallery extends Component {
  @tracked theme: string = localStorage.getItem('eva-theme') ?? 'eva-original';
  themes = THEMES;

  constructor(owner: unknown, args: object) {
    super(owner, args);
    document.documentElement.dataset['theme'] = this.theme;
  }

  setTheme = (t: string) => {
    this.theme = t;
    localStorage.setItem('eva-theme', t);
    document.documentElement.dataset['theme'] = t;
  };

  <template>
    <div class="mx-auto max-w-5xl space-y-8 p-6">
      <header class="flex items-center justify-between">
        <h1 class="text-2xl font-bold uppercase tracking-widest text-primary">Eva · daisyUI</h1>
        <div class="join" role="group" aria-label="Theme">
          {{#each this.themes as |t|}}
            <button
              type="button"
              class="btn btn-sm join-item {{if (this.isActive t) 'btn-primary'}}"
              {{on "click" (fn this.setTheme t)}}
            >{{t}}</button>
          {{/each}}
        </div>
      </header>

      <section class="space-y-3">
        <h2 class="text-sm uppercase tracking-widest text-base-content/60">Buttons</h2>
        <div class="flex flex-wrap gap-3">
          <button type="button" class="btn btn-primary">Primary</button>
          <button type="button" class="btn btn-secondary">Secondary</button>
          <button type="button" class="btn btn-nominal">Nominal</button>
          <button type="button" class="btn btn-emergency">Emergency</button>
          <button type="button" class="btn btn-monolith">Monolith</button>
          <button type="button" class="btn btn-ghost">Ghost</button>
          <button type="button" class="btn" disabled>Disabled</button>
        </div>
        <div class="flex flex-wrap gap-2">
          <span class="badge">Default</span>
          <span class="badge badge-info">Blue</span>
          <span class="badge badge-success">Mint</span>
          <span class="badge badge-error">Emergency</span>
          <span class="badge badge-neutral">Monolith</span>
          <span class="badge badge-plate">Red plate</span>
        </div>
      </section>

      <section class="grid gap-4 md:grid-cols-2">
        <div class="alert"><span>MAGI consensus pending. Awaiting third vote.</span></div>
        <div class="alert alert-success"><span>Synchronisation nominal.</span></div>
        <div class="alert alert-warning"><span>A.T. field output unstable.</span></div>
        <div class="alert alert-error"><span>EMERGENCY: containment breach in sector 7.</span></div>
      </section>

      <section class="grid gap-4 md:grid-cols-3">
        <div class="card"><div class="card-body"><h3 class="card-title">Unit-01</h3><p>Synchronisation 41.3%. Pilot: Ikari.</p><div class="card-actions justify-end"><button type="button" class="btn btn-primary btn-sm">Deploy</button></div></div></div>
        <fieldset class="fieldset">
          <legend class="fieldset-legend">Callsign</legend>
          <input class="input w-full" placeholder="type here" />
          <legend class="fieldset-legend">Sector</legend>
          <select class="select w-full"><option>Geofront</option><option>Tokyo-3</option></select>
          <textarea class="textarea w-full" placeholder="notes"></textarea>
        </fieldset>
        <div class="space-y-3">
          <label class="eva-row"><input type="checkbox" class="checkbox" checked /><span class="eva-row-label">LCL Pressurization</span><span class="eva-jp">LCL注水</span></label>
          <label class="eva-row"><input type="checkbox" class="checkbox" /><span class="eva-row-label">Umbilical Cable Lock</span><span class="eva-jp">外部電源</span></label>
          <label class="eva-row"><input type="radio" name="r" class="radio" checked /><span class="eva-row-label">Radio</span><span class="eva-jp">選択</span></label>
          <label class="flex items-center gap-3"><input type="checkbox" class="toggle" checked /> Toggle</label>
          <input type="range" class="range w-full" min="0" max="100" value="40" {{rangeFill}} />
          <progress class="progress w-full" value="60" max="100"></progress>
          <progress class="progress progress-success w-full" value="30" max="100"></progress>
          <progress class="progress progress-error w-full" value="85" max="100"></progress>
        </div>
      </section>

      <section class="grid gap-4 md:grid-cols-2">
        <div>
          <div role="tablist" class="tabs tabs-box">
            <a role="tab" class="tab tab-active">Status</a>
            <a role="tab" class="tab">Log</a>
            <a role="tab" class="tab">Config</a>
          </div>
          <div class="overflow-x-auto border border-base-300 mt-4">
            <table class="table">
              <thead><tr><th>Unit</th><th>Pilot</th><th>Sync</th></tr></thead>
              <tbody>
                <tr><td>EVA-00</td><td>Ayanami</td><td>38.2</td></tr>
                <tr><td>EVA-01</td><td>Ikari</td><td>41.3</td></tr>
                <tr><td>EVA-02</td><td>Langley</td><td>63.9</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="space-y-4">
          <div class="collapse collapse-arrow">
            <input type="radio" name="acc" checked />
            <div class="collapse-title">01 Procedures</div>
            <div class="collapse-content">Follow the protocol exactly.</div>
          </div>
          <div class="collapse collapse-arrow">
            <input type="radio" name="acc" />
            <div class="collapse-title">02 Safeties</div>
            <div class="collapse-content">Do not disable the safeties.</div>
          </div>
          <div class="tooltip tooltip-open" data-tip="Tooltip"><button type="button" class="btn">Hover target</button></div>
          <ul class="menu bg-base-200 w-56">
            <li><a class="menu-active">Dashboard</a></li>
            <li><a>Telemetry</a></li>
            <li><a>Archive</a></li>
          </ul>
        </div>
      </section>
    </div>
  </template>

  isActive = (t: string) => t === this.theme;
}

<template>
  {{pageTitle "Eva"}}
  <Gallery />
  {{outlet}}
</template>
