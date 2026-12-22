import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { htmlSafe } from '@ember/template';
import { isDestroying, registerDestructor } from '@ember/destroyable';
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
  Element: HTMLDivElement;
  Args: {
    surface: TopoSurface;
    elevationRange?: [number, number];
    unit?: string;
    resolution?: number;
    contourLevels?: number;
    step?: number;
    relief?: number;
    waterLevel?: number;
    spikes?: EvaTopoSpike[];
    markers?: EvaTopoMarker[];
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
    tooltip?: 'hover' | 'click' | false;
    selectedMarkerId?: string | null;
    defaultSelectedMarkerId?: string | null;
    onSelectMarker?: (id: string | null) => void;
    frame?: boolean;
    /** Called with each resolved surface: after its images load, or at once for local data */
    onSurfaceLoad?: (meta: TopoSurfaceMeta) => void;
    /** Called when a geo, tiles or heightmap surface cannot be loaded */
    onSurfaceError?: (error: Error) => void;
    view?: TopoViewPreset;
    defaultView?: TopoViewPreset;
    onViewChange?: (view: TopoViewPreset) => void;
    yaw?: number;
    pitch?: number;
    autoRotate?: boolean | number;
    interactive?: boolean;
    header?: false | (Omit<EvaTopoHeader, 'title' | 'jp' | 'subtitle' | 'badge'> & {
      title?: string; jp?: string; subtitle?: string; badge?: string;
    });
    controls?: boolean;
    elevationRuler?: boolean;
    readouts?: EvaTopoReadout[];
    telemetry?: boolean;
    footer?: string;
    height?: number | string;
    ariaLabel?: string;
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

export default class EvaTopoMap extends Component<EvaTopoMapSignature> {
  @tracked private internalView: TopoViewPreset = this.args.defaultView ?? '3d';
  @tracked private internalSelected: string | null | undefined = this.args.defaultSelectedMarkerId;
  @tracked private hovered: string | null = null;
  @tracked private webglFailed = false;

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
  /** True when the floating buttons sit over the top-right corner. */
  get hasTopRight() {
    return this.header === false && this.controls;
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
    return () => this.buttons.delete(id);
  });

  /** The engine writes opacity and transform on the label, so its colour is set here, not in a style attribute. */
  zoneLabel = modifier((el: HTMLElement, [key, color]: [string, string | undefined]) => {
    el.style.color = color ?? '';
    this.zoneLabels.set(key, el);
    this.engine?.markDirty();
    return () => this.zoneLabels.delete(key);
  });

  pickView = (view: TopoViewPreset) => {
    if (this.args.view === undefined) this.internalView = view;
    this.args.onViewChange?.(view);
  };

  select = (id: string | null) => {
    if (this.args.selectedMarkerId === undefined) this.internalSelected = id;
    this.args.onSelectMarker?.(id);
  };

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
    <div
      class="eu-tm"
      data-interactive={{if this.interactive ""}}
      role="region"
      aria-label={{if @ariaLabel @ariaLabel "3D topographic elevation map"}}
      {{this.load this.source.key this.surface}}
      ...attributes
    >
      {{#if this.header}}
        <div class="eu-tm-head">
          <div class="eu-tm-title-wrap">
            {{#if this.header.jp}}<span class="eu-tm-jp">{{this.header.jp}}</span>{{/if}}
            <div class="eu-tm-title-stack">
              {{#if this.header.title}}<span class="eu-tm-title">{{this.header.title}}</span>{{/if}}
              {{#if this.header.subtitle}}<span class="eu-tm-sub">{{this.header.subtitle}}</span>{{/if}}
            </div>
          </div>
          <div class="eu-tm-head-right">
            {{#if this.controls}}
              <div class="eu-tm-views" role="group" aria-label="Camera angle">
                {{#each this.views as |v|}}
                  <button
                    type="button"
                    class="eu-tm-view-btn"
                    aria-pressed={{if (this.isView v.id) "true" "false"}}
                    {{on "click" (fn this.pickView v.id)}}
                  >{{v.label}}</button>
                {{/each}}
              </div>
              {{#if this.interactive}}
                <div class="eu-tm-views" role="group" aria-label="Zoom">
                  <button type="button" class="eu-tm-view-btn" aria-label="Zoom out" title="Zoom out (Ctrl+scroll)" style="padding: 6px 8px" {{on "click" this.zoomOut}}>−</button>
                  <button type="button" class="eu-tm-view-btn" aria-label="Zoom in" title="Zoom in (Ctrl+scroll)" style="padding: 6px 8px" {{on "click" this.zoomIn}}>+</button>
                </div>
              {{/if}}
            {{/if}}
            {{#if this.header.badge}}
              <span class="eu-tm-badge" data-bloom="box text" data-tone={{if this.header.badgeTone this.header.badgeTone "red"}}>{{this.header.badge}}</span>
            {{/if}}
          </div>
        </div>
      {{/if}}

      {{! template-lint-disable no-pointer-down-event-binding }}
      <div
        class="eu-tm-stage"
        style={{this.height}}
        {{this.stageMod host=this.makeHost live=this.live ready=this.ready}}
        {{on "pointerdown" this.onPointerDown}}
        {{on "pointermove" this.onPointerMove}}
        {{on "pointerup" this.onPointerUp}}
        {{on "pointercancel" this.onPointerUp}}
        {{on "contextmenu" this.noMenu}}
      >
        {{#if this.webglFailed}}
          <div class="eu-tm-fallback">WEBGL UNAVAILABLE</div>
        {{else}}
          <canvas class="eu-tm-canvas" data-bloom aria-hidden="true"></canvas>
        {{/if}}

        {{#if this.header}}{{else}}
          {{#if this.controls}}
            <div class="eu-tm-floating-views" role="group" aria-label="Viewport controls">
              {{#each this.views as |v|}}
                <button
                  type="button"
                  class="eu-tm-view-btn"
                  aria-pressed={{if (this.isView v.id) "true" "false"}}
                  {{on "click" (fn this.pickView v.id)}}
                >{{v.label}}</button>
              {{/each}}
              {{#if this.interactive}}
                <button type="button" class="eu-tm-view-btn" aria-label="Zoom out" title="Zoom out (Ctrl+scroll)" style="padding: 6px 8px" {{on "click" this.zoomOut}}>−</button>
                <button type="button" class="eu-tm-view-btn" aria-label="Zoom in" title="Zoom in (Ctrl+scroll)" style="padding: 6px 8px" {{on "click" this.zoomIn}}>+</button>
              {{/if}}
            </div>
          {{/if}}
        {{/if}}

        <div class="eu-tm-hud" data-has-top-right={{if this.hasTopRight ""}}>
          <svg class="eu-tm-leader-svg" aria-hidden="true">
            <path class="eu-tm-leader-path" data-tone={{this.displayedTone}} style="opacity: 0"></path>
          </svg>

          {{#if this.showLabels}}
            {{#each this.zones key="key" as |z|}}
              {{#if z.label}}
                <span
                  class="eu-tm-route-tag"
                  data-tone={{if z.tone z.tone "red"}}
                  style="opacity: 0"
                  {{this.zoneLabel z.key z.color}}
                >{{z.label}}</span>
              {{/if}}
            {{/each}}
          {{/if}}

          {{#if this.legend.length}}
            <div class="eu-tm-layer-legend" role="group" aria-label="Active layers">
              {{#each this.legend key="id" as |l|}}
                <div class="eu-tm-layer-item" data-tone={{l.tone}}>
                  <span class="eu-tm-layer-swatch" style={{l.swatch}} aria-hidden="true"></span>
                  <span>{{l.label}}</span>
                </div>
              {{/each}}
            </div>
          {{/if}}

          {{#if this.showMarkers}}
            {{#each this.markers key="id" as |m|}}
              <button
                type="button"
                class="eu-tm-hotspot"
                data-locked={{if (this.isPinned m.id) ""}}
                data-hover={{if (this.isHover m.id) ""}}
                data-tone={{this.tone m.tone}}
                aria-pressed={{if (this.isPinned m.id) "true" "false"}}
                aria-label={{this.label m}}
                {{this.hotspot m.id}}
                {{on "pointerenter" (fn this.enter m.id)}}
                {{on "pointerleave" (fn this.leave m.id)}}
                {{on "focus" (fn this.enter m.id)}}
                {{on "blur" (fn this.blurred m.id)}}
                {{on "click" (fn this.toggle m.id)}}
              >{{#if (this.isActive m.id)}}<span class="eu-tm-brackets" aria-hidden="true"></span>{{/if}}</button>
            {{/each}}
          {{/if}}

          <div
            class="eu-tm-callout"
            data-tone={{this.displayedTone}}
            data-pinned={{if this.displayedPinned ""}}
            role="status"
            aria-live="polite"
            style="opacity: 0"
          >
            {{#if this.displayed}}
              <div class="eu-tm-callout-head">
                <span class="eu-tm-callout-name">{{this.displayed.label}}</span>
                {{#if this.displayedPinned}}<span class="eu-tm-callout-tag">PINNED</span>{{/if}}
              </div>
              <div class="eu-tm-callout-meta">{{this.metaLine}}</div>
              {{#if this.displayed.detail}}<div class="eu-tm-callout-detail">{{this.displayed.detail}}</div>{{/if}}
            {{/if}}
          </div>

          {{#if @elevationRuler}}
            <div class="eu-tm-ruler" aria-hidden="true">
              {{#each this.rulerTicks as |t|}}
                <div class="eu-tm-ruler-tick"><span class="eu-tm-ruler-bar"></span><span class="eu-tm-ruler-val">{{t}}</span></div>
              {{/each}}
            </div>
          {{/if}}

          {{#if @readouts.length}}
            <div class="eu-tm-readouts">
              {{#each @readouts as |r|}}
                <div class="eu-tm-readout-row" data-tone={{r.tone}}>
                  <span class="eu-tm-readout-k">{{r.label}}</span>
                  <span class="eu-tm-readout-v">{{r.value}}</span>
                  {{#if (this.isSet r.progress)}}
                    <span class="eu-tm-readout-bar" aria-hidden="true"><i style={{this.pct r.progress}}></i></span>
                  {{/if}}
                </div>
              {{/each}}
            </div>
          {{/if}}

          {{#if @telemetry}}
            <div class="eu-tm-telemetry">
              <span>AZM 022° · ELV 38°</span>
              {{#if this.geoCoords}}<span> · {{this.geoCoords}}</span>{{/if}}
              {{#if (this.isLoad "loading")}}<span> · LOADING…</span>{{/if}}
              {{#if (this.isLoad "error")}}<span> · ELEVATION UNAVAILABLE</span>{{/if}}
              {{#if (this.isLoad "idle")}}
                {{#if this.layerCount}}<span> · {{this.layerCount}} LAYERS</span>{{/if}}
              {{/if}}
            </div>
          {{else if (this.isLoad "loading")}}
            <div class="eu-tm-telemetry">LOADING ELEVATION…</div>
          {{else if (this.isLoad "error")}}
            <div class="eu-tm-telemetry">ELEVATION UNAVAILABLE</div>
          {{/if}}
        </div>
      </div>

      {{#if @footer}}<div class="eu-tm-foot">{{@footer}}</div>{{/if}}
    </div>
  </template>
}
