import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { asset } from '../asset.ts';
import {
  EvaTopoMap,
  geoProjection,
  geoTiles,
  type EvaTopoLayer,
  type EvaTopoMarker,
  type EvaTopoSpike,
  type EvaTopoZone,
  type TopoGeoSurface,
} from 'eva-ember-topo';

// The DEM tiles the demo serves (scripts/make-dem-assets.mjs): zoom 11, three by two.
const BUNDLED = new Set(
  [1817, 1818, 1819].flatMap((x) => [808, 809].map((y) => `11/${x}/${y}`)),
);

const patch = (lat: number, lng: number): TopoGeoSurface => ({
  type: 'geo',
  lat,
  lng,
  radiusKm: 5,
  zoom: 11,
  tileUrl: asset('topo/dem/{z}/{x}/{y}.png'),
});
const covered = (surface: TopoGeoSurface) =>
  geoTiles(surface).every((t) => BUNDLED.has(`${t.z}/${t.x}/${t.y}`));

const HEAT = [
  [1, 2, 3, 4, 5],
  [2, 3, 5, 6, 6],
  [2, 4, 8, 9, 7],
  [1, 3, 6, 7, 5],
  [0, 1, 2, 3, 3],
];

/** Each region's centre, heat sheet and overlays. Overlays are placed by lat/lng only. */
const REGIONS = [
  {
    id: 'crater',
    name: 'GEOFRONT CRATER',
    lat: 35.34,
    lng: 139.649,
    heat: HEAT,
    names: ['CRATER POST', 'CRATER RIM', 'EXCLUSION', 'PERIMETER'],
  },
  {
    id: 'ridge',
    name: 'EASTERN RIDGE',
    lat: 35.25,
    lng: 139.825,
    heat: HEAT.map((row) => row.toReversed()),
    names: ['RIDGE POST', 'RIDGE RELAY', 'LANDING', 'WATCH'],
  },
  {
    id: 'highland',
    name: 'WESTERN HIGHLAND',
    lat: 35.39,
    lng: 139.465,
    heat: HEAT.toReversed(),
    names: ['HIGHLAND POST', 'HIGHLAND MAST', 'BUNKER', 'CORDON'],
  },
] as const;

const MARKERS: EvaTopoMarker[] = REGIONS.flatMap(({ id, lat, lng, names }) => [
  {
    id: `${id}-post`,
    label: names[0],
    lat,
    lng,
    tone: 'red',
    altitude: 250,
    locked: true,
  },
  {
    id: `${id}-second`,
    label: names[1],
    lat: lat + 0.016,
    lng: lng + 0.018,
    tone: 'mint',
    shape: 'diamond',
  },
]);
const SPIKES: EvaTopoSpike[] = REGIONS.map(({ lat, lng }) => ({
  lat: lat - 0.012,
  lng: lng + 0.014,
  tone: 'red',
}));
const ZONES: EvaTopoZone[] = REGIONS.flatMap(({ id, lat, lng, names }) => [
  {
    id: `${id}-area`,
    label: names[2],
    tone: 'yellow',
    lat: lat + 0.006,
    lng: lng - 0.022,
    points: [
      { lat: lat + 0.018, lng: lng - 0.032 },
      { lat: lat + 0.014, lng: lng - 0.012 },
      { lat: lat - 0.006, lng: lng - 0.016 },
      { lat: lat - 0.002, lng: lng - 0.034 },
    ],
  },
  {
    id: `${id}-ring`,
    label: names[3],
    tone: 'blue',
    lat: lat - 0.02,
    lng: lng - 0.006,
    radiusKm: 1.2,
  },
]);

const OVERLAYS = [
  { id: 'markers', label: 'Markers' },
  { id: 'spikes', label: 'Spikes' },
  { id: 'zones', label: 'Zones' },
] as const;
const LAYERS = [
  { id: 'thermal', label: 'Thermal', kind: 'heatmap', tone: 'amber' },
  { id: 'isolines', label: 'Isolines', kind: 'contours', tone: 'mint' },
  { id: 'index', label: 'Index grid', kind: 'grid', tone: 'yellow' },
] as const;

export default class TopoRegionDemo extends Component {
  @tracked surface = patch(REGIONS[0].lat, REGIONS[0].lng);
  @tracked region: string = REGIONS[0].id;
  @tracked off: ReadonlySet<string> = new Set();
  @tracked lat = String(REGIONS[0].lat);
  @tracked lng = String(REGIONS[0].lng);
  @tracked error = '';

  /** The overlays whose anchor lies on the current patch, so a recentred map keeps them in place. */
  onPatch<T extends { lat?: number; lng?: number }>(items: T[]) {
    const projection = geoProjection(this.surface)!;
    return items.filter(({ lat, lng }) =>
      projection.toPlaneXZ(lat!, lng!).every((v) => Math.abs(v) <= 1),
    );
  }

