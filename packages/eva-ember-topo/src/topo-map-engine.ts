import * as THREE from 'three';
import {
  CAM_FOV_DEG,
  DEG,
  HALF,
  LAYER_FRAG,
  LAYER_VERT,
  MAX_PITCH,
  MAX_SPIKES,
  MAX_ZONES,
  MIN_DIST,
  MIN_PITCH,
  RELIEF_UNIT,
  SURFACE_FRAG,
  SURFACE_VERT,
  TAN_HALF_V,
  VIEW_ANGLES,
  ZONE_SDF_SIZE,
  bakeZoneSdfBuffers,
  buildFootprintReticle,
  buildMarkerGeometry,
  buildSpikeGaugeGeometry,
  computeMaxDist,
  computePanLimit,
  evalSpikesAt,
  setSrgbVec3,
  spikeEruptionCurve,
  type LayerStack,
  type NormalizedSpike,
  type ResolvedSurface,
  type ResolvedZone,
  type TopoSkin,
  type TopoTone,
  type TopoViewPreset,
  type TopoMarkerShape,
} from './topo-map-core.ts';

export interface EngineMarker {
  id: string;
  px: number;
  pz: number;
  altitude?: number;
  tone?: TopoTone;
  shape?: TopoMarkerShape;
}

export interface EngineScene {
  surface: ResolvedSurface;
  halfW: number;
  halfD: number;
  relief: number;
  resolution: number;
  contourLevels: number;
  /** normalised [0..1] cutoff, or -1 */
  waterLevel: number;
  elevSpan: number;
  frame: boolean;
  spikes: NormalizedSpike[];
  markers: EngineMarker[];
  showMarkers: boolean;
  zones: ResolvedZone[];
  stack: LayerStack;
  autoRotate: boolean | number;
  yaw: number;
  pitch?: number;
}

export interface EngineHost {
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  telemetry: () => HTMLElement | null;
  callout: () => HTMLElement | null;
  leader: () => SVGPathElement | null;
  markerButtons: () => Map<string, HTMLElement>;
  zoneLabels: () => Map<string, HTMLElement>;
  /** hover or pinned marker whose callout is open */
  tipId: () => string | null;
  pinnedId: () => string | null;
  hasTopRight: () => boolean;
  interactive: () => boolean;
  hasRuler: () => boolean;
  /** a click on empty map clears the pin */
  onBackgroundClick: () => void;
}

type Disposable = THREE.BufferGeometry | THREE.Material;

const token = (style: CSSStyleDeclaration, name: string) => style.getPropertyValue(name).trim();

/** The Topo Map skin, from the --tms-* tokens the active theme sets. */
export function readTopoSkin(element: Element): TopoSkin {
  const s = getComputedStyle(element);
  const t = (name: string) => token(s, `--tms-${name}`);
  const nums = (name: string) => t(name).split(/\s+/).map(Number);
  const hex = t('bg');
  return {
    bg: t('bg'),
    floorTint: t('floor-tint'),
    lineLow: t('line-low'),
    lineHigh: t('line-low'),
    lineMajor: t('line-major'),
    gridMajor: t('grid-major'),
    gridTick: t('grid-tick'),
    frame: t('frame'),
    heatLow: t('heat-low'),
    heatMid: t('heat-mid'),
    heatHigh: t('heat-high'),
    stackGrid: t('stack-grid'),
    carto: {
      bedDark: t('carto-bed-dark'),
      bedMid: t('carto-bed-mid'),
      bedBright: t('carto-bed-bright'),
      lineMicro: t('carto-line-micro'),
      linePrimary: t('carto-line-primary'),
      lineIndex: t('carto-line-index'),
      lineVein: t('carto-line-vein'),
      glow: t('carto-glow'),
      regTick: t('carto-reg-tick'),
      grainTint: nums('grain') as [number, number, number],
      params: nums('params') as [number, number, number, number],
    },
    tones: {
      red: t('tone-red'),
      blue: t('tone-blue'),
      yellow: t('tone-yellow'),
      amber: t('tone-amber'),
      mint: t('tone-mint'),
    },
  };
}

/** One WebGL scene: terrain, spikes, markers, orbit camera. `destroy()` frees the GL context. */
export class TopoEngine {
  failed = false;
  readonly cam = {
    yaw: 0, pitch: 0, dist: 6, targetX: 0, targetY: 0, targetZ: 0,
    goalYaw: 0, goalPitch: 0, goalDist: 6, goalTargetX: 0, goalTargetY: 0, goalTargetZ: 0,
    dragging: false, dragMode: 'orbit' as 'orbit' | 'pan', moved: false,
    downX: 0, downY: 0, lastX: 0, lastY: 0,
  };

