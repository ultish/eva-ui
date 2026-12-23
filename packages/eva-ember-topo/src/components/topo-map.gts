import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { htmlSafe } from '@ember/template';
import { isDestroying, registerDestructor } from '@ember/destroyable';
import type { TemplateOnlyComponent } from '@ember/component/template-only';
import Modifier from 'ember-modifier';
import { modifier } from 'ember-modifier';
import {
  MAX_SPIKES,
  asyncElevation,
  formatLatLng,
  geoProjection,
  planePosition,
  resolveLoadedSurface,
  planeHalfDims,
  resolveSyncSurface,
  resolveZones,
  stackLayers,
  type EvaTopoHeader,
  type EvaTopoLayer,
  type EvaTopoMarker,
  type EvaTopoReadout,
  type EvaTopoSpike,
  type EvaTopoZone,
  type LoadedElevation,
  type NormalizedSpike,
  type TopoSurface,
  type TopoSurfaceMeta,
  type TopoTone,
  type TopoViewPreset,
} from '../topo-map-core.ts';
import { TopoEngine, type EngineHost, type EngineScene } from '../topo-map-engine.ts';

export interface EvaTopoMapSignature {
  /** The map region. */
  Element: HTMLDivElement;
  Args: {
    /** The base terrain. See the surface types; only image surfaces need files served by the app. */
    surface: TopoSurface;
    /** Overrides the [min, max] elevation of the surface. */
    elevationRange?: [number, number];
    /** Elevation unit in labels. Default `M`. */
    unit?: string;
    /** Mesh vertices per side. Default 196. */
    resolution?: number;
    /** Number of contour lines. Default 22. */
    contourLevels?: number;
    /** Elevation between contour lines, instead of `@contourLevels`. */
    step?: number;
    /** Vertical exaggeration. Default 1. */
    relief?: number;
    /** Elevation below which the terrain is water. */
    waterLevel?: number;
    /** Up to 6 spires raised from the terrain. */
    spikes?: EvaTopoSpike[];
    /** Labelled points on the terrain. */
    markers?: EvaTopoMarker[];
    /** Default true. */
    showMarkers?: boolean;
    /** Up to 8 polygon, circle or radial zones draped on the terrain, in plane space [-1..1] */
    zones?: EvaTopoZone[];
    /** Spatial data planes stacked above the terrain, bottom first; `visible: false` hides one */
    layers?: EvaTopoLayer[];
    /** Least vertical spacing between layers, in world units (default 1.45) */
    layerGap?: number;
    /** Draws the zones and their labels (default true) */
    showZones?: boolean;
    /** Shows the zone labels and the layer legend (default true) */
    showLabels?: boolean;
    /** When a marker shows its callout: `hover` (default), `click` or false. */
    tooltip?: 'hover' | 'click' | false;
    /** Controlled pinned marker. */
    selectedMarkerId?: string | null;
    /** Initially pinned marker when uncontrolled. */
    defaultSelectedMarkerId?: string | null;
    /** Called when a marker is pinned or released. */
    onSelectMarker?: (id: string | null) => void;
    /** Perimeter frame and edge ticks. Default false. */
    frame?: boolean;
    /** Called with each resolved surface: after its images load, or at once for local data */
    onSurfaceLoad?: (meta: TopoSurfaceMeta) => void;
    /** Called when a geo, tiles or heightmap surface cannot be loaded */
    onSurfaceError?: (error: Error) => void;
    /** Controlled camera view: `3d`, `top`, `low` or `stack`. */
    view?: TopoViewPreset;
    /** Initial view when uncontrolled. Default `3d`. */
    defaultView?: TopoViewPreset;
    /** Called when a view button is pressed. */
    onViewChange?: (view: TopoViewPreset) => void;
    /** Camera yaw in degrees. Default 22. */
    yaw?: number;
    /** Camera pitch in degrees, overriding the view preset. */
    pitch?: number;
    /** Turntable: true for 4 degrees a second, or a speed. */
    autoRotate?: boolean | number;
    /** Orbit, pan, zoom and marker picking. Default true. */
    interactive?: boolean;
    /** Title strip above the map; false or omitted for none. */
    header?: false | (Omit<EvaTopoHeader, 'title' | 'jp' | 'subtitle' | 'badge'> & {
      title?: string; jp?: string; subtitle?: string; badge?: string;
    });
    /** View and zoom buttons. Default true. */
    controls?: boolean;
    /** Elevation scale at the right edge. Default false. */
    elevationRuler?: boolean;
    /** Small labelled bars at the bottom left. */
    readouts?: EvaTopoReadout[];
    /** Camera azimuth and elevation line. Default false. */
    telemetry?: boolean;
    /** Text under the map. */
    footer?: string;
    /** Shows the fullscreen dialog button in the map chrome (default true) */
    fullscreen?: boolean;
    /** Height in px or a CSS length. Default 520. */
    height?: number | string;
    /** Accessible name of the map. */
    ariaLabel?: string;
  };
  Blocks: {
    /** Extra controls under the map, in the fullscreen dialog only */
    fullscreenFooter: [];
  };
}