  @cached get markers() {
    return this.onPatch(MARKERS);
  }
  @cached get spikes() {
    return this.off.has('spikes') ? [] : this.onPatch(SPIKES);
  }
  @cached get zones() {
    return this.onPatch(ZONES);
  }
  @cached get layers(): EvaTopoLayer[] {
    const heat = (
      REGIONS.find((r) => r.id === this.region) ?? REGIONS[0]
    ).heat.map((row) => [...row]);
    return LAYERS.map(({ id, label, kind, tone }) => ({
      id,
      kind,
      tone,
      label: label.toUpperCase(),
      surface: kind === 'heatmap' ? { type: 'grid', data: heat } : undefined,
      relief: kind === 'contours' ? 0.3 : undefined,
      visible: !this.off.has(id),
    }));
  }

  shown = (id: string) => !this.off.has(id);
  is = (id: string) => id === this.region;

  toggle = (id: string) => {
    const off = new Set(this.off);
    if (!off.delete(id)) off.add(id);
    this.off = off;
  };

  pickRegion = (event: Event) => {
    const region = REGIONS.find(
      (r) => r.id === (event.target as HTMLSelectElement).value,
    );
    if (!region) return;
    this.region = region.id;
    this.surface = patch(region.lat, region.lng);
    this.lat = String(region.lat);
    this.lng = String(region.lng);
    this.error = '';
  };

  typeLat = (event: Event) =>
    (this.lat = (event.target as HTMLInputElement).value);
  typeLng = (event: Event) =>
    (this.lng = (event.target as HTMLInputElement).value);

  submit = (event: Event) => {
    event.preventDefault();
    const lat = this.lat.trim() === '' ? NaN : Number(this.lat);
    const lng = this.lng.trim() === '' ? NaN : Number(this.lng);
    if (!(Math.abs(lat) <= 85)) {
      this.error = 'Latitude must be a number from -85 to 85.';
    } else if (!(Math.abs(lng) <= 180)) {
      this.error = 'Longitude must be a number from -180 to 180.';
    } else if (!covered(patch(lat, lng))) {
      this.error =
        'Not covered by the bundled elevation data: try latitude 35.22 to 35.41, longitude 139.48 to 139.86.';
    } else {
      this.error = '';
      this.region = 'custom';
      this.surface = patch(lat, lng);
    }
  };

  <template>
    <div class="w-full flex flex-col gap-2">
      <h3 class="text-xs uppercase tracking-widest text-base-content/60">
        Regions · Overlays placed by latitude and longitude
      </h3>
      <div class="flex flex-wrap items-end gap-4">
        <fieldset class="fieldset">
          <label class="fieldset-legend" for="topo-region">Region</label>
          <select
            id="topo-region"
            class="select"
            {{on "change" this.pickRegion}}
          >
            {{#each REGIONS as |r|}}
              <option
                value={{r.id}}
                selected={{this.is r.id}}
              >{{r.name}}</option>
            {{/each}}
            <option value="custom" selected={{this.is "custom"}} disabled>CUSTOM
              COORDINATES</option>
          </select>
        </fieldset>
        <fieldset class="fieldset">
          <legend class="fieldset-legend">Overlays</legend>
          <div class="flex flex-wrap gap-3">
            {{#each OVERLAYS as |o|}}
              <label class="label">
                <input
                  type="checkbox"
                  class="checkbox"
                  checked={{this.shown o.id}}
                  {{on "change" (fn this.toggle o.id)}}
                />
                {{o.label}}
              </label>
            {{/each}}
          </div>
        </fieldset>
        <fieldset class="fieldset">
          <legend class="fieldset-legend">Layers</legend>
          <div class="flex flex-wrap gap-3">
            {{#each LAYERS as |l|}}
              <label class="label">
                <input
                  type="checkbox"
                  class="checkbox"
                  checked={{this.shown l.id}}
                  {{on "change" (fn this.toggle l.id)}}
                />
                {{l.label}}
              </label>
            {{/each}}
          </div>
        </fieldset>
      </div>
      <form
        class="flex flex-wrap items-end gap-2"
        novalidate
        {{on "submit" this.submit}}
      >
        <fieldset class="fieldset">
          <label class="fieldset-legend" for="topo-lat">Latitude</label>
          <input
            id="topo-lat"
            class="input w-36"
            inputmode="decimal"
            autocomplete="off"
            value={{this.lat}}
            {{on "input" this.typeLat}}
          />
        </fieldset>
        <fieldset class="fieldset">
          <label class="fieldset-legend" for="topo-lng">Longitude</label>
          <input
            id="topo-lng"
            class="input w-36"
            inputmode="decimal"
            autocomplete="off"
            value={{this.lng}}
            {{on "input" this.typeLng}}
          />
        </fieldset>
        <button type="submit" class="btn my-1">Recentre</button>
      </form>
      {{#if this.error}}
        <div class="alert alert-error" role="alert">{{this.error}}</div>
      {{/if}}
      <EvaTopoMap
        @ariaLabel="Region map"
        @surface={{this.surface}}
        @markers={{this.markers}}
        @spikes={{this.spikes}}
        @zones={{this.zones}}
        @layers={{this.layers}}
        @showMarkers={{this.shown "markers"}}
        @showZones={{this.shown "zones"}}
        @height={{420}}
        @telemetry={{true}}
        @elevationRuler={{true}}
      />
    </div>
  </template>
}