  private renderer!: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(CAM_FOV_DEG, 1, 0.1, 120);
  private terrainGroup = new THREE.Group();
  private overlayGroup = new THREE.Group();
  private gaugeGroup = new THREE.Group();
  private layerGroup = new THREE.Group();
  private layerDisposables: Disposable[] = [];
  private disposables: Disposable[] = [];
  private overlayDisposables: Disposable[] = [];
  private frameMat: THREE.LineBasicMaterial | null = null;
  private terrainMat!: THREE.ShaderMaterial;
  /** Signed distances to the zone edges: zones 0-3 in the first texture's channels, 4-7 in the second's. */
  private zoneTextures: THREE.DataTexture[] = [];
  private zoneAnchors = new Map<string, THREE.Vector3>();
  private zoneLabelState = new WeakMap<HTMLElement, string>();
  private uniforms!: Record<string, { value: any }>;
  private spikePos = Array.from({ length: MAX_SPIKES }, () => new THREE.Vector4());
  private spikeParams = Array.from({ length: MAX_SPIKES }, () => new THREE.Vector4(0.78, 1, 0, 0));
  private rotating: { mesh: THREE.Object3D; terrainY: number; altOff: number; wx: number; wz: number; angle: number }[] = [];
  private anchors = new Map<string, { wx: number; wz: number; terrainY: number; altOff: number }>();
  private spike = { active: [] as NormalizedSpike[], phase: 'idle' as 'idle' | 'erupting' | 'active' | 'retracting', timer: 0, blend: 0 };
  private cfg!: EngineScene;
  private view: TopoViewPreset = '3d';
  private skin!: TopoSkin;
  private w = 1;
  private h = 1;
  private visible = true;
  private raf = 0;
  private prev: number | null = null;
  private elapsed = 0;
  private dirty = true;
  private gaugeShown = false;
  private lastTel = '';
  private lastCallout = '';
  private lastLeader = '';
  private calloutShown = false;
  private calloutW = 200;
  private calloutH = 52;
  private markerStyle = new Map<string, string>();
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private ro?: ResizeObserver;
  private calloutRo?: ResizeObserver;
  private io?: IntersectionObserver;
  private themed?: MutationObserver;
  private destroyed = false;
  private tmp = new THREE.Vector3();
  private cleanups: (() => void)[] = [];

  private host: EngineHost;