interface Live {
  scene: EngineScene;
  view: TopoViewPreset;
  pinned: string | null;
}

/** Creates the engine once, then hands it each new scene; destroys it with the element. */
class TopoStage extends Modifier<{
  Element: HTMLElement;
  Args: { Named: { host: (el: HTMLElement) => EngineHost; live: Live; ready: (e: TopoEngine) => void } };
}> {
  engine: TopoEngine | null = null;
  last: Live | null = null;

  modify(element: HTMLElement, _: [], { host, live, ready }: { host: (el: HTMLElement) => EngineHost; live: Live; ready: (e: TopoEngine) => void }) {
    if (!this.engine) {
      this.engine = new TopoEngine(host(element), live.scene, live.view);
      registerDestructor(this, () => this.engine?.destroy());
      ready(this.engine);
    } else if (this.last && this.last.scene !== live.scene) {
      this.engine.update(live.scene, live.view);
    } else if (this.last && this.last.view !== live.view) {
      this.engine.setView(live.view);
    } else if (this.last && this.last.pinned !== live.pinned) {
      this.engine.refreshMarkers();
    }
    this.last = live;
  }
}

const VIEWS: { id: TopoViewPreset; label: string }[] = [
  { id: '3d', label: '3D' },
  { id: 'top', label: 'TOP' },
  { id: 'low', label: 'LOW' },
];

const STACK_VIEW: { id: TopoViewPreset; label: string } = { id: 'stack', label: 'STACK' };