  constructor(host: EngineHost, scene: EngineScene, view: TopoViewPreset) {
    this.host = host;
    const { canvas, stage } = host;
    try {
      // preserveDrawingBuffer: a post layer (data-bloom) reads the canvas in a
      // later frame, and a still map is not redrawn for it.
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    } catch {
      this.failed = true;
      return;
    }
    this.cfg = scene;
    this.view = view;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.w = Math.max(1, stage.clientWidth);
    this.h = Math.max(1, stage.clientHeight);
    this.renderer.setSize(this.w, this.h, false);
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    this.skin = readTopoSkin(stage);

    const zoneTexture = () => {
      const tex = new THREE.DataTexture(
        new Uint16Array(ZONE_SDF_SIZE * ZONE_SDF_SIZE * 4), ZONE_SDF_SIZE, ZONE_SDF_SIZE, THREE.RGBAFormat, THREE.HalfFloatType,
      );
      tex.magFilter = tex.minFilter = THREE.LinearFilter;
      this.zoneTextures.push(tex);
      return tex;
    };
    const zoneStyle = Array.from({ length: MAX_ZONES }, () => new THREE.Vector4(1, 0, 0, 0.34));
    const zoneContour = Array.from({ length: MAX_ZONES }, () => 1.0);
    const v3 = () => new THREE.Vector3();
    this.uniforms = {
      uBg: { value: v3() }, uFloorTint: { value: v3() },
      uLineLow: { value: new THREE.Color() }, uGridMajor: { value: new THREE.Color() },
      uGridTick: { value: new THREE.Color() }, uFrame: { value: new THREE.Color() },
      uBedDark: { value: v3() }, uBedMid: { value: v3() }, uBedBright: { value: v3() },
      uLineMicro: { value: v3() }, uLinePrimary: { value: v3() }, uLineIndex: { value: v3() },
      uLineVein: { value: v3() }, uGlow: { value: v3() }, uRegTick: { value: v3() },
      uGrainTint: { value: v3() }, uCartoParams: { value: new THREE.Vector4() },
      uContourLevels: { value: 22 }, uWaterLevel: { value: -1 }, uIsFlat: { value: 0 },
      uShowFrame: { value: 0 }, uAlpha: { value: 1 }, uPlaneHalf: { value: new THREE.Vector2(HALF, HALF) },
      uReliefScale: { value: RELIEF_UNIT }, uSpikeCount: { value: 0 }, uSpikePos: { value: this.spikePos },
      uSpikeParams: { value: this.spikeParams }, uSpikeBlend: { value: 0 },
      uZoneCount: { value: 0 }, uZoneSdfA: { value: zoneTexture() }, uZoneSdfB: { value: zoneTexture() },
      uZoneStyle: { value: zoneStyle }, uZoneContour: { value: zoneContour },
    };
    this.terrainMat = new THREE.ShaderMaterial({
      vertexShader: SURFACE_VERT,
      fragmentShader: SURFACE_FRAG,
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
    });
    this.scene.add(this.terrainGroup, this.layerGroup, this.overlayGroup, this.gaugeGroup);

    this.applyScene(scene, true);
    this.snapCamera(true);
    this.applyTheme();

    this.calloutRo = new ResizeObserver((entries) => {
      const box = entries[0]?.borderBoxSize?.[0];
      if (box) {
        this.calloutW = box.inlineSize || 200;
        this.calloutH = box.blockSize || 52;
        this.markDirty();
      }
    });
    const callout = host.callout();
    if (callout) this.calloutRo.observe(callout);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(stage);
    this.io = new IntersectionObserver((entries) => {
      this.visible = entries.at(-1)?.isIntersecting ?? true;
      this.visible ? this.markDirty() : this.stopLoop();
    }, { threshold: 0.02 });
    this.io.observe(stage);
    this.themed = new MutationObserver(() => this.restyle());
    this.themed.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    const onVisibility = () => (document.hidden ? this.stopLoop() : this.markDirty());
    document.addEventListener('visibilitychange', onVisibility);
    this.reduced.addEventListener('change', onVisibility);
    this.cleanups.push(() => {
      document.removeEventListener('visibilitychange', onVisibility);
      this.reduced.removeEventListener('change', onVisibility);
    });

    const onWheel = (e: WheelEvent) => {
      if (!host.interactive() || (!e.ctrlKey && !e.metaKey)) return;
      e.preventDefault();
      const c = this.cam;
      const stepScale = Math.max(0.45, c.goalDist / 6.0);
      c.goalDist = Math.max(MIN_DIST, Math.min(this.maxDist(), c.goalDist + e.deltaY * 0.009 * stepScale));
      this.markDirty();
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    this.cleanups.push(() => stage.removeEventListener('wheel', onWheel));

    this.markDirty();
  }

  // ---- scene -----------------------------------------------------------

  private applyScene(next: EngineScene, first = false) {
    const prev = this.cfg;
    this.cfg = next;
    const sig = (s: NormalizedSpike[]) => s.map((p) => `${p.wx.toFixed(2)},${p.wz.toFixed(2)},${p.amplitude}`).join('|');
    const sa = this.spike;
    if (first) {
      sa.active = next.spikes;
      sa.phase = next.spikes.length ? 'active' : 'idle';
      sa.timer = next.spikes.length ? 0.5 : 0;
      sa.blend = next.spikes.length ? 1 : 0;
    } else if (next.spikes.length) {
      sa.active = next.spikes;
      if (!prev.spikes.length || sig(prev.spikes) !== sig(next.spikes)) {
        sa.phase = 'erupting';
        sa.timer = 0;
        sa.blend = 0;
      }
    } else if (sa.blend > 0.001) {
      sa.phase = 'retracting';
      sa.timer = 0;
    } else {
      sa.phase = 'idle';
    }
    this.rebuildTerrain();
    this.rebuildOverlay();
    // applyTheme() builds the first stack, once there is a skin to colour it.
    if (!first && prev.stack !== next.stack) this.rebuildLayers();
    if (first || prev.zones !== next.zones) {
      this.bakeZones();
      this.styleZones();
    }
    this.uniforms.uContourLevels!.value = next.contourLevels;
    this.uniforms.uWaterLevel!.value = next.waterLevel;
    this.uniforms.uShowFrame!.value = next.frame ? 1 : 0;
  }

  /** Apply new props. Cheap when nothing that needs a rebuild changed. */
  update(next: EngineScene, view: TopoViewPreset) {
    if (this.failed || this.destroyed) return;
    const prev = this.cfg;
    this.applyScene(next, false);
    // Only a framing change re-applies the preset; new data keeps the user's orbit, pan and zoom.
    const reframe =
      view !== this.view ||
      next.yaw !== prev.yaw ||
      next.pitch !== prev.pitch ||
      next.halfW !== prev.halfW ||
      next.halfD !== prev.halfD ||
      next.stack.layers.length > 0 !== prev.stack.layers.length > 0 ||
      next.stack.ceiling !== prev.stack.ceiling;
    if (reframe) {
      this.view = view;
      this.snapCamera(false);
    }
    this.markDirty();
  }

  setView(view: TopoViewPreset) {
    this.view = view;
    this.snapCamera(false);
    this.markDirty();
  }

  /** Rebuild the markers after the pin changes. */
  refreshMarkers() {
    if (this.failed || this.destroyed) return;
    this.rebuildOverlay();
    this.markDirty();
  }

  private bakeZones() {
    const [a, b] = this.zoneTextures as [THREE.DataTexture, THREE.DataTexture];
    bakeZoneSdfBuffers(this.cfg.zones, a.image.data as Uint16Array, b.image.data as Uint16Array);
    a.needsUpdate = b.needsUpdate = true;
  }

  private styleZones() {
    const { zones } = this.cfg;
    const u = this.uniforms;
    u.uZoneCount!.value = zones.length;
    zones.forEach((z, i) => {
      const c = new THREE.Color(z.color ?? this.skin.tones[z.tone ?? 'red']);
      u.uZoneStyle!.value[i].set(c.r, c.g, c.b, z.opacity);
      u.uZoneContour!.value[i] = z.contourAware ? 1 : 0;
    });
  }

  private rebuildTerrain() {
    this.terrainGroup.clear();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
    this.frameMat = null;
    const { surface: surf, halfW: hw, halfD: hd, relief: rel, frame } = this.cfg;
    const res = Math.max(48, Math.min(256, Math.round(this.cfg.resolution)));
    const flatNoSpikes = surf.isFlat && this.cfg.spikes.length === 0;
    const resX = flatNoSpikes ? 1 : Math.max(24, Math.round(res * (hw / HALF)));
    const resZ = flatNoSpikes ? 1 : Math.max(24, Math.round(res * (hd / HALF)));
    const geo = new THREE.PlaneGeometry(hw * 2, hd * 2, resX, resZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const norm = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) norm[i] = surf.normAt(pos.getX(i) / hw, pos.getZ(i) / hd);
    geo.setAttribute('aNormH', new THREE.BufferAttribute(norm, 1));
    this.terrainGroup.add(new THREE.Mesh(geo, this.terrainMat));
    this.disposables.push(geo);
    this.uniforms.uIsFlat!.value = surf.isFlat ? 1 : 0;
    this.uniforms.uReliefScale!.value = RELIEF_UNIT * rel;
    this.uniforms.uPlaneHalf!.value.set(hw, hd);

    if (frame) {
      const y0 = -0.04;
      const corners: [number, number][] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
      const segs: number[] = [];
      for (let i = 0; i < 4; i++) {
        const [x0, z0] = corners[i]!;
        const [x1, z1] = corners[(i + 1) % 4]!;
        segs.push(x0, y0, z0, x1, y0, z1);
        const ty = surf.normAt(x0 / hw, z0 / hd) * RELIEF_UNIT * rel;
        if (ty > 0.05) segs.push(x0, y0, z0, x0, ty, z0);
      }
      const fGeo = new THREE.BufferGeometry();
      fGeo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
      this.frameMat = new THREE.LineBasicMaterial({ color: new THREE.Color(this.skin.frame), transparent: true, opacity: 0.52 });
      this.terrainGroup.add(new THREE.LineSegments(fGeo, this.frameMat));
      this.disposables.push(fGeo, this.frameMat);
    }
  }

  private rebuildOverlay() {
    this.overlayGroup.clear();
    this.gaugeGroup.clear();
    for (const d of this.overlayDisposables) d.dispose();
    this.overlayDisposables = [];
    this.rotating = [];
    this.anchors.clear();
    this.zoneAnchors.clear();
    this.markerStyle.clear();
    const { surface: surf, halfW: hw, halfD: hd, relief: rel, spikes, markers, showMarkers, zones, elevSpan } = this.cfg;
    const s = this.skin;
    const pinId = this.host.pinnedId();
    const altToWorld = (alt: number) => (alt / elevSpan) * RELIEF_UNIT * rel * 1.15;

    if (showMarkers) {
      for (const m of markers) {
        const wx = m.px * hw;
        const wz = m.pz * hd;
        const terrainY = surf.normAt(m.px, m.pz) * RELIEF_UNIT * rel;
        const altOff = Math.max(0.08, altToWorld(m.altitude ?? 0));
        const groundY = terrainY + evalSpikesAt(wx, wz, spikes, this.spike.blend);
        const topY = groundY + altOff;
        const color = new THREE.Color(s.tones[m.tone ?? 'amber']);
        const locked = m.id === pinId;
        this.anchors.set(m.id, { wx, wz, terrainY, altOff });

        const { edges, core } = buildMarkerGeometry(m.shape ?? (locked ? 'octahedron' : 'pin'));
        const edgeMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.96 });
        const coreMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: locked ? 0.24 : 0.16, depthWrite: false });
        const holder = new THREE.Group();
        holder.position.set(wx, topY, wz);
        holder.add(new THREE.Mesh(core, coreMat), new THREE.LineSegments(edges, edgeMat));
        this.overlayGroup.add(holder);
        this.rotating.push({ mesh: holder, terrainY, altOff, wx, wz, angle: Math.atan2(wx, -wz) });
        this.overlayDisposables.push(edges, core, edgeMat, coreMat);

        if (topY - groundY > 0.1) {
          const dropGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(wx, topY - 0.1, wz),
            new THREE.Vector3(wx, groundY + 0.03, wz),
          ]);
          const dropMat = new THREE.LineDashedMaterial({ color, dashSize: 0.12, gapSize: 0.09, transparent: true, opacity: locked ? 0.9 : 0.62 });
          const drop = new THREE.Line(dropGeo, dropMat);
          drop.computeLineDistances();
          this.overlayGroup.add(drop);
          this.overlayDisposables.push(dropGeo, dropMat);
        }

        const retGeo = buildFootprintReticle(locked ? 0.34 : 0.16, locked);
        const retMat = new THREE.LineBasicMaterial({
          color: locked ? new THREE.Color(s.tones.red) : color,
          transparent: true,
          opacity: locked ? 0.92 : 0.72,
        });
        const ret = new THREE.LineSegments(retGeo, retMat);
        ret.position.set(wx, groundY + 0.035, wz);
        this.overlayGroup.add(ret);
        this.overlayDisposables.push(retGeo, retMat);
      }
    }

    for (const z of zones) {
      const wx = z.px * hw;
      const wz = z.pz * hd;
      const y = surf.normAt(z.px, z.pz) * RELIEF_UNIT * rel + evalSpikesAt(wx, wz, spikes, 1);
      this.zoneAnchors.set(z.key, new THREE.Vector3(wx, y + 0.18, wz));
    }

    for (const sp of spikes) {
      if (!sp.gauge) continue;
      const baseY = surf.normAt(sp.wx / hw, sp.wz / hd) * RELIEF_UNIT * rel;
      const peakY = baseY + evalSpikesAt(sp.wx, sp.wz, [sp], 1);
      const geo = buildSpikeGaugeGeometry(sp.wx + 0.44, sp.wz + 0.08, Math.max(0.02, baseY - 0.12), peakY + 0.02);
      const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(s.tones[sp.tone ?? 'red']), transparent: true, opacity: 0.95 });
      this.gaugeGroup.add(new THREE.LineSegments(geo, mat));
      this.overlayDisposables.push(geo, mat);
    }
  }

  // ---- stacked layers --------------------------------------------------

  private disposeLayers() {
    this.layerGroup.clear();
    for (const d of this.layerDisposables) d.dispose();
    this.layerDisposables = [];
  }

  private rebuildLayers() {
    this.disposeLayers();
    const { stack, halfW: hw, halfD: hd } = this.cfg;
    const s = this.skin;
    if (!stack.layers.length) return;

    stack.layers.forEach(({ layer, surface, y }, idx) => {
      const scale = layer.scale ?? (layer.kind === 'grid' ? 0.9 : 1.0);
      const relief = layer.relief ?? 0;
      const sub = layer.kind === 'grid' && relief === 0 ? 2 : 84;
      const planeW = hw * 2 * scale;
      const planeD = hd * 2 * scale;
      const geo = new THREE.PlaneGeometry(planeW, planeD, sub, sub);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const norm = new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i++) {
        const h = surface.normAt(pos.getX(i) / (planeW / 2), pos.getZ(i) / (planeD / 2));
        norm[i] = h;
        if (relief > 0) pos.setY(i, h * relief);
      }
      geo.setAttribute('aNormH', new THREE.BufferAttribute(norm, 1));

      let low = new THREE.Color(s.heatLow);
      let mid = new THREE.Color(s.heatMid);
      let high = new THREE.Color(s.heatHigh);
      if (layer.color) {
        const custom = new THREE.Color(layer.color);
        low = custom.clone().multiplyScalar(0.24);
        mid = custom.clone();
        high = custom.clone().offsetHSL(0, 0, 0.18);
      } else if (layer.kind === 'grid') {
        const base = layer.tone ? s.tones[layer.tone] : s.stackGrid;
        low = new THREE.Color(base);
        mid = new THREE.Color(base);
        high = new THREE.Color(base).offsetHSL(0, 0, 0.14);
      } else if (layer.kind !== 'heatmap') {
        const base = layer.tone ? s.tones[layer.tone] : s.lineMajor;
        low = new THREE.Color(base).multiplyScalar(0.45);
        mid = new THREE.Color(base);
        high = new THREE.Color(base).offsetHSL(0, 0, 0.15);
      } else if (layer.tone && layer.tone !== 'amber') {
        const base = new THREE.Color(s.tones[layer.tone]);
        low = base.clone().multiplyScalar(0.18);
        mid = base.clone().multiplyScalar(0.75);
        high = base.clone().offsetHSL(0, 0, 0.22);
      }

      const mat = new THREE.ShaderMaterial({
        vertexShader: LAYER_VERT,
        fragmentShader: LAYER_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uLayerKind: { value: layer.kind === 'heatmap' ? 0 : layer.kind === 'grid' ? 1 : 2 },
          uColLow: { value: low },
          uColMid: { value: mid },
          uColHigh: { value: high },
          uDensity: { value: layer.density ?? (layer.kind === 'grid' ? 8 : layer.kind === 'heatmap' ? 18 : 16) },
          uOpacity: { value: layer.opacity ?? (layer.kind === 'heatmap' ? 0.76 : layer.kind === 'grid' ? 0.68 : 0.7) },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = y;
      if (layer.tilt) mesh.rotation.x = layer.tilt * DEG;
      mesh.renderOrder = 2 + idx;
      this.layerGroup.add(mesh);
      this.layerDisposables.push(geo, mat);
    });

    // dashed rails tie the corners of the stack to the datum
    const top = Math.max(...stack.layers.map((l) => l.y));
    const corners: [number, number][] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    const railGeo = new THREE.BufferGeometry();
    railGeo.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([x, z]) => [x, 0, z, x, top, z]), 3));
    const railMat = new THREE.LineDashedMaterial({ color: new THREE.Color(s.frame), dashSize: 0.14, gapSize: 0.14, transparent: true, opacity: 0.34 });
    const rails = new THREE.LineSegments(railGeo, railMat);
    rails.computeLineDistances();
    this.layerGroup.add(rails);
    this.layerDisposables.push(railGeo, railMat);
  }

  // ---- theme -----------------------------------------------------------

  /** Re-read the --tms-* tokens after a theme change. */
  restyle() {
    if (this.failed || this.destroyed) return;
    this.skin = readTopoSkin(this.host.stage);
    this.applyTheme();
    this.rebuildOverlay();
    this.markDirty();
  }

  private applyTheme() {
    const s = this.skin;
    const u = this.uniforms;
    this.renderer.setClearColor(s.bg, 1);
    setSrgbVec3(u.uBg!.value, s.bg);
    setSrgbVec3(u.uFloorTint!.value, s.floorTint);
    u.uLineLow!.value.set(s.lineLow);
    u.uGridMajor!.value.set(s.gridMajor);
    u.uGridTick!.value.set(s.gridTick);
    u.uFrame!.value.set(s.frame);
    setSrgbVec3(u.uBedDark!.value, s.carto.bedDark);
    setSrgbVec3(u.uBedMid!.value, s.carto.bedMid);
    setSrgbVec3(u.uBedBright!.value, s.carto.bedBright);
    setSrgbVec3(u.uLineMicro!.value, s.carto.lineMicro);
    setSrgbVec3(u.uLinePrimary!.value, s.carto.linePrimary);
    setSrgbVec3(u.uLineIndex!.value, s.carto.lineIndex);
    setSrgbVec3(u.uLineVein!.value, s.carto.lineVein);
    setSrgbVec3(u.uGlow!.value, s.carto.glow);
    setSrgbVec3(u.uRegTick!.value, s.carto.regTick);
    u.uGrainTint!.value.set(...s.carto.grainTint);
    u.uCartoParams!.value.set(...s.carto.params);
    this.styleZones();
    this.rebuildLayers();
    this.frameMat?.color.set(s.frame);
    this.host.canvas.dataset.skin = s.bg;
  }

  // ---- camera ----------------------------------------------------------

  private aspect() {
    return Math.max(0.65, this.w / Math.max(1, this.h));
  }

  /** Zoom-out bound; a visible stack widens it, except looking straight down. */
  private maxDist(pitch = this.cam.goalPitch, aspect = this.aspect()) {
    const { stack, halfW, halfD } = this.cfg;
    const layered = stack.layers.length > 0 && this.view !== 'top';
    return computeMaxDist(pitch, aspect, layered, stack.ceiling, halfW, halfD);
  }

  private snapCamera(initial: boolean) {
    const preset = VIEW_ANGLES[this.view];
    const { ceiling, layers } = this.cfg.stack;
    const layered = layers.length > 0;
    const c = this.cam;
    const degrees = this.cfg.pitch ?? (layered && this.view === '3d' ? 26 : preset.pitch);
    const pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, degrees * DEG));
    const maxD = this.maxDist(pitch);
    let targetY = preset.targetY;
    let dist = preset.dist;
    if (layered && this.view === 'stack') {
      targetY = ceiling * 0.48;
      dist = Math.max(preset.dist, 9.2 + ceiling * 1.15);
    } else if (layered && this.view === '3d') {
      targetY = ceiling * 0.44;
      dist = Math.max(9.8, 8.2 + ceiling * 1.08);
    } else if (layered && this.view === 'low') {
      targetY = ceiling * 0.36;
      dist = 8.6 + ceiling * 0.96;
    }
    const top = this.view === 'top';
    c.goalPitch = pitch;
    c.goalTargetX = 0;
    c.goalTargetZ = 0;
    c.goalYaw = top ? 0 : this.cfg.yaw * DEG;
    c.goalTargetY = top ? 0 : targetY;
    c.goalDist = Math.max(MIN_DIST, top ? maxD : Math.min(maxD, dist));
    if (initial) {
      c.yaw = c.goalYaw; c.pitch = c.goalPitch; c.dist = c.goalDist;
      c.targetX = c.goalTargetX; c.targetY = c.goalTargetY; c.targetZ = c.goalTargetZ;
    }
  }

  zoom(factor: number) {
    if (this.failed) return;
    this.cam.goalDist = Math.max(MIN_DIST, Math.min(this.maxDist(), this.cam.goalDist * factor));
    this.markDirty();
  }

  pointerDown(e: PointerEvent) {
    const c = this.cam;
    c.dragging = true;
    c.dragMode = e.button === 2 || (e.button === 0 && e.shiftKey) ? 'pan' : 'orbit';
    c.moved = false;
    c.downX = c.lastX = e.clientX;
    c.downY = c.lastY = e.clientY;
  }

  pointerMove(e: PointerEvent) {
    const c = this.cam;
    if (!c.dragging) return;
    const dx = e.clientX - c.lastX;
    const dy = e.clientY - c.lastY;
    if (Math.hypot(e.clientX - c.downX, e.clientY - c.downY) > 4) c.moved = true;
    c.lastX = e.clientX;
    c.lastY = e.clientY;
    const { halfW, halfD } = this.cfg;
    const aspect = this.w / Math.max(1, this.h);
    const maxD = this.maxDist(c.goalPitch, aspect);
    if (c.dragMode === 'pan') {
      const panScale = (c.goalDist * 2 * TAN_HALF_V) / Math.max(1, this.h);
      const panRight = -dx * panScale;
      const panFwd = (dy * panScale) / Math.max(0.45, Math.sin(c.pitch));
      const cosY = Math.cos(c.yaw);
      const sinY = Math.sin(c.yaw);
      const [limX, limZ] = computePanLimit(c.goalDist, maxD, aspect, halfW, halfD);
      c.goalTargetX = Math.max(-limX, Math.min(limX, c.goalTargetX + panRight * cosY - panFwd * sinY));
      c.goalTargetZ = Math.max(-limZ, Math.min(limZ, c.goalTargetZ - panRight * sinY - panFwd * cosY));
    } else {
      c.goalYaw -= dx * 0.0075;
      c.goalPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, c.goalPitch + dy * 0.0065));
      const next = this.maxDist(c.goalPitch, aspect);
      c.goalDist = Math.max(MIN_DIST, Math.min(next, c.goalDist));
    }
    this.markDirty();
  }

  /** Returns true when the gesture was a plain click, not a drag. */
  pointerUp(): boolean {
    const c = this.cam;
    if (!c.dragging) return false;
    c.dragging = false;
    return !c.moved;
  }

  // ---- frame loop ------------------------------------------------------

  private resize() {
    if (this.destroyed) return;
    const { stage } = this.host;
    this.w = Math.max(1, stage.clientWidth);
    this.h = Math.max(1, stage.clientHeight);
    this.renderer.setSize(this.w, this.h, false);
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    this.markDirty();
  }

  markDirty() {
    if (this.failed || this.destroyed) return;
    this.dirty = true;
    this.startLoop();
  }

  private startLoop() {
    if (this.raf || !this.visible || document.hidden || this.destroyed) return;
    this.prev = null;
    this.raf = requestAnimationFrame(this.tick);
  }

  private stopLoop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.prev = null;
  }

  private project(world: THREE.Vector3) {
    this.tmp.copy(world).project(this.camera);
    return { x: (this.tmp.x * 0.5 + 0.5) * this.w, y: (-this.tmp.y * 0.5 + 0.5) * this.h, inFront: this.tmp.z >= -1 && this.tmp.z <= 1 };
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (this.destroyed || !this.visible || document.hidden) return;
    const dt = this.prev === null ? 0 : Math.max(0, Math.min(0.05, (now - this.prev) / 1000));
    this.prev = now;
    const still = this.reduced.matches;
    if (!still) this.elapsed += dt;
    const c = this.cam;
    const { surface: surf, halfW: hw, halfD: hd, relief: rel, autoRotate } = this.cfg;

    const autoSpin = !still && !c.dragging && Boolean(autoRotate);
    if (autoSpin) c.goalYaw += (typeof autoRotate === 'number' ? autoRotate : 4) * DEG * dt;

    const aspect = this.w / Math.max(1, this.h);
    c.goalPitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, c.goalPitch));
    const maxD = this.maxDist(c.goalPitch, aspect);
    c.goalDist = Math.max(MIN_DIST, Math.min(maxD, c.goalDist));
    const [limX, limZ] = computePanLimit(c.goalDist, maxD, aspect, hw, hd);
    c.goalTargetX = Math.max(-limX, Math.min(limX, c.goalTargetX));
    c.goalTargetZ = Math.max(-limZ, Math.min(limZ, c.goalTargetZ));

    const delta =
      Math.abs(c.goalYaw - c.yaw) + Math.abs(c.goalPitch - c.pitch) + Math.abs(c.goalDist - c.dist) +
      Math.abs(c.goalTargetX - c.targetX) + Math.abs(c.goalTargetY - c.targetY) + Math.abs(c.goalTargetZ - c.targetZ);
    const camMoving = c.dragging || delta > 2e-4;
    if (camMoving) {
      const ease = 1 - Math.exp(-9 * dt);
      c.yaw += (c.goalYaw - c.yaw) * ease;
      c.pitch += (c.goalPitch - c.pitch) * ease;
      c.dist += (c.goalDist - c.dist) * ease;
      c.targetX += (c.goalTargetX - c.targetX) * ease;
      c.targetY += (c.goalTargetY - c.targetY) * ease;
      c.targetZ += (c.goalTargetZ - c.targetZ) * ease;
    } else {
      c.yaw = c.goalYaw; c.pitch = c.goalPitch; c.dist = c.goalDist;
      c.targetX = c.goalTargetX; c.targetY = c.goalTargetY; c.targetZ = c.goalTargetZ;
    }

    const sa = this.spike;
    let spikeAnimating = false;
    if (sa.phase === 'erupting') {
      spikeAnimating = true;
      sa.timer += dt;
      sa.blend = still ? 1 : spikeEruptionCurve(sa.timer);
      if (sa.blend >= 1) { sa.blend = 1; sa.phase = 'active'; }
    } else if (sa.phase === 'active') {
      sa.timer += dt;
      sa.blend = 1;
    } else if (sa.phase === 'retracting') {
      spikeAnimating = true;
      sa.timer += dt;
      const p = Math.min(1, sa.timer / 0.12);
      sa.blend = still ? 0 : 1 - p * p;
      if (sa.blend <= 0.001) { sa.blend = 0; sa.phase = 'idle'; sa.active = []; }
    }
    const cur = sa.blend > 0.001 ? sa.active : [];
    let gaugeOn = false;
    if (sa.phase === 'active' && cur.length > 0) {
      if (still) gaugeOn = true;
      else {
        const g = sa.timer - 0.34;
        gaugeOn = g >= 0 && g % 0.52 < 0.24;
      }
    }
    const gaugeChanged = gaugeOn !== this.gaugeShown;
    this.gaugeShown = gaugeOn;
    const markersAnimating = !still && this.rotating.length > 0;

    if (this.dirty || camMoving || autoSpin || spikeAnimating || gaugeChanged || markersAnimating) {
      this.dirty = false;
      const cp = Math.cos(c.pitch);
      const camX = c.targetX + Math.sin(c.yaw) * cp * c.dist;
      const camZ = c.targetZ + Math.cos(c.yaw) * cp * c.dist;
      let camY = c.targetY + Math.sin(c.pitch) * c.dist;
      if (!surf.isFlat) {
        const ground = surf.normAt(Math.max(-1, Math.min(1, camX / hw)), Math.max(-1, Math.min(1, camZ / hd))) * RELIEF_UNIT * rel;
        if (camY < ground + 0.35) camY = ground + 0.35;
      }
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(c.targetX, c.targetY, c.targetZ);

      this.uniforms.uSpikeCount!.value = cur.length;
      this.uniforms.uSpikeBlend!.value = sa.blend;
      for (let i = 0; i < cur.length; i++) {
        const sp = cur[i]!;
        this.spikePos[i]!.set(sp.wx, sp.wz, sp.amplitude, sp.radiusWorld);
        this.spikeParams[i]!.set(sp.sharpness, sp.harmonics, 0, 0);
      }
      this.gaugeGroup.visible = gaugeOn;
      for (const m of this.rotating) {
        const spY = evalSpikesAt(m.wx, m.wz, cur, sa.blend);
        if (!still) {
          m.mesh.rotation.y = this.elapsed * 0.72 + m.angle;
          m.mesh.position.y = m.terrainY + spY + m.altOff + Math.sin(this.elapsed * 2.1 + m.angle) * 0.03;
        } else m.mesh.position.y = m.terrainY + spY + m.altOff;
      }
      this.renderer.render(this.scene, this.camera);
      this.renderer.domElement.dataset['painted'] = '';
      this.hud(c, cur);
    }

    if (camMoving || autoSpin || spikeAnimating || markersAnimating || (!still && sa.phase === 'active' && cur.length > 0)) {
      this.raf = requestAnimationFrame(this.tick);
    }
  };

  private hud(c: TopoEngine['cam'], cur: NormalizedSpike[]) {
    const { host, w, h } = this;
    const tel = host.telemetry();
    if (tel) {
      const azm = ((Math.round(c.yaw / DEG) % 360) + 360) % 360;
      const next = `AZM ${String(azm).padStart(3, '0')}° · ELV ${String(Math.round(c.pitch / DEG)).padStart(2, '0')}°`;
      if (next !== this.lastTel) { this.lastTel = next; tel.textContent = next; }
    }
    host.zoneLabels().forEach((label, key) => {
      const anchor = this.zoneAnchors.get(key);
      if (!anchor) return;
      const pt = this.project(anchor);
      const onStage = pt.inFront && pt.x > 16 && pt.x < w - (host.hasRuler() ? 76 : 16) && pt.y > 14 && pt.y < h - 14;
      const next = onStage ? `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)` : '0';
      if (this.zoneLabelState.get(label) === next) return;
      this.zoneLabelState.set(label, next);
      label.style.opacity = onStage ? '1' : '0';
      if (onStage) label.style.transform = next;
    });
    const tipId = host.tipId();
    let sel: { x: number; y: number } | null = null;
    if (this.cfg.showMarkers) {
      const pv = new THREE.Vector3();
      host.markerButtons().forEach((btn, id) => {
        const a = this.anchors.get(id);
        if (!a) return;
        const spY = evalSpikesAt(a.wx, a.wz, cur, this.spike.blend);
        pv.set(a.wx, a.terrainY + spY + a.altOff, a.wz);
        const pt = this.project(pv);
        const next = pt.inFront ? `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)` : '0';
        if (pt.inFront && id === tipId) sel = { x: pt.x, y: pt.y };
        if (this.markerStyle.get(id) !== next) {
          this.markerStyle.set(id, next);
          if (next === '0') btn.style.opacity = '0';
          else { btn.style.opacity = '1'; btn.style.transform = next; }
        }
      });
    }
    const callout = host.callout();
    const leader = host.leader();
    if (!callout || !leader) return;
    if (sel) {
      const { x: sx, y: sy } = sel as { x: number; y: number };
      const cw = this.calloutW;
      const ch = this.calloutH;
      const rightPad = host.hasRuler() ? 84 : 14;
      const fitsRight = sx + 48 + cw <= w - rightPad;
      const fitsLeft = sx - 48 - cw >= 14;
      const flipLeft = !fitsRight && fitsLeft ? true : sx > w * 0.56;
      const dx = flipLeft ? -52 : 52;
      const topPad = !flipLeft && host.hasTopRight() ? 50 : 14;
      const dy = sy < topPad + 72 ? 36 : -40;
      const maxBx = Math.max(14, w - cw - rightPad);
      const bx = Math.max(14, Math.min(maxBx, flipLeft ? sx + dx - cw : sx + dx));
      const by = Math.max(topPad, Math.min(h - ch - 14, sy + dy - ch * 0.5));
      const attachX = flipLeft ? bx + cw : bx;
      const attachY = by + ch * 0.5;
      const elbowX = flipLeft ? attachX + 16 : attachX - 16;
      const tf = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
      const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${elbowX.toFixed(1)} ${attachY.toFixed(1)} L ${attachX.toFixed(1)} ${attachY.toFixed(1)}`;
      if (!this.calloutShown) { this.calloutShown = true; callout.style.opacity = '1'; leader.style.opacity = '1'; }
      if (tf !== this.lastCallout) { this.lastCallout = tf; callout.style.transform = tf; }
      if (d !== this.lastLeader) { this.lastLeader = d; leader.setAttribute('d', d); }
    } else if (this.calloutShown) {
      this.calloutShown = false;
      callout.style.opacity = '0';
      leader.style.opacity = '0';
    }
  }

  /** Stop the loop and free every GL resource, including the context. */
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopLoop();
    this.ro?.disconnect();
    this.calloutRo?.disconnect();
    this.io?.disconnect();
    this.themed?.disconnect();
    for (const fn of this.cleanups) fn();
    if (this.failed) return;
    this.terrainGroup.clear();
    this.overlayGroup.clear();
    this.gaugeGroup.clear();
    this.disposeLayers();
    for (const d of this.disposables) d.dispose();
    for (const d of this.overlayDisposables) d.dispose();
    for (const t of this.zoneTextures) t.dispose();
    this.terrainMat.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