const signed = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}`;

const ExpandIcon = <template>
  <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M2 5.5V2H5.5M8.5 2H12V5.5M12 8.5V12H8.5M5.5 12H2V8.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" />
  </svg>
</template>;

const CollapseIcon = <template>
  <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M5.5 2V5.5H2M12 5.5H8.5V2M8.5 12V8.5H12M2 8.5H5.5V12" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" />
  </svg>
</template>;

/** The map itself, rendered either inline or in the fullscreen dialog. */
const MapSurface: TemplateOnlyComponent<{
  Element: HTMLDivElement;
  Args: { map: EvaTopoMap };
  Blocks: { footer: [] };
}> = <template>
    <div
      class="eu-tm {{if @map.isFullscreen "eu-tm--fs"}}"
      data-interactive={{if @map.interactive ""}}
      role="region"
      aria-label={{if @map.args.ariaLabel @map.args.ariaLabel "3D topographic elevation map"}}
      {{@map.load @map.source.key @map.surface}}
      ...attributes
    >
      {{#if @map.header}}
        <div class="eu-tm-head">
          <div class="eu-tm-title-wrap">
            {{#if @map.header.jp}}<span class="eu-tm-jp">{{@map.header.jp}}</span>{{/if}}
            <div class="eu-tm-title-stack">
              {{#if @map.header.title}}<span class="eu-tm-title">{{@map.header.title}}</span>{{/if}}
              {{#if @map.header.subtitle}}<span class="eu-tm-sub">{{@map.header.subtitle}}</span>{{/if}}
            </div>
          </div>
          <div class="eu-tm-head-right">
            {{#if @map.controls}}
              <div class="eu-tm-views" role="group" aria-label="Camera angle">
                {{#each @map.views as |v|}}
                  <button
                    type="button"
                    class="eu-tm-view-btn"
                    aria-pressed={{if (@map.isView v.id) "true" "false"}}
                    {{on "click" (fn @map.pickView v.id)}}
                  >{{v.label}}</button>
                {{/each}}
              </div>
              {{#if @map.interactive}}
                <div class="eu-tm-views" role="group" aria-label="Zoom">
                  <button type="button" class="eu-tm-view-btn" aria-label="Zoom out" title="Zoom out (Ctrl+scroll)" style="padding: 6px 8px" {{on "click" @map.zoomOut}}>−</button>
                  <button type="button" class="eu-tm-view-btn" aria-label="Zoom in" title="Zoom in (Ctrl+scroll)" style="padding: 6px 8px" {{on "click" @map.zoomIn}}>+</button>
                </div>
              {{/if}}
            {{/if}}
            {{#if @map.header.badge}}
              <span class="eu-tm-badge" data-bloom="box text" data-tone={{if @map.header.badgeTone @map.header.badgeTone "red"}}>{{@map.header.badge}}</span>
            {{/if}}
            {{#if @map.fullscreen}}
              {{#if @map.isFullscreen}}
                <button type="button" class="eu-tm-fs-btn" aria-label="Exit fullscreen" title="Exit fullscreen (Esc)" {{on "click" @map.exit}}><CollapseIcon /></button>
              {{else}}
                <button type="button" class="eu-tm-fs-btn" aria-label="Open fullscreen" title="Open fullscreen" {{@map.opener}} {{on "click" @map.openFullscreen}}><ExpandIcon /></button>
              {{/if}}
            {{/if}}
          </div>
        </div>
      {{/if}}

      {{! template-lint-disable no-pointer-down-event-binding }}
      <div
        class="eu-tm-stage"
        style={{unless @map.isFullscreen @map.height}}
        {{@map.stageMod host=@map.makeHost live=@map.live ready=@map.ready}}
        {{on "pointerdown" @map.onPointerDown}}
        {{on "pointermove" @map.onPointerMove}}
        {{on "pointerup" @map.onPointerUp}}
        {{on "pointercancel" @map.onPointerUp}}
        {{on "contextmenu" @map.noMenu}}
      >
        {{#if @map.webglFailed}}
          <div class="eu-tm-fallback">WEBGL UNAVAILABLE</div>
        {{else}}
          <canvas class="eu-tm-canvas" data-bloom aria-hidden="true"></canvas>
        {{/if}}

        {{#if @map.header}}{{else}}
          {{#if @map.hasTopRight}}
            <div class="eu-tm-floating-views" role="group" aria-label="Viewport controls">
              {{#if @map.controls}}
              {{#each @map.views as |v|}}
                <button
                  type="button"
                  class="eu-tm-view-btn"
                  aria-pressed={{if (@map.isView v.id) "true" "false"}}
                  {{on "click" (fn @map.pickView v.id)}}
                >{{v.label}}</button>
              {{/each}}
              {{#if @map.interactive}}
                <button type="button" class="eu-tm-view-btn" aria-label="Zoom out" title="Zoom out (Ctrl+scroll)" style="padding: 6px 8px" {{on "click" @map.zoomOut}}>−</button>
                <button type="button" class="eu-tm-view-btn" aria-label="Zoom in" title="Zoom in (Ctrl+scroll)" style="padding: 6px 8px" {{on "click" @map.zoomIn}}>+</button>
              {{/if}}
              {{/if}}
              {{#if @map.fullscreen}}
              {{#if @map.isFullscreen}}
                <button type="button" class="eu-tm-fs-btn" aria-label="Exit fullscreen" title="Exit fullscreen (Esc)" {{on "click" @map.exit}}><CollapseIcon /></button>
              {{else}}
                <button type="button" class="eu-tm-fs-btn" aria-label="Open fullscreen" title="Open fullscreen" {{@map.opener}} {{on "click" @map.openFullscreen}}><ExpandIcon /></button>
              {{/if}}
            {{/if}}
            </div>
          {{/if}}
        {{/if}}

        <div class="eu-tm-hud" data-has-top-right={{if @map.hasTopRight ""}}>
          <svg class="eu-tm-leader-svg" aria-hidden="true">
            <path class="eu-tm-leader-path" data-tone={{@map.displayedTone}} style="opacity: 0"></path>
          </svg>

          {{#if @map.showLabels}}
            {{#each @map.zones key="key" as |z|}}
              {{#if z.label}}
                <span
                  class="eu-tm-route-tag"
                  data-tone={{if z.tone z.tone "red"}}
                  style="opacity: 0"
                  {{@map.zoneLabel z.key z.color}}
                >{{z.label}}</span>
              {{/if}}
            {{/each}}
          {{/if}}

          {{#if @map.legend.length}}
            <div class="eu-tm-layer-legend" role="group" aria-label="Active layers">
              {{#each @map.legend key="id" as |l|}}
                <div class="eu-tm-layer-item" data-tone={{l.tone}}>
                  <span class="eu-tm-layer-swatch" style={{l.swatch}} aria-hidden="true"></span>
                  <span>{{l.label}}</span>
                </div>
              {{/each}}
            </div>
          {{/if}}

          {{#if @map.showMarkers}}
            {{#each @map.markers key="id" as |m|}}
              <button
                type="button"
                class="eu-tm-hotspot"
                data-locked={{if (@map.isPinned m.id) ""}}
                data-hover={{if (@map.isHover m.id) ""}}
                data-tone={{@map.tone m.tone}}
                aria-pressed={{if (@map.isPinned m.id) "true" "false"}}
                aria-label={{@map.label m}}
                {{@map.hotspot m.id}}
                {{on "pointerenter" (fn @map.enter m.id)}}
                {{on "pointerleave" (fn @map.leave m.id)}}
                {{on "focus" (fn @map.enter m.id)}}
                {{on "blur" (fn @map.blurred m.id)}}
                {{on "click" (fn @map.toggle m.id)}}
              >{{#if (@map.isActive m.id)}}<span class="eu-tm-brackets" aria-hidden="true"></span>{{/if}}</button>
            {{/each}}
          {{/if}}

          <div
            class="eu-tm-callout"
            data-tone={{@map.displayedTone}}
            data-pinned={{if @map.displayedPinned ""}}
            role="status"
            aria-live="polite"
            style="opacity: 0"
          >
            {{#if @map.displayed}}
              <div class="eu-tm-callout-head">
                <span class="eu-tm-callout-name">{{@map.displayed.label}}</span>
                {{#if @map.displayedPinned}}<span class="eu-tm-callout-tag">PINNED</span>{{/if}}
              </div>
              <div class="eu-tm-callout-meta">{{@map.metaLine}}</div>
              {{#if @map.displayed.detail}}<div class="eu-tm-callout-detail">{{@map.displayed.detail}}</div>{{/if}}
            {{/if}}
          </div>

          {{#if @map.args.elevationRuler}}
            <div class="eu-tm-ruler" aria-hidden="true">
              {{#each @map.rulerTicks as |t|}}
                <div class="eu-tm-ruler-tick"><span class="eu-tm-ruler-bar"></span><span class="eu-tm-ruler-val">{{t}}</span></div>
              {{/each}}
            </div>
          {{/if}}

          {{#if @map.args.readouts.length}}
            <div class="eu-tm-readouts">
              {{#each @map.args.readouts as |r|}}
                <div class="eu-tm-readout-row" data-tone={{r.tone}}>
                  <span class="eu-tm-readout-k">{{r.label}}</span>
                  <span class="eu-tm-readout-v">{{r.value}}</span>
                  {{#if (@map.isSet r.progress)}}
                    <span class="eu-tm-readout-bar" aria-hidden="true"><i style={{@map.pct r.progress}}></i></span>
                  {{/if}}
                </div>
              {{/each}}
            </div>
          {{/if}}

          {{#if @map.args.telemetry}}
            <div class="eu-tm-telemetry">
              <span>AZM 022° · ELV 38°</span>
              {{#if @map.geoCoords}}<span> · {{@map.geoCoords}}</span>{{/if}}
              {{#if (@map.isLoad "loading")}}<span> · LOADING…</span>{{/if}}
              {{#if (@map.isLoad "error")}}<span> · ELEVATION UNAVAILABLE</span>{{/if}}
              {{#if (@map.isLoad "idle")}}
                {{#if @map.layerCount}}<span> · {{@map.layerCount}} LAYERS</span>{{/if}}
              {{/if}}
            </div>
          {{else if (@map.isLoad "loading")}}
            <div class="eu-tm-telemetry">LOADING ELEVATION…</div>
          {{else if (@map.isLoad "error")}}
            <div class="eu-tm-telemetry">ELEVATION UNAVAILABLE</div>
          {{/if}}
        </div>
      </div>

      {{#if @map.args.footer}}<div class="eu-tm-foot">{{@map.args.footer}}</div>{{/if}}
      {{#if @map.isFullscreen}}
        {{#if (has-block "footer")}}<div class="eu-tm-fs-footer">{{yield to="footer"}}</div>{{/if}}
      {{/if}}
    </div>
</template>;

export default class EvaTopoMap extends Component<EvaTopoMapSignature> {
  @tracked private internalView: TopoViewPreset = this.args.defaultView ?? '3d';
  @tracked private internalSelected: string | null | undefined = this.args.defaultSelectedMarkerId;
  @tracked private hovered: string | null = null;
  @tracked webglFailed = false;
  @tracked isFullscreen = false;
  private refocus = false;
  private closing = false;

  /** The last finished image load, and the key of the surface it was for. */
  @tracked private loaded: (LoadedElevation & { key: string }) | null = null;
  @tracked private failedKey: string | null = null;

  private requestedKey: string | null = null;
  private request = 0;
  private reported: unknown = null;
  private engine: TopoEngine | null = null;
  private buttons = new Map<string, HTMLElement>();
  private zoneLabels = new Map<string, HTMLElement>();

  get activeView(): TopoViewPreset {
    return this.args.view ?? this.internalView;
  }
  get interactive() {
    return this.args.interactive ?? true;
  }
  get controls() {
    return this.args.controls ?? true;
  }
  get header() {
    return this.args.header ?? false;
  }
  get fullscreen() {
    return this.args.fullscreen ?? true;
  }
  /** True when the floating buttons sit over the top-right corner. */
  get hasTopRight() {
    return this.header === false && (this.controls || this.fullscreen);
  }
  get showMarkers() {
    return this.args.showMarkers ?? true;
  }
  get showLabels() {
    return this.args.showLabels ?? true;
  }
  get tooltip() {
    return this.args.tooltip ?? 'hover';
  }
  get unit() {
    return this.args.unit ?? 'M';
  }
  get height() {
    const h = this.args.height ?? 520;
    return htmlSafe(`height: ${typeof h === 'number' ? `${h}px` : h}`);
  }
  /** Holds the inline map's place while it is in the dialog. */
  get placeholder() {
    const h = this.args.height ?? 520;
    return htmlSafe(`height: ${typeof h === 'number' ? `${h + (this.header ? 56 : 0)}px` : h}`);
  }
  get dialogLabel() {
    return (this.header && this.header.title) || this.args.ariaLabel || '3D topographic elevation map';
  }
  get views() {
    return this.stack.layers.length ? [...VIEWS, STACK_VIEW] : VIEWS;
  }

  @cached get stack() {
    return stackLayers(this.surface, this.args.relief ?? 1, this.spikes, this.args.layers ?? [], this.args.layerGap ?? 1.45);
  }

  /** The labelled layers, top of the stack first. */
  get legend() {
    if (!this.showLabels) return [];
    return this.stack.layers
      .map(({ layer }) => layer)
      .filter((l) => l.label)
      .map((l) => ({
        id: l.id,
        label: l.label,
        tone: l.tone ?? (l.kind === 'heatmap' ? 'amber' : 'mint'),
        swatch: l.color ? htmlSafe(`background: ${l.color}`) : undefined,
      }))
      .reverse();
  }

  /** The base surface counts as one. */
  get layerCount() {
    return this.stack.layers.length ? this.stack.layers.length + 1 : 0;
  }

  @cached get source() {
    return asyncElevation(this.args.surface);
  }
  get loadState() {
    const key = this.source?.key;
    if (key === undefined || this.loaded?.key === key) return 'idle';
    return this.failedKey === key ? 'error' : 'loading';
  }
  get geoCoords() {
    const s = this.args.surface;
    return typeof s === 'object' && 'type' in s && s.type === 'geo' ? formatLatLng(s.lat, s.lng) : null;
  }

  /** Starts the load a new surface needs. Only the latest request may land or call back. */
  load = modifier((_: HTMLElement, [key, surface]: [string | undefined, unknown]) => {
    const wanted = key ?? null;
    const changed = wanted !== this.requestedKey;
    if (changed) {
      this.requestedKey = wanted;
      this.request++;
    }
    const request = this.request;
    const current = () => request === this.request && !isDestroying(this);
    // Deferred, so that what is read and written here is not tracked by this modifier.
    queueMicrotask(() => {
      if (!current()) return;
      const source = this.source;
      if (!source) {
        if (this.reported === surface) return;
        this.reported = surface;
        const [min, max] = this.surface.range;
        this.args.onSurfaceLoad?.({ min, max, width: 128, height: 128 });
        return;
      }
      this.reported = null;
      if (!changed) return;
      this.loaded = null;
      this.failedKey = null;
      source.load().then(
        ({ data, range, aspect }) => {
          if (!current()) return;
          this.loaded = { key: source.key, data, range, aspect };
          this.args.onSurfaceLoad?.({ min: range[0], max: range[1], width: data[0]?.length ?? 0, height: data.length });
        },
        (error: unknown) => {
          if (!current()) return;
          this.failedKey = source.key;
          this.args.onSurfaceError?.(error instanceof Error ? error : new Error(String(error)));
        },
      );
    });
  });

  @cached get surface() {
    const { surface, elevationRange } = this.args;
    // A flat datum has no terrain to measure, so its range comes from the marker altitudes.
    if (surface === 'flat' && !elevationRange) {
      const maxAlt = this.markers.reduce((max, m) => Math.max(max, m.altitude ?? 0), 0);
      const top = maxAlt > 0 ? Math.max(100, Math.ceil((maxAlt * 1.4) / 50) * 50) : 500;
      return resolveSyncSurface(surface, [0, top]);
    }
    if (this.loaded && this.loaded.key === this.source?.key) {
      return resolveLoadedSurface(surface, this.loaded, elevationRange);
    }
    return resolveSyncSurface(surface, elevationRange);
  }
  get elevSpan() {
    const [min, max] = this.surface.range;
    return Math.max(1, max - min);
  }
  get elevMax() {
    return this.surface.range[1];
  }

  @cached get projection() {
    return geoProjection(this.args.surface);
  }

  @cached get markers() {
    return (this.args.markers ?? []).map((m) => {
      const [px, pz] = planePosition(m, this.projection);
      return { ...m, px, pz };
    });
  }

  get pinnedId(): string | null {
    if (!this.showMarkers) return null;
    if (this.args.selectedMarkerId !== undefined) return this.args.selectedMarkerId;
    if (this.internalSelected === null) return null;
    if (this.internalSelected && this.markers.some((m) => m.id === this.internalSelected)) return this.internalSelected;
    return this.markers.find((m) => m.locked)?.id ?? null;
  }

  get displayedId(): string | null {
    if (!this.showMarkers || this.tooltip === false) return null;
    if (this.tooltip === 'hover' && this.hovered && this.markers.some((m) => m.id === this.hovered)) return this.hovered;
    return this.pinnedId;
  }

  get displayed() {
    return this.markers.find((m) => m.id === this.displayedId) ?? null;
  }
  get displayedPinned() {
    return Boolean(this.displayed && this.displayed.id === this.pinnedId);
  }

  get metaLine() {
    const m = this.displayed;
    if (!m) return '';
    if (this.projection && m.lat !== undefined && m.lng !== undefined) {
      const total = Math.round(this.surface.valueAt(m.px, m.pz)) + Math.round(m.altitude ?? 0);
      return `${formatLatLng(m.lat, m.lng)} · ${total.toLocaleString('en-US')}${this.unit}`;
    }
    const grid = `${signed(m.px)}, ${signed(m.pz)}`;
    const alt = Math.round(m.altitude ?? 0);
    if (this.surface.isFlat) return `GRID ${grid} · ALT ${alt >= 0 ? '+' : ''}${alt}${this.unit}`;
    const val = Math.round(this.surface.valueAt(m.px, m.pz)).toLocaleString('en-US');
    return `GRID ${grid} · VAL ${val}${this.unit}`;
  }

  @cached get rulerTicks() {
    return Array.from({ length: 5 }, (_, i) => {
      const val = Math.round(this.elevMax - (i / 4) * this.elevSpan);
      return `${val > 0 ? '+' : ''}${val.toLocaleString('en-US')}${this.unit}`;
    });
  }

  @cached get spikes(): NormalizedSpike[] {
    const [halfW, halfD] = planeHalfDims(this.surface.aspect);
    return (this.args.spikes ?? []).slice(0, MAX_SPIKES).map((sp) => {
      const [px, pz] = planePosition(sp, this.projection);
      return {
      wx: px * halfW,
      wz: pz * halfD,
      amplitude: sp.amplitude ?? 1.35,
      radiusWorld: (sp.radius ?? 0.24) * Math.min(halfW, halfD),
      sharpness: sp.sharpness ?? 0.78,
      harmonics: sp.harmonics !== false ? 1 : 0,
      gauge: sp.gauge !== false,
      label: sp.label,
      tone: (sp.tone ?? 'red') as TopoTone,
      };
    });
  }

  @cached get zones() {
    return (this.args.showZones ?? true) ? resolveZones(this.args.zones ?? [], this.args.surface) : [];
  }

  @cached get scene(): EngineScene {
    const [halfW, halfD] = planeHalfDims(this.surface.aspect);
    const [min] = this.surface.range;
    const step = this.args.step;
    const levels = step !== undefined && step > 0 ? this.elevSpan / step : (this.args.contourLevels ?? 22);
    const water = this.args.waterLevel;
    return {
      surface: this.surface,
      halfW,
      halfD,
      relief: this.args.relief ?? 1,
      resolution: this.args.resolution ?? 196,
      contourLevels: Math.max(4, Math.min(64, levels)),
      waterLevel:
        water === undefined || this.surface.isFlat
          ? -1
          : Math.max(0.002, Math.min(0.95, (water - min) / this.elevSpan)),
      elevSpan: this.elevSpan,
      frame: this.args.frame ?? false,
      spikes: this.spikes,
      markers: this.markers,
      showMarkers: this.showMarkers,
      zones: this.zones,
      stack: this.stack,
      autoRotate: this.args.autoRotate ?? false,
      yaw: this.args.yaw ?? 22,
      pitch: this.args.pitch,
    };
  }

  get live(): Live {
    return { scene: this.scene, view: this.activeView, pinned: this.pinnedId };
  }

  makeHost = (stage: HTMLElement): EngineHost => {
    return {
      stage,
      canvas: stage.querySelector('canvas')!,
      telemetry: () => stage.querySelector<HTMLElement>('.eu-tm-telemetry span'),
      callout: () => stage.querySelector<HTMLElement>('.eu-tm-callout'),
      leader: () => stage.querySelector<SVGPathElement>('.eu-tm-leader-path'),
      markerButtons: () => this.buttons,
      zoneLabels: () => this.zoneLabels,
      tipId: () => this.displayedId,
      pinnedId: () => this.pinnedId,
      hasTopRight: () => this.hasTopRight,
      interactive: () => this.interactive,
      hasRuler: () => Boolean(this.args.elevationRuler),
      onBackgroundClick: () => this.select(null),
    };
  };

  ready = (engine: TopoEngine) => {
    this.engine = engine;
    if (engine.failed) queueMicrotask(() => (this.webglFailed = true));
    registerDestructor(this, () => (this.engine = null));
  };

  stageMod = TopoStage;
  hotspot = modifier((el: HTMLElement, [id]: [string]) => {
    this.buttons.set(id, el);
    this.engine?.markDirty();
    // The map is rebuilt on entering and leaving fullscreen, so only remove our own entry.
    return () => this.buttons.get(id) === el && this.buttons.delete(id);
  });

  /** The engine writes opacity and transform on the label, so its colour is set here, not in a style attribute. */
  zoneLabel = modifier((el: HTMLElement, [key, color]: [string, string | undefined]) => {
    el.style.color = color ?? '';
    this.zoneLabels.set(key, el);
    this.engine?.markDirty();
    return () => this.zoneLabels.get(key) === el && this.zoneLabels.delete(key);
  });

  pickView = (view: TopoViewPreset) => {
    if (this.args.view === undefined) this.internalView = view;
    this.args.onViewChange?.(view);
  };

  select = (id: string | null) => {
    if (this.args.selectedMarkerId === undefined) this.internalSelected = id;
    this.args.onSelectMarker?.(id);
  };

  openFullscreen = () => {
    this.hovered = null;
    this.isFullscreen = true;
  };

  /** Fades the dialog out, then puts the map back inline. */
  exitFullscreen = async (dialog: HTMLDialogElement) => {
    if (this.closing) return;
    this.closing = true;
    dialog.setAttribute('data-ending-style', '');
    await Promise.allSettled(dialog.getAnimations().map((a) => a.finished));
    this.closing = false;
    if (isDestroying(this)) return;
    this.hovered = null;
    this.refocus = true;
    this.isFullscreen = false;
  };

  exit = (e: Event) => {
    void this.exitFullscreen((e.currentTarget as HTMLElement).closest('dialog')!);
  };

  modal = modifier((dialog: HTMLDialogElement) => {
    dialog.setAttribute('data-starting-style', '');
    dialog.showModal();
    // Read a style so the starting one is committed before it transitions away.
    void getComputedStyle(dialog).opacity;
    dialog.removeAttribute('data-starting-style');
  });

  /** Escape goes through `exitFullscreen`, so the dialog can fade. */
  escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    void this.exitFullscreen(e.currentTarget as HTMLDialogElement);
  };

  /** Closed by the browser rather than by us. */
  closed = () => {
    this.refocus = true;
    this.isFullscreen = false;
  };

  /** The button that opened the dialog was replaced, so focus its successor. */
  opener = modifier((button: HTMLElement) => {
    if (!this.refocus) return;
    this.refocus = false;
    queueMicrotask(() => button.focus());
  });

  zoomIn = () => this.engine?.zoom(0.82);
  zoomOut = () => this.engine?.zoom(1.22);

  onPointerDown = (e: PointerEvent) => {
    if (!this.interactive || !this.engine) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (e.button !== 0 && e.button !== 2) return;
    this.engine.pointerDown(e);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  onPointerMove = (e: PointerEvent) => {
    if (this.interactive) this.engine?.pointerMove(e);
  };
  onPointerUp = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement;
    const click = this.engine?.pointerUp() ?? false;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    if (click && e.button === 0 && this.pinnedId) this.select(null);
  };
  noMenu = (e: Event) => {
    if (this.interactive) e.preventDefault();
  };

  enter = (id: string) => {
    if (this.tooltip === 'hover') this.hovered = id;
    this.engine?.markDirty();
  };
  leave = (id: string) => {
    if (this.tooltip === 'hover' && this.hovered === id) this.hovered = null;
    this.engine?.markDirty();
  };
  /** Removing or moving a focused button blurs it in the middle of a render,
      where tracked state cannot be written, so wait for the render to end. */
  blurred = (id: string) => {
    queueMicrotask(() => {
      if (!isDestroying(this)) this.leave(id);
    });
  };
  toggle = (id: string, e: Event) => {
    e.stopPropagation();
    if (this.tooltip !== false) this.select(this.pinnedId === id ? null : id);
  };

  isSet = (n: number | undefined) => n !== undefined;
  isPinned = (id: string) => id === this.pinnedId;
  isActive = (id: string) => id === this.displayedId;
  isHover = (id: string) => id === this.displayedId && id !== this.pinnedId;
  isView = (id: string) => id === this.activeView;
  isLoad = (state: string) => state === this.loadState;
  pct = (n: number) => htmlSafe(`width: ${Math.max(0, Math.min(100, n * 100))}%`);
  label = (m: { label: string; px: number; pz: number }) =>
    `${m.label}, coordinates ${m.px.toFixed(2)}, ${m.pz.toFixed(2)}`;
  tone = (t?: string) => t ?? 'amber';
  get displayedTone() {
    return this.displayed?.tone ?? 'red';
  }


  <template>
    {{#if this.isFullscreen}}
      <div class="eu-tm-placeholder" style={{this.placeholder}} aria-hidden="true"></div>
      <dialog
        class="eu-tm-fs-dialog"
        aria-label={{this.dialogLabel}}
        data-bloom-cover
        {{this.modal}}
        {{on "keydown" this.escape}}
        {{on "close" this.closed}}
      >
        {{#if (has-block "fullscreenFooter")}}
          <MapSurface @map={{this}} ...attributes>
            <:footer>{{yield to="fullscreenFooter"}}</:footer>
          </MapSurface>
        {{else}}
          <MapSurface @map={{this}} ...attributes />
        {{/if}}
      </dialog>
    {{else}}
      <MapSurface @map={{this}} ...attributes />
    {{/if}}
  </template>
}
