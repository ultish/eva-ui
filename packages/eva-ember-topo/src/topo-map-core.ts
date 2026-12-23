// @ts-nocheck: verbatim port of the reference maths; indexed access is bounds-checked by construction there.
// Pure parts of reference/evangelion-react/topo-map.tsx: types, surface builders, spike maths,
// camera bounds, the elevation image loaders and GLSL. The loaders have no default tile host
// (the target runs air-gapped), so geo and slippy tiles must name a tileUrl.
import * as THREE from "three";
type ReactNode = string | number | null | undefined;
/** Camera presets: `3d`, `top`, `low`, and `stack` for layers. */
export type TopoViewPreset = "3d" | "top" | "low" | "stack";
/** Accent colours of the theme. */
export type TopoTone = "red" | "blue" | "yellow" | "amber" | "mint";
/** Marker solid. */
export type TopoMarkerShape = "octahedron" | "diamond" | "pin" | "ring";
/** How elevation is packed in RGB. */
export type TopoDemEncoding = "terrarium" | "mapbox";
/** How a stacked layer draws. */
export type TopoLayerKind = "heatmap" | "grid" | "contours";
/** Zone outline when no `points` are given. */
export type TopoZoneShape = "polygon" | "circle" | "radial";
/** Landform of a `custom` surface. */
export type TopoTerrainFeatureKind = "peak" | "ridge" | "caldera" | "basin" | "plateau";

/** Real-world terrain from DEM tiles your app serves. */
export interface TopoGeoSurface {
  /** Real-world Earth elevation fetched from Terrarium / Mapbox DEM tiles */
  type: "geo";
  /** Latitude of the centre. */
  lat: number;
  /** Longitude of the centre. */
  lng: number;
  /** Half-width of the square terrain patch in kilometers (default 12) */
  radiusKm?: number;
  /** Target tile grid density per side to stitch across `radiusKm` (e.g. 2 = ~2×2 tiles, 3 = ~3×3 tiles; max 6) */
  tiles?: number;
  /** Optional Web Mercator zoom override (2..14); auto-selected from radiusKm & tiles when omitted */
  zoom?: number;
  /** RGB DEM tile URL template containing {z}, {x}, {y}. Required: there is no default host. */
  tileUrl: string;
  /** Pixel decoding formula (default "terrarium") */
  encoding?: TopoDemEncoding;
}

/** One DEM tile by its coordinates. */
export interface TopoSlippyTile {
  /** Explicit Web Mercator DEM slippy tile coordinates */
  z: number;
  /** Tile column. */
  x: number;
  /** Tile row. */
  y: number;
  /** RGB DEM tile URL, which may contain {z}, {x}, {y}. Required: there is no default host. */
  tileUrl: string;
  /** Default `terrarium`. */
  encoding?: TopoDemEncoding;
}

/** One tile of a `tiles` surface. */
export type TopoTileSource =
  | TopoSlippyTile
  | TopoGeoSurface
  | TopoCustomSurface
  | TopoHeightmapSurface
  | TopoGridSurface
  | number[][]
  | ((x: number, z: number) => number);

/** Several tiles stitched into one surface. */
export interface TopoTilesSurface {
  /** Seamlessly combine N tiles (2D `tiles[row][col]` grid or flat array of N tiles) into one continuous undistorted surface */
  type: "tiles";
  /** Row-major 2D grid `[row][col]` (north-to-south, west-to-east) or flat array of N tiles */
  tiles: TopoTileSource[][] | TopoTileSource[];
  /** Number of columns when `tiles` is a flat array (auto-inferred from Slippy x/y coords or ceil(sqrt(N)) when omitted) */
  cols?: number;
  /** Optional physical [min, max] elevation range override; auto-computed across all N tiles when omitted */
  range?: [number, number];
  /** Per-tile sample resolution before stitching (auto-scaled from tile count when omitted, clamped 24..128) */
  tileResolution?: number;
  /** Optional cosine feather width in samples across internal seams when combining independent tiles (default 0) */
  seamBlend?: number;
}

/** One landform. */
export interface TopoTerrainFeature {
  /** Landform primitive composed into a procedural terrain surface */
  kind: TopoTerrainFeatureKind;
  /** Normalized X in [-1..1] (+X = East) */
  x: number;
  /** Normalized Z in [-1..1] (-Z = North) */
  z: number;
  /** Feature height (or depth for "basin") in `unit` (or 0..1 normalized if <= 1.5) */
  height: number;
  /** Footprint radius in normalized [-1..1] plane space (default 0.35) */
  radius?: number;
  /** Orientation angle in degrees (used by "ridge", default 0) */
  angle?: number;
  /** Elongation ratio (used by "ridge", default 2.8) */
  aspect?: number;
  /** Rim width factor 0.1..0.8 (used by "caldera", default 0.32) */
  rim?: number;
}

/** Terrain generated from a seed, landforms, a matrix or a function; no files needed. */
export interface TopoCustomSurface {
  /** Procedural terrain or custom elevation data (alternative to `{ type: "geo", lat, lng }`) */
  type: "custom";
  /** Deterministic seed for ridged multifractal terrain synthesis (default 1) */
  seed?: number;
  /** Half-width of the terrain patch in km (matches `geo.radiusKm` for km-based zone radii, default 12) */
  radiusKm?: number;
  /** Physical [min, max] elevation range in `unit` (default [0, 1600]) */
  range?: [number, number];
  /** Procedural ridged erosion roughness 0..1 (default 0.48) */
  roughness?: number;
  /** Fractal detail octaves 1..6 (default 5) */
  octaves?: number;
  /** Declarative landforms (calderas, mountain ridges, peaks, basins, plateaus) */
  features?: TopoTerrainFeature[];
  /** Optional explicit 2D elevation matrix (row-major north-to-south, west-to-east) */
  data?: number[][];
  /** Optional custom `(x, z) => number` elevation function in normalized [-1..1] space */
  sample?: (x: number, z: number) => number;
}

/** Terrain from one image your app serves. */
export interface TopoHeightmapSurface {
  /** Load elevation from any PNG/WebP/JPG heightmap URL */
  type: "heightmap";
  /** URL of the image, served by your app. */
  src: string;
  /** Physical [min, max] elevation for grayscale heightmaps (default [0, 1000]) */
  range?: [number, number];
  /** Pixel decoding mode (default "grayscale") */
  encoding?: "grayscale" | TopoDemEncoding;
}

/** A matrix of values. */
export interface TopoGridSurface {
  /** 2D numeric grid (row-major north-to-south, west-to-east): DEM array, latency grid, LiDAR scan */
  type: "grid";
  /** Rows north to south, values west to east. */
  data: number[][];
  /** Physical [min, max] clamp; derived from data min/max if omitted */
  range?: [number, number];
}

/** Where the elevation comes from. */
export type TopoSurface =
  | TopoGeoSurface
  | TopoTilesSurface
  | TopoCustomSurface
  | TopoHeightmapSurface
  | TopoGridSurface
  | "flat"
  | number[][]
  | ((x: number, z: number) => number);

/** A labelled point. Place it by `x`/`z`, or `lat`/`lng` on a geo surface. */
export interface EvaTopoMarker {
  /** Unique. */
  id: string;
  /** Text of the marker. */
  label: string;
  /** Secondary line shown in the hover/pinned tooltip */
  detail?: string;
  /** Normalized X in [-1..1] across the surface (+X = East) */
  x?: number;
  /** Normalized Z in [-1..1] across the surface (-Z = North) */
  z?: number;
  /** Real-world latitude (projected automatically when `surface` is `{ type: "geo" }`) */
  lat?: number;
  /** Real-world longitude (projected automatically when `surface` is `{ type: "geo" }`) */
  lng?: number;
  /** Elevation offset above local terrain in `unit` (0 sits on the surface) */
  altitude?: number;
  /** Colour. */
  tone?: TopoTone;
  /** Default `octahedron`. */
  shape?: TopoMarkerShape;
  /** Pins this marker initially if no controlled selection is set */
  locked?: boolean;
}

/** A spire raised from the terrain. */
export interface EvaTopoSpike {
  /** Optional key. */
  id?: string;
  /** Normalized X in [-1..1] (or provide lat/lng on geo surfaces) */
  x?: number;
  /** Normalized Z in [-1..1] */
  z?: number;
  /** Latitude, on a geo surface. */
  lat?: number;
  /** Longitude, on a geo surface. */
  lng?: number;
  /** Peak vertical displacement in world relief units (default 1.35) */
  amplitude?: number;
  /** Footprint radius in normalized [-1..1] plane space (default 0.24) */
  radius?: number;
  /** Cusp sharpness exponent: lower = sharper needle spire (default 0.78) */
  sharpness?: number;
  /** Adds sharp flanking satellite spires around the main needle (default true) */
  harmonics?: boolean;
  /** Show the blinking 3D vertical graduated measurement scale beside the spike (default true) */
  gauge?: boolean;
  /** Gauge color tone (default "red") */
  tone?: TopoTone;
  /** Text of the spike. */
  label?: string;
}

/** A polygon corner: `[x, z]`, or an object with `x`/`z` or `lat`/`lng`. */
export type EvaTopoZoneVertex =
  | [number, number]
  | { x?: number; z?: number; lat?: number; lng?: number };

/** An area draped on the terrain. */
export interface EvaTopoZone {
  /** Optional key. */
  id?: string;
  /** Optional zone label shown when showLabels is true */
  label?: string;
  /**
   * Custom polygon vertices in normalized `[-1..1]` plane space (`[x, z]`) or `{ lat, lng }` on geo surfaces.
   * Supports arbitrary concave or convex shapes rendered via GPU signed-distance fields.
   */
  points?: EvaTopoZoneVertex[];
  /** Optional corner rounding for custom `points` polygons in normalized units (default 0.02; 0 = sharp vertices) */
  cornerRadius?: number;
  /** Fallback shape when `points` is omitted: "polygon", "circle", or "radial" (stepped serrated sector) */
  shape?: TopoZoneShape;
  /** Center in normalized [-1..1] plane space (when using circle / radial without `points`) */
  x?: number;
  /** Centre in plane space [-1..1]. */
  z?: number;
  /** Real-world center (when surface is `{ type: "geo" }` and using circle / radial without `points`) */
  lat?: number;
  /** Real-world longitude of the centre. */
  lng?: number;
  /** Radius in normalized [-1..1] plane space (circle / radial) */
  radius?: number;
  /** Real-world radius in km (works on both `{ type: "geo" }` and `{ type: "custom", radiusKm }`) */
  radiusKm?: number;
  /** Number of angular sectors when shape === "radial" (default 12) */
  sectors?: number;
  /** Subtle contour-aware elevation shading & gentle border coupling (default true) */
  contourAware?: boolean;
  /** Interior tint intensity 0..1 (default 0.34 — airy & legible) */
  opacity?: number;
  /** Color tone ("red" | "blue" | "yellow" | "amber" | "mint") */
  tone?: TopoTone;
  /** Optional custom CSS hex color override */
  color?: string;
}

/** A data plane stacked above the terrain. */
export interface EvaTopoLayer {
  /** Unique. */
  id: string;
  /** Stacked layer rendering mode */
  kind: TopoLayerKind;
  /** Optional label shown in the top-left layer legend when showLabels is true */
  label?: string;
  /** Optional independent surface/matrix for this layer (defaults to base surface) */
  surface?: TopoSurface;
  /** Explicit Y offset above the base datum plane; auto-stacked above terrain peaks & spikes when omitted */
  offsetY?: number;
  /** Optional 3D vertical displacement on this layer (0 = flat sheet, >0 = sculpted relief) */
  relief?: number;
  /** Optional plane tilt around X axis in degrees (e.g. 16 for an angled index grid, default 0) */
  tilt?: number;
  /** Relative plane scale (default 1.0, or 0.9 for grid) */
  scale?: number;
  /** Grid divisions (for "grid") or contour band count (for "heatmap" | "contours") */
  density?: number;
  /** Visual opacity 0..1 */
  opacity?: number;
  /** Accent color tone */
  tone?: TopoTone;
  /** Optional custom CSS hex color override */
  color?: string;
  /** Toggle visibility without removing from array (default true) */
  visible?: boolean;
}

/** One labelled bar. */
export interface EvaTopoReadout {
  /** Name. */
  label: string;
  /** Text shown. */
  value: string;
  /** Bar fill, 0 to 1. */
  progress?: number;
  /** Colour. */
  tone?: TopoTone;
}

/** The title strip. */
export interface EvaTopoHeader {
  /** Title. */
  title?: string | number | null | undefined;
  /** Large kanji. */
  jp?: string | number | null | undefined;
  /** Line under the title. */
  subtitle?: string | number | null | undefined;
  /** Boxed word at the right. */
  badge?: string | number | null | undefined;
  /** Colour of the badge. Default `red`. */
  badgeTone?: TopoTone;
}

/** What `onSurfaceLoad` receives. */
export interface TopoSurfaceMeta {
  /** Lowest elevation. */
  min: number;
  /** Highest elevation. */
  max: number;
  /** Columns sampled. */
  width: number;
  /** Rows sampled. */
  height: number;
}

export interface EvaTopoMapProps {
  /** Required elevation surface: geo coordinates, multi-tile grid, procedural terrain, heightmap, 2D matrix, sampler function, or `"flat"`. */
  surface: TopoSurface;
  /** Physical [min, max] elevation range override; auto-derived from DEM / matrix when omitted */
  elevationRange?: [number, number];
  /** Display unit for elevation & tooltips (default "M") */
  unit?: string;
  /** Displaced mesh subdivision along each axis (default 196, clamped 48..256) */
  resolution?: number;
  /** Number of elevation contour bands (default 22) */
  contourLevels?: number;
  /** Physical contour interval in `unit` (overrides contourLevels when set) */
  step?: number;
  /** Vertical exaggeration factor (default 1) */
  relief?: number;
  /** Optional physical water / floor cutoff in `unit` (areas below cut cleanly to black with a glowing shoreline contour) */
  waterLevel?: number;
  /** Signal spikes with optional vertical 3D scale gauge (up to 6) */
  spikes?: EvaTopoSpike[];
  /** Overlapping colored zones draped onto the 3D surface (red/blue/yellow/custom, circle/radial/polygon, up to 10 shader zones + polygons) */
  zones?: EvaTopoZone[];
  /** Show/hide zones without clearing `zones` (default true) */
  showZones?: boolean;
  /** Interactive 3D point markers with hover tooltips and optional click-to-pin */
  markers?: EvaTopoMarker[];
  /** Show/hide all 3D markers, drop-lines, footprints and tooltips without clearing `markers` (default true) */
  showMarkers?: boolean;
  /** Show/hide zone inline labels and stacked layer legend labels (default true) */
  showLabels?: boolean;
  /** How marker tooltips appear: "hover" (hover to inspect, click to pin), "click" (click only), or false to disable (default "hover") */
  tooltip?: "hover" | "click" | false;
  /** Controlled pinned/selected marker id */
  selectedMarkerId?: string | null;
  /** Initial pinned marker id (uncontrolled) */
  defaultSelectedMarkerId?: string | null;
  onSelectMarker?: (id: string | null) => void;
  /** Flexible stacked spatial data layers floating above the base surface */
  layers?: EvaTopoLayer[];
  /** Vertical spacing between auto-stacked layers in world units (default 1.45) */
  layerGap?: number;
  /** Show perimeter frame and edge ticks around the map (default false) */
  frame?: boolean;
  /** Lifecycle callbacks for async geo DEM and heightmap image loads */
  onSurfaceLoad?: (meta: TopoSurfaceMeta) => void;
  onSurfaceError?: (error: Error) => void;
  /** Controlled camera view preset */
  view?: TopoViewPreset;
  /** Initial camera view preset (default "3d") */
  defaultView?: TopoViewPreset;
  onViewChange?: (view: TopoViewPreset) => void;
  /** Initial camera yaw in degrees (default 22) */
  yaw?: number;
  /** Camera pitch in degrees (overrides active view preset when provided) */
  pitch?: number;
  /** Gentle turntable auto-rotation (true = 4 deg/s, or custom deg/s) */
  autoRotate?: boolean | number;
  /** Drag to orbit, Shift+drag or right-drag to pan, Ctrl/Cmd+wheel or +/− to zoom, hover/click markers (default true) */
  interactive?: boolean;
  /** Optional header strip above the viewport */
  header?: false | EvaTopoHeader;
  /** Show camera view switcher buttons */
  controls?: boolean;
  /** Show a fullscreen dialog toggle button in the map chrome (default true) */
  fullscreen?: boolean;
  /** Optional extra controls/footer rendered at the bottom of the fullscreen dialog */
  fullscreenFooter?: ReactNode;
  /** Optional right-edge vertical elevation scale ruler (default false) */
  elevationRuler?: boolean;
  /** Optional bottom-left compact telemetry bars */
  readouts?: EvaTopoReadout[];
  /** Optional bottom-left camera AZM / ELV coordinate line (default false) */
  telemetry?: boolean;
  /** Optional bottom footer text */
  footer?: ReactNode;
  /** Viewport height in px or CSS length (default 520) */
  height?: number | string;
  ariaLabel?: string;
  className?: string;
}

// ---------------------------------------------------------------------------
// Constants & Web Mercator DEM tile loaders
// ---------------------------------------------------------------------------
export const PLANE_SIZE = 10;
export const HALF = PLANE_SIZE / 2;
export const RELIEF_UNIT = 1.65;
export const MAX_ZONES = 8;
export const ZONE_SDF_SIZE = 192;
export const MAX_SPIKES = 6;
const MAX_GEO_TILES_PER_AXIS = 8;
export const DEG = Math.PI / 180;
export const MIN_DIST = 2.6;
export const MIN_PITCH = 16 * DEG;
export const MAX_PITCH = 88.5 * DEG;
export const CAM_FOV_DEG = 38;
export const TAN_HALF_V = Math.tan(CAM_FOV_DEG * 0.5 * DEG);
const EARTH_CIRCUMFERENCE_M = 40075016.686;

/** Compute undistorted world-space half-dimensions for a surface aspect ratio (cols / rows). */
export function planeHalfDims(aspect = 1): [number, number] {
  const safe = Math.max(0.25, Math.min(4, Number.isFinite(aspect) && aspect > 0 ? aspect : 1));
  return safe >= 1 ? [HALF, HALF / safe] : [HALF * safe, HALF];
}

/**
 * Constrained tactical zoom-out bounds:
 * - Single-surface map: keeps the real undistorted terrain slab tightly framed (full-bleed in TOP view,
 *   constrained in 3D/LOW so you never shrink it into distant empty void).
 * - Stacked layers active (in 3D / LOW / STACK): expands smoothly with `topLayerCeiling` so every floating
 *   layer can be viewed without clipping.
 */
export function computeMaxDist(
  pitchRad: number,
  aspect: number,
  allowLayerZoomOut: boolean,
  topLayerCeiling: number,
  halfW = HALF,
  halfD = HALF,
): number {
  const safeAspect = Math.max(0.65, Math.min(3.0, aspect));
  const widthCap = halfW / (TAN_HALF_V * safeAspect);
  const heightCap = halfD / TAN_HALF_V;
  const fullBleedCap = Math.min(widthCap, heightCap);
  const isOverhead = pitchRad > 78 * DEG;
  const pitchT = Math.max(0, Math.min(1, (pitchRad - MIN_PITCH) / (54 * DEG)));
  const tacticalMax = isOverhead
    ? Math.max(4.6, fullBleedCap * 0.96)
    : Math.max(5.6, Math.min(7.8 + 1.4 * pitchT, fullBleedCap * 1.12));
  if (allowLayerZoomOut) {
    return Math.max(tacticalMax, 13.5 + topLayerCeiling * 1.45);
  }
  return tacticalMax;
}

/** Zoom-scaled tactical pan clamp inside the real terrain bounds. */
export function computePanLimit(
  dist: number,
  maxDist: number,
  aspect: number,
  halfW = HALF,
  halfD = HALF,
): [number, number] {
  const safeAspect = Math.max(0.65, Math.min(3.0, aspect));
  const zoomFrac = Math.max(0, Math.min(1, (maxDist - dist) / Math.max(0.5, maxDist - MIN_DIST)));
  const halfVisY = dist * TAN_HALF_V;
  const halfVisX = halfVisY * safeAspect;
  const limX = Math.max(0, Math.min(halfW * 0.72, (0.35 + 0.65 * zoomFrac) * halfW, Math.max(0.3, halfW - halfVisX * 0.55)));
  const limZ = Math.max(0, Math.min(halfD * 0.72, (0.35 + 0.65 * zoomFrac) * halfD, Math.max(0.3, halfD - halfVisY * 0.55)));
  return [limX, limZ];
}

function requireTileUrl(url: string | undefined): string {
  if (!url) throw new Error("A geo or slippy tile surface needs a tileUrl");
  return url;
}

interface TilePixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

const tilePixelCache = new Map<string, Promise<TilePixels>>();

function loadImagePixels(url: string): Promise<TilePixels> {
  const cached = tilePixelCache.get(url);
  if (cached) return cached;

  const promise = new Promise<TilePixels>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("2D canvas context unavailable for DEM decode");
        ctx.drawImage(img, 0, 0);
        const id = ctx.getImageData(0, 0, w, h);
        resolve({ data: id.data, width: w, height: h });
      } catch (err) {
        tilePixelCache.delete(url);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    };
    img.onerror = () => {
      tilePixelCache.delete(url);
      reject(new Error(`Failed to load elevation image: ${url}`));
    };
    img.src = url;
  });

  tilePixelCache.set(url, promise);
  return promise;
}

function decodeDemPixel(
  r: number,
  g: number,
  b: number,
  encoding: "grayscale" | TopoDemEncoding,
  grayRange: [number, number],
): number {
  if (encoding === "terrarium") return r * 256 + g + b / 256 - 32768;
  if (encoding === "mapbox") return -10000 + (r * 65536 + g * 256 + b) * 0.1;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return grayRange[0] + lum * (grayRange[1] - grayRange[0]);
}

function latLngToTileXY(lat: number, lng: number, z: number): [number, number] {
  const n = 2 ** z;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const fx = ((lng + 180) / 360) * n;
  const latRad = clampedLat * DEG;
  const fy = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return [fx, fy];
}

function pickGeoZoom(lat: number, radiusKm: number, tilesPerAxis = 1.15): number {
  const cosLat = Math.max(0.15, Math.cos(Math.max(-85, Math.min(85, lat)) * DEG));
  const circ = EARTH_CIRCUMFERENCE_M * cosLat;
  const desiredTiles = Math.max(0.85, Math.min(6, tilesPerAxis));
  const targetTileMeters = (Math.max(0.25, radiusKm) * 2000) / desiredTiles;
  const z = Math.round(Math.log2(Math.max(1, circ / targetTileMeters)));
  return Math.max(2, Math.min(14, z));
}

function geoMetrics(geo: Omit<TopoGeoSurface, "tileUrl">) {
  const radiusKm = Math.max(0.25, geo.radiusKm ?? 12);
  let zoom =
    geo.zoom !== undefined
      ? Math.max(2, Math.min(14, Math.round(geo.zoom)))
      : pickGeoZoom(geo.lat, radiusKm, geo.tiles ?? 1.2);
  const cosLat = Math.max(0.15, Math.cos(Math.max(-85, Math.min(85, geo.lat)) * DEG));
  // Guard runaway zoom/radius combos so stitched tile count stays within MAX_GEO_TILES_PER_AXIS^2
  while (zoom > 2) {
    const nCheck = 2 ** zoom;
    const tileMetersCheck = (EARTH_CIRCUMFERENCE_M * cosLat) / nCheck;
    const spanTiles = (radiusKm * 2000) / tileMetersCheck;
    if (spanTiles <= MAX_GEO_TILES_PER_AXIS - 1) break;
    zoom--;
  }
  const n = 2 ** zoom;
  const tileMeters = (EARTH_CIRCUMFERENCE_M * cosLat) / n;
  const halfTiles = (radiusKm * 1000) / tileMeters;
  const [cx, cy] = latLngToTileXY(geo.lat, geo.lng, zoom);
  return { radiusKm, zoom, n, halfTiles, cx, cy };
}

/** The DEM tiles `sampleGeoElevation` loads for a patch. */
export function geoTiles(surface: Omit<TopoGeoSurface, "tileUrl">): { z: number; x: number; y: number }[] {
  const { zoom, n, halfTiles, cx, cy } = geoMetrics(surface);
  const tiles = [];
  for (let ty = Math.max(0, Math.floor(cy - halfTiles)); ty <= Math.min(n - 1, Math.floor(cy + halfTiles)); ty++) {
    for (let tx = Math.floor(cx - halfTiles); tx <= Math.floor(cx + halfTiles); tx++) {
      tiles.push({ z: zoom, x: ((tx % n) + n) % n, y: ty });
    }
  }
  return tiles;
}

/** Places latitude, longitude and kilometres in a geo surface's plane space; null for other surfaces. */
export function geoProjection(surface: TopoSurface): {
  toPlaneXZ: (lat: number, lng: number) => [number, number];
  kmToNorm: (km: number) => number;
} | null {
  if (typeof surface !== "object" || Array.isArray(surface) || !isGeoSurface(surface)) return null;
  const m = geoMetrics(surface);
  return {
    toPlaneXZ: (lat: number, lng: number): [number, number] => {
      const [fx, fy] = latLngToTileXY(lat, lng, m.zoom);
      return [(fx - m.cx) / m.halfTiles, (fy - m.cy) / m.halfTiles];
    },
    kmToPlaneRadius: (km: number) => km / m.radiusKm,
  };
}

/** Plane position of a marker or spike: its lat / lng on a geo surface, else its x / z. */
export function planePosition(
  at: { x?: number; z?: number; lat?: number; lng?: number },
  projection: ReturnType<typeof geoProjection>,
): [number, number] {
  if (projection && at.lat !== undefined && at.lng !== undefined) return projection.toPlaneXZ(at.lat, at.lng);
  return [at.x ?? 0, at.z ?? 0];
}

/** Fetch and seamlessly stitch N real-world Earth DEM tiles around `(lat, lng)` with cross-tile bilinear interpolation. */
export async function sampleGeoElevation(
  surface: TopoGeoSurface,
  sampleSize?: number,
): Promise<{ data: number[][]; range: [number, number]; zoom: number; tileCount: number }> {
  const template = requireTileUrl(surface.tileUrl);
  const { zoom, n, halfTiles, cx, cy } = geoMetrics(surface);
  const encoding = surface.encoding ?? "terrarium";

  const txMin = Math.floor(cx - halfTiles);
  const txMax = Math.floor(cx + halfTiles);
  const tyMin = Math.max(0, Math.floor(cy - halfTiles));
  const tyMax = Math.min(n - 1, Math.floor(cy + halfTiles));

  const tileMap = new Map<string, TilePixels>();
  const jobs: Promise<void>[] = [];
  for (let ty = tyMin; ty <= tyMax; ty++) {
    for (let tx = txMin; tx <= txMax; tx++) {
      const wx = ((tx % n) + n) % n;
      const url = template
        .replace("{z}", String(zoom))
        .replace("{x}", String(wx))
        .replace("{y}", String(ty));
      const key = `${tx},${ty}`;
      jobs.push(
        loadImagePixels(url).then((px) => {
          tileMap.set(key, px);
        }),
      );
    }
  }
  await Promise.all(jobs);

  const firstTile = tileMap.values().next().value as TilePixels | undefined;
  const tileW = firstTile?.width ?? 256;
  const tileH = firstTile?.height ?? 256;
  const tileCount = tileMap.size;
  const outSize =
    sampleSize ??
    Math.min(256, Math.max(128, Math.round(Math.max(txMax - txMin + 1, tyMax - tyMin + 1) * 96)));

  const sampleGlobalPixel = (ix: number, iy: number): number => {
    const rawTx = Math.floor(ix / tileW);
    const rawTy = Math.floor(iy / tileH);
    const tx = Math.max(txMin, Math.min(txMax, rawTx));
    const ty = Math.max(tyMin, Math.min(tyMax, rawTy));
    const tile = tileMap.get(`${tx},${ty}`);
    if (!tile) return 0;
    const lx = rawTx < txMin ? 0 : rawTx > txMax ? tileW - 1 : ((ix % tileW) + tileW) % tileW;
    const ly = rawTy < tyMin ? 0 : rawTy > tyMax ? tileH - 1 : ((iy % tileH) + tileH) % tileH;
    const idx = (ly * tile.width + lx) * 4;
    return decodeDemPixel(tile.data[idx], tile.data[idx + 1], tile.data[idx + 2], encoding, [0, 1000]);
  };

  // True cross-tile bilinear sampling across tile edges (zero 1px seams between combined tiles)
  const sampleTileBilinear = (fx: number, fy: number): number => {
    const gx = fx * tileW - 0.5;
    const gy = fy * tileH - 0.5;
    const ix0 = Math.floor(gx);
    const iy0 = Math.floor(gy);
    const dx = gx - ix0;
    const dy = gy - iy0;
    const a = sampleGlobalPixel(ix0, iy0);
    const b = sampleGlobalPixel(ix0 + 1, iy0);
    const c = sampleGlobalPixel(ix0, iy0 + 1);
    const d = sampleGlobalPixel(ix0 + 1, iy0 + 1);
    return a + (b - a) * dx + (c - a) * dy + (a - b - c + d) * dx * dy;
  };

  const rows: number[][] = new Array(outSize);
  let minM = Infinity;
  let maxM = -Infinity;
  const xStart = cx - halfTiles;
  const yStart = cy - halfTiles;
  const span = halfTiles * 2;

  for (let r = 0; r < outSize; r++) {
    const row = new Array<number>(outSize);
    const fy = yStart + (r / (outSize - 1)) * span;
    for (let c = 0; c < outSize; c++) {
      const fx = xStart + (c / (outSize - 1)) * span;
      const val = sampleTileBilinear(fx, fy);
      row[c] = val;
      if (val < minM) minM = val;
      if (val > maxM) maxM = val;
    }
    rows[r] = row;
  }

  return { data: rows, range: [Math.round(minM), Math.round(maxM)], zoom, tileCount };
}

/** Decode any heightmap image URL (grayscale PNG/WebP/JPG or Terrarium/Mapbox RGB) into a 2D elevation grid. */
export async function sampleHeightmapImage(
  surface: TopoHeightmapSurface,
  sampleSize = 128,
): Promise<{ data: number[][]; range: [number, number] }> {
  const px = await loadImagePixels(surface.src);
  const encoding = surface.encoding ?? "grayscale";
  const grayRange: [number, number] = surface.range ?? [0, 1000];

  const rows: number[][] = new Array(sampleSize);
  let minV = Infinity;
  let maxV = -Infinity;

  for (let r = 0; r < sampleSize; r++) {
    const row = new Array<number>(sampleSize);
    const v = (r / (sampleSize - 1)) * (px.height - 1);
    const y0 = Math.floor(v);
    const y1 = Math.min(px.height - 1, y0 + 1);
    const dy = v - y0;
    for (let c = 0; c < sampleSize; c++) {
      const u = (c / (sampleSize - 1)) * (px.width - 1);
      const x0 = Math.floor(u);
      const x1 = Math.min(px.width - 1, x0 + 1);
      const dx = u - x0;
      const at = (ix: number, iy: number) => {
        const idx = (iy * px.width + ix) * 4;
        return decodeDemPixel(px.data[idx], px.data[idx + 1], px.data[idx + 2], encoding, grayRange);
      };
      const a = at(x0, y0);
      const b = at(x1, y0);
      const cc = at(x0, y1);
      const d = at(x1, y1);
      const val = a + (b - a) * dx + (cc - a) * dy + (a - b - cc + d) * dx * dy;
      row[c] = val;
      if (val < minV) minV = val;
      if (val > maxV) maxV = val;
    }
    rows[r] = row;
  }

  return {
    data: rows,
    range: encoding === "grayscale" ? grayRange : [Math.round(minV), Math.round(maxV)],
  };
}

function resampleGrid(grid: number[][], outRows: number, outCols: number): number[][] {
  const srcR = grid.length;
  const srcC = srcR > 0 ? grid[0].length : 0;
  if (srcR < 2 || srcC < 2) {
    return Array.from({ length: outRows }, () => Array.from({ length: outCols }, () => 0));
  }
  if (srcR === outRows && srcC === outCols) return grid;
  const out: number[][] = new Array(outRows);
  for (let r = 0; r < outRows; r++) {
    const v = (r / (outRows - 1)) * (srcR - 1);
    const r0 = Math.floor(v);
    const r1 = Math.min(srcR - 1, r0 + 1);
    const tz = v - r0;
    const row = new Array<number>(outCols);
    for (let c = 0; c < outCols; c++) {
      const u = (c / (outCols - 1)) * (srcC - 1);
      const c0 = Math.floor(u);
      const c1 = Math.min(srcC - 1, c0 + 1);
      const tx = u - c0;
      const a = grid[r0][c0];
      const b = grid[r0][c1];
      const cc = grid[r1][c0];
      const d = grid[r1][c1];
      row[c] = a + (b - a) * tx + (cc - a) * tz + (a - b - cc + d) * tx * tz;
    }
    out[r] = row;
  }
  return out;
}

/**
 * Seamlessly combine an arbitrary `rows × cols` matrix of N elevation tiles into one continuous
 * undistorted 2D elevation grid with shared-border averaging and optional cosine seam feathering.
 */
export function combineElevationTiles(
  tileGrids: (number[][] | null | undefined)[][],
  options?: {
    range?: [number, number];
    tileResolution?: number;
    seamBlend?: number;
  },
): { data: number[][]; range: [number, number]; cols: number; rows: number; aspect: number } {
  const rows = tileGrids.length;
  const cols = rows > 0 ? Math.max(...tileGrids.map((r) => r.length), 0) : 0;
  if (rows === 0 || cols === 0) {
    return { data: [[0, 0], [0, 0]], range: options?.range ?? [0, 500], cols: 1, rows: 1, aspect: 1 };
  }

  let baseH = 0;
  let baseW = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < tileGrids[r].length; c++) {
      const g = tileGrids[r][c];
      if (g && g.length >= 2 && g[0].length >= 2) {
        baseH = g.length;
        baseW = g[0].length;
        break;
      }
    }
    if (baseH > 0) break;
  }
  const maxDim = Math.max(rows, cols);
  const autoRes = Math.max(24, Math.min(128, Math.floor(384 / maxDim)));
  const tileH = options?.tileResolution
    ? Math.max(8, Math.min(128, Math.round(options.tileResolution)))
    : Math.max(8, Math.min(autoRes, baseH || autoRes));
  const tileW = options?.tileResolution
    ? Math.max(8, Math.min(128, Math.round(options.tileResolution)))
    : Math.max(8, Math.min(autoRes, baseW || autoRes));

  const strideR = tileH - 1;
  const strideC = tileW - 1;
  const outH = rows * strideR + 1;
  const outW = cols * strideC + 1;
  const sumBuf = new Float64Array(outH * outW);
  const cntBuf = new Uint8Array(outH * outW);

  const normalized: (number[][] | null)[][] = [];
  for (let tr = 0; tr < rows; tr++) {
    const rowNorm: (number[][] | null)[] = [];
    for (let tc = 0; tc < cols; tc++) {
      const raw = tileGrids[tr]?.[tc];
      const g = raw && raw.length >= 2 ? resampleGrid(raw, tileH, tileW) : null;
      rowNorm.push(g);
      if (!g) continue;
      const rOff = tr * strideR;
      const cOff = tc * strideC;
      for (let r = 0; r < tileH; r++) {
        const dstRow = (rOff + r) * outW;
        const srcRow = g[r];
        for (let c = 0; c < tileW; c++) {
          const idx = dstRow + cOff + c;
          const v = srcRow[c];
          if (Number.isFinite(v)) {
            sumBuf[idx] += v;
            cntBuf[idx] += 1;
          }
        }
      }
    }
    normalized.push(rowNorm);
  }

  const data: number[][] = new Array(outH);
  for (let r = 0; r < outH; r++) {
    const row = new Array<number>(outW);
    const base = r * outW;
    for (let c = 0; c < outW; c++) {
      const cnt = cntBuf[base + c];
      row[c] = cnt > 0 ? sumBuf[base + c] / cnt : 0;
    }
    data[r] = row;
  }

  // Optional cosine feathering across internal tile seams when combining independent tiles
  const blendW = Math.max(0, Math.min(Math.floor(Math.min(strideR, strideC) / 2), Math.round(options?.seamBlend ?? 0)));
  if (blendW > 0) {
    for (let tc = 1; tc < cols; tc++) {
      const seamC = tc * strideC;
      for (let r = 0; r < outH; r++) {
        const leftTile = normalized[Math.min(rows - 1, Math.floor(r / strideR))]?.[tc - 1];
        const rightTile = normalized[Math.min(rows - 1, Math.floor(r / strideR))]?.[tc];
        if (!leftTile || !rightTile) continue;
        const lr = r - Math.min(rows - 1, Math.floor(r / strideR)) * strideR;
        const leftEdge = leftTile[lr][tileW - 1];
        const rightEdge = rightTile[lr][0];
        const halfDelta = (rightEdge - leftEdge) * 0.5;
        for (let k = 1; k <= blendW; k++) {
          const w = 0.5 * (1 + Math.cos((Math.PI * k) / (blendW + 1)));
          data[r][seamC - k] += halfDelta * w;
          data[r][seamC + k] -= halfDelta * w;
        }
      }
    }
    for (let tr = 1; tr < rows; tr++) {
      const seamR = tr * strideR;
      for (let c = 0; c < outW; c++) {
        const tc = Math.min(cols - 1, Math.floor(c / strideC));
        const topTile = normalized[tr - 1]?.[tc];
        const botTile = normalized[tr]?.[tc];
        if (!topTile || !botTile) continue;
        const lc = c - tc * strideC;
        const topEdge = topTile[tileH - 1][lc];
        const botEdge = botTile[0][lc];
        const halfDelta = (botEdge - topEdge) * 0.5;
        for (let k = 1; k <= blendW; k++) {
          const w = 0.5 * (1 + Math.cos((Math.PI * k) / (blendW + 1)));
          data[seamR - k][c] += halfDelta * w;
          data[seamR + k][c] -= halfDelta * w;
        }
      }
    }
  }

  let minV = Infinity;
  let maxV = -Infinity;
  for (let r = 0; r < outH; r++) {
    const row = data[r];
    for (let c = 0; c < outW; c++) {
      const v = row[c];
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
  }
  const range: [number, number] = options?.range ?? [
    Math.round(Number.isFinite(minV) ? minV : 0),
    Math.round(Number.isFinite(maxV) ? maxV : 500),
  ];

  return { data, range, cols, rows, aspect: cols / rows };
}

function isSlippyTile(t: TopoTileSource): t is TopoSlippyTile {
  return (
    typeof t === "object" &&
    t !== null &&
    !Array.isArray(t) &&
    !("type" in t) &&
    typeof (t as TopoSlippyTile).z === "number" &&
    typeof (t as TopoSlippyTile).x === "number" &&
    typeof (t as TopoSlippyTile).y === "number"
  );
}

function normalizeTileLayout(spec: TopoTilesSurface): (TopoTileSource | null)[][] {
  if (!Array.isArray(spec.tiles) || spec.tiles.length === 0) return [];
  if (Array.isArray(spec.tiles[0]) && typeof (spec.tiles[0] as unknown[])[0] !== "number") {
    return spec.tiles as TopoTileSource[][];
  }
  const flat = spec.tiles as TopoTileSource[];
  // Auto-arrange pure Slippy { z, x, y } flat arrays by their actual Web Mercator (x, y) coordinates!
  if (spec.cols === undefined && flat.every((t) => isSlippyTile(t))) {
    const slippy = flat as TopoSlippyTile[];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const s of slippy) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }
    const cols = Math.min(MAX_GEO_TILES_PER_AXIS, maxX - minX + 1);
    const rows = Math.min(MAX_GEO_TILES_PER_AXIS, maxY - minY + 1);
    const grid: (TopoTileSource | null)[][] = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => null),
    );
    for (const s of slippy) {
      const r = s.y - minY;
      const c = s.x - minX;
      if (r >= 0 && r < rows && c >= 0 && c < cols) grid[r][c] = s;
    }
    return grid;
  }
  const cols = Math.max(1, Math.round(spec.cols ?? Math.ceil(Math.sqrt(flat.length))));
  const rows = Math.ceil(flat.length / cols);
  const grid: (TopoTileSource | null)[][] = [];
  for (let r = 0; r < rows; r++) {
    const row: (TopoTileSource | null)[] = [];
    for (let c = 0; c < cols; c++) {
      row.push(flat[r * cols + c] ?? null);
    }
    grid.push(row);
  }
  return grid;
}

function tileSourceIsAsync(t: TopoTileSource | null): boolean {
  if (!t) return false;
  return isSlippyTile(t) || isGeoSurface(t) || isHeightmapSurface(t);
}


// ---------------------------------------------------------------------------
// Surface resolution & spike math
// ---------------------------------------------------------------------------
export interface ResolvedSurface {
  normAt: (nx: number, nz: number) => number;
  valueAt: (nx: number, nz: number) => number;
  range: [number, number];
  isFlat: boolean;
  /** Physical width / depth aspect ratio (cols / rows, 1.0 for square surfaces) */
  aspect?: number;
}

function buildGridSurface(
  grid: number[][],
  explicitRange?: [number, number],
  minFlatSpan = 1,
  aspect?: number,
): ResolvedSurface {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  if (rows < 2 || cols < 2) {
    return { normAt: () => 0, valueAt: () => 0, range: explicitRange ?? [0, 500], isFlat: true, aspect: 1 };
  }

  let dataMin = Infinity;
  let dataMax = -Infinity;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = grid[r][c];
      if (Number.isFinite(val)) {
        if (val < dataMin) dataMin = val;
        if (val > dataMax) dataMax = val;
      }
    }
  }
  if (!Number.isFinite(dataMin)) {
    dataMin = 0;
    dataMax = 0;
  }

  const rawSpan = dataMax - dataMin;
  const range: [number, number] = explicitRange ?? [Math.round(dataMin), Math.round(dataMax)];
  const normMin = explicitRange ? Math.min(explicitRange[0], dataMin) : dataMin;
  const normMax = explicitRange ? Math.max(explicitRange[1], dataMax) : dataMax;
  const normSpan = Math.max(minFlatSpan, normMax - normMin);
  const isFlat = rawSpan < Math.min(minFlatSpan, 0.001);

  const sampleRaw = (nx: number, nz: number) => {
    const u = Math.max(0, Math.min(1, (nx + 1) * 0.5)) * (cols - 1);
    const v = Math.max(0, Math.min(1, (nz + 1) * 0.5)) * (rows - 1);
    const c0 = Math.floor(u);
    const r0 = Math.floor(v);
    const c1 = Math.min(cols - 1, c0 + 1);
    const r1 = Math.min(rows - 1, r0 + 1);
    const tx = u - c0;
    const tz = v - r0;
    const a = grid[r0][c0];
    const b = grid[r0][c1];
    const c = grid[r1][c0];
    const d = grid[r1][c1];
    return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
  };

  return {
    valueAt: sampleRaw,
    normAt: (nx, nz) => Math.max(0, (sampleRaw(nx, nz) - normMin) / normSpan),
    range,
    isFlat,
    aspect: aspect ?? cols / rows,
  };
}

function buildFnSurface(
  fn: (x: number, z: number) => number,
  explicitRange?: [number, number],
): ResolvedSurface {
  let minV = Infinity;
  let maxV = -Infinity;
  for (let r = 0; r <= 16; r++) {
    const nz = (r / 16) * 2 - 1;
    for (let c = 0; c <= 16; c++) {
      const nx = (c / 16) * 2 - 1;
      const v = fn(nx, nz);
      if (Number.isFinite(v)) {
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
    }
  }
  if (!Number.isFinite(minV)) {
    minV = 0;
    maxV = 0;
  }
  const span = maxV - minV;
  const isFlat = span < 1e-4;
  const looksNormalized = maxV <= 1.25 && minV >= -0.25 && explicitRange !== undefined;
  const range: [number, number] =
    explicitRange ?? (looksNormalized ? [0, 1000] : [Math.round(minV), Math.round(maxV || 500)]);

  return {
    isFlat,
    range,
    normAt: (nx, nz) => {
      const v = fn(nx, nz);
      if (!Number.isFinite(v) || isFlat) return 0;
      if (looksNormalized) return Math.max(0, v);
      return (v - minV) / Math.max(1e-4, span);
    },
    valueAt: (nx, nz) => {
      const v = fn(nx, nz);
      if (!Number.isFinite(v)) return range[0];
      if (looksNormalized) return range[0] + v * (range[1] - range[0]);
      return v;
    },
  };
}

function isGeoSurface(s: TopoSurface | TopoTileSource): s is TopoGeoSurface {
  return typeof s === "object" && s !== null && !Array.isArray(s) && "type" in s && s.type === "geo";
}
function isTilesSurface(s: TopoSurface | TopoTileSource): s is TopoTilesSurface {
  return typeof s === "object" && s !== null && !Array.isArray(s) && "type" in s && s.type === "tiles";
}
function isCustomSurface(s: TopoSurface | TopoTileSource): s is TopoCustomSurface {
  return typeof s === "object" && s !== null && !Array.isArray(s) && "type" in s && s.type === "custom";
}
function isHeightmapSurface(s: TopoSurface | TopoTileSource): s is TopoHeightmapSurface {
  return typeof s === "object" && s !== null && !Array.isArray(s) && "type" in s && s.type === "heightmap";
}
function isGridSurface(s: TopoSurface | TopoTileSource): s is TopoGridSurface {
  return typeof s === "object" && s !== null && !Array.isArray(s) && "type" in s && s.type === "grid";
}

// Deterministic 2D hash & ridged multifractal terrain generator for `{ type: "custom" }` surfaces
function hash2D(ix: number, iz: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x: number, z: number, seed: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2D(x * freq, z * freq, seed + i * 31);
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return norm > 0 ? sum / norm : 0;
}

function ridgedFbm2D(x: number, z: number, seed: number, octaves: number): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1.15;
  let weight = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = valueNoise2D(x * freq, z * freq, seed + i * 53) * 2 - 1;
    let signal = 1 - Math.abs(n);
    signal *= signal * weight;
    weight = Math.max(0.15, Math.min(1, signal * 1.85));
    sum += signal * amp;
    norm += amp;
    freq *= 2.12;
    amp *= 0.48;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Generates a deterministic 2D elevation grid `{ data, range }` for a custom or
 * procedural terrain spec — the exact same data shape returned by `sampleGeoElevation`.
 */
export function generateCustomElevation(
  spec: TopoCustomSurface,
  sampleSize = 128,
): { data: number[][]; range: [number, number] } {
  if (spec.data && spec.data.length > 0) {
    let minV = Infinity;
    let maxV = -Infinity;
    for (const row of spec.data) {
      for (const v of row) {
        if (Number.isFinite(v)) {
          if (v < minV) minV = v;
          if (v > maxV) maxV = v;
        }
      }
    }
    const range: [number, number] =
      spec.range ?? [Math.round(Number.isFinite(minV) ? minV : 0), Math.round(Number.isFinite(maxV) ? maxV : 1000)];
    return { data: spec.data, range };
  }

  const [rMin, rMax] = spec.range ?? [0, 1600];
  const rSpan = Math.max(1, rMax - rMin);

  if (spec.sample) {
    const data: number[][] = [];
    let minV = Infinity;
    let maxV = -Infinity;
    for (let row = 0; row < sampleSize; row++) {
      const nz = (row / (sampleSize - 1)) * 2 - 1;
      const line: number[] = [];
      for (let col = 0; col < sampleSize; col++) {
        const nx = (col / (sampleSize - 1)) * 2 - 1;
        const v = spec.sample(nx, nz);
        const safe = Number.isFinite(v) ? v : rMin;
        if (safe < minV) minV = safe;
        if (safe > maxV) maxV = safe;
        line.push(safe);
      }
      data.push(line);
    }
    const range: [number, number] = spec.range ?? [Math.round(minV), Math.round(maxV || rMax)];
    return { data, range };
  }

  const seed = Math.round(spec.seed ?? 1);
  const roughness = Math.max(0, Math.min(1, spec.roughness ?? 0.48));
  const octaves = Math.max(1, Math.min(6, Math.round(spec.octaves ?? 5)));
  const features = spec.features ?? [];
  const hasFeatures = features.length > 0;

  const data: number[][] = [];
  let minV = Infinity;
  let maxV = -Infinity;

  for (let row = 0; row < sampleSize; row++) {
    const nz = (row / (sampleSize - 1)) * 2 - 1;
    const line: number[] = [];
    for (let col = 0; col < sampleSize; col++) {
      const nx = (col / (sampleSize - 1)) * 2 - 1;

      // Domain-warped coordinates so ridges & gullies snake like tectonic mountain ranges
      const wx = (fbm2D(nx * 1.9 + 3.1, nz * 1.9 - 1.7, seed + 17, 3) - 0.5) * 0.42;
      const wz = (fbm2D(nx * 1.9 - 2.4, nz * 1.9 + 4.3, seed + 41, 3) - 0.5) * 0.42;
      const ridgeNoise = ridgedFbm2D((nx + wx) * 2.15, (nz + wz) * 2.15, seed, octaves);
      const broadNoise = fbm2D((nx + wx * 0.5) * 1.3, (nz + wz * 0.5) * 1.3, seed + 97, 3);

      // Base tectonic relief (stronger when no explicit landforms are listed, subtle tectonic detail when landforms drive the silhouette)
      let normH = hasFeatures
        ? (0.14 + ridgeNoise * 0.46 + broadNoise * 0.16) * (0.35 + roughness * 0.9)
        : ridgeNoise * (0.55 + roughness * 0.45) + broadNoise * 0.25;

      // Compose declarative landforms (calderas, mountain spines, peaks, basins, plateaus)
      for (let i = 0; i < features.length; i++) {
        const f = features[i];
        const dx = nx - f.x;
        const dz = nz - f.z;
        const rad = Math.max(0.05, f.radius ?? 0.35);
        const hNorm = Math.abs(f.height) <= 1.5 ? f.height : f.height / rSpan;
        // Gentle organic contour wobble around feature footprints
        const edgeJitter = 1 + (broadNoise - 0.5) * 0.24 * roughness;

        if (f.kind === "caldera") {
          const r = Math.hypot(dx, dz) / (rad * edgeJitter);
          const rimW = Math.max(0.12, Math.min(0.75, f.rim ?? 0.32));
          const rimRing = Math.exp(-Math.pow((r - 1.0) / rimW, 2));
          const innerBowl = Math.exp(-Math.pow(r / 0.62, 2.4));
          const outerApron = Math.exp(-Math.pow(Math.max(0, r - 1.0) / 0.95, 1.5)) * 0.42;
          normH += hNorm * (rimRing * 0.95 + outerApron - innerBowl * 0.52);
        } else if (f.kind === "ridge") {
          const radAng = (f.angle ?? 0) * DEG;
          const ca = Math.cos(radAng);
          const sa = Math.sin(radAng);
          const lx = dx * ca + dz * sa;
          const lz = -dx * sa + dz * ca;
          const aspect = Math.max(1.2, f.aspect ?? 2.8);
          const along = lx / (rad * aspect);
          const perp = lz / (rad * 0.48 * edgeJitter);
          const spine = Math.exp(-Math.pow(Math.abs(perp), 1.25)) * Math.exp(-along * along * 1.15);
          normH += hNorm * spine * (0.78 + 0.36 * ridgeNoise);
        } else if (f.kind === "peak") {
          const r = Math.hypot(dx, dz) / (rad * edgeJitter);
          const cone = Math.exp(-Math.pow(r, 1.35));
          normH += hNorm * cone * (0.82 + 0.3 * ridgeNoise);
        } else if (f.kind === "basin") {
          const r = Math.hypot(dx, dz) / (rad * edgeJitter);
          normH -= Math.abs(hNorm) * Math.exp(-Math.pow(r, 2.1));
        } else {
          // plateau
          const r = Math.hypot(dx, dz) / (rad * edgeJitter);
          const t = Math.max(0, Math.min(1, (r - 0.62) / 0.38));
          const mesa = 1 - t * t * (3 - 2 * t);
          normH += hNorm * mesa;
        }
      }

      const rawVal = normH;
      if (rawVal < minV) minV = rawVal;
      if (rawVal > maxV) maxV = rawVal;
      line.push(rawVal);
    }
    data.push(line);
  }

  // Smoothly map generated raw range [minV..maxV] into [rMin..rMax] so peaks never flat-clip!
  const rawSpan = Math.max(1e-4, maxV - minV);
  for (let row = 0; row < sampleSize; row++) {
    const line = data[row];
    for (let col = 0; col < sampleSize; col++) {
      line[col] = rMin + ((line[col] - minV) / rawSpan) * rSpan;
    }
  }

  return { data, range: [rMin, rMax] };
}

export function resolveSyncSurface(s: TopoSurface, explicitRange?: [number, number]): ResolvedSurface {
  if (s === "flat") {
    return { normAt: () => 0, valueAt: () => 0, range: explicitRange ?? [0, 500], isFlat: true, aspect: 1 };
  }
  if (isTilesSurface(s)) {
    const layout = normalizeTileLayout(s);
    const hasAsync = layout.some((row) => row.some((t) => tileSourceIsAsync(t)));
    if (!hasAsync && layout.length > 0) {
      const maxDim = Math.max(1, layout.length, layout[0]?.length ?? 1);
      const perTileRes = Math.max(24, Math.min(128, Math.round(s.tileResolution ?? Math.floor(320 / maxDim))));
      const grids = layout.map((row) =>
        row.map((tile): number[][] | null => {
          if (!tile) return null;
          if (isCustomSurface(tile)) return generateCustomElevation(tile, perTileRes).data;
          if (Array.isArray(tile)) return tile;
          if (isGridSurface(tile)) return tile.data;
          if (typeof tile === "function") return generateCustomElevation({ type: "custom", sample: tile }, perTileRes).data;
          return null;
        }),
      );
      const stitched = combineElevationTiles(grids, {
        range: explicitRange ?? s.range,
        tileResolution: s.tileResolution,
        seamBlend: s.seamBlend,
      });
      return buildGridSurface(stitched.data, explicitRange ?? stitched.range, 1e-4, stitched.aspect);
    }
    return { normAt: () => 0, valueAt: () => 0, range: explicitRange ?? s.range ?? [0, 1000], isFlat: true, aspect: 1 };
  }
  if (isCustomSurface(s)) {
    const gen = generateCustomElevation(s, 128);
    return buildGridSurface(gen.data, explicitRange ?? gen.range, 15, 1);
  }
  if (typeof s === "function") return buildFnSurface(s, explicitRange);
  if (Array.isArray(s)) return buildGridSurface(s, explicitRange, 1e-4);
  if (isGridSurface(s)) return buildGridSurface(s.data, explicitRange ?? s.range, 1e-4);
  return { normAt: () => 0, valueAt: () => 0, range: explicitRange ?? [0, 1000], isFlat: true, aspect: 1 };
}

/** Fetch, decode, and seamlessly stitch N tiles (`TopoTilesSurface`) into one continuous undistorted elevation grid. */
export async function sampleTilesElevation(
  spec: TopoTilesSurface,
): Promise<{ data: number[][]; range: [number, number]; cols: number; rows: number; aspect: number }> {
  const layout = normalizeTileLayout(spec);
  // Before any tile is fetched, so that a surface missing one URL requests nothing.
  for (const tile of layout.flat()) {
    if (tile && (isSlippyTile(tile) || isGeoSurface(tile))) requireTileUrl(tile.tileUrl);
  }
  const rows = layout.length;
  const cols = rows > 0 ? Math.max(...layout.map((r) => r.length), 0) : 0;
  const maxDim = Math.max(1, rows, cols);
  const perTileRes = Math.max(24, Math.min(128, Math.round(spec.tileResolution ?? Math.floor(320 / maxDim))));

  const resolvedGrids: (number[][] | null)[][] = await Promise.all(
    layout.map((row) =>
      Promise.all(
        row.map(async (tile): Promise<number[][] | null> => {
          if (!tile) return null;
          if (isSlippyTile(tile)) {
            const template = requireTileUrl(tile.tileUrl);
            const url = template
              .replace("{z}", String(tile.z))
              .replace("{x}", String(tile.x))
              .replace("{y}", String(tile.y));
            const res = await sampleHeightmapImage(
              { type: "heightmap", src: url, encoding: tile.encoding ?? "terrarium" },
              perTileRes,
            );
            return res.data;
          }
          if (isGeoSurface(tile)) {
            const res = await sampleGeoElevation(tile, perTileRes);
            return res.data;
          }
          if (isHeightmapSurface(tile)) {
            const res = await sampleHeightmapImage(tile, perTileRes);
            return res.data;
          }
          if (isCustomSurface(tile)) {
            return generateCustomElevation(tile, perTileRes).data;
          }
          if (Array.isArray(tile)) return tile;
          if (isGridSurface(tile)) return tile.data;
          if (typeof tile === "function") {
            return generateCustomElevation({ type: "custom", sample: tile }, perTileRes).data;
          }
          return null;
        }),
      ),
    ),
  );

  return combineElevationTiles(resolvedGrids, {
    range: spec.range,
    tileResolution: spec.tileResolution,
    seamBlend: spec.seamBlend,
  });
}

export interface LoadedElevation {
  data: number[][];
  range: [number, number];
  aspect: number;
}

/** A surface that has to fetch images: the key that names what it fetches, and the fetch. */
export function asyncElevation(s: TopoSurface): { key: string; load: () => Promise<LoadedElevation> } | null {
  if (typeof s !== "object" || Array.isArray(s)) return null;
  if (isGeoSurface(s)) {
    return { key: JSON.stringify(s), load: async () => ({ ...(await sampleGeoElevation(s)), aspect: 1 }) };
  }
  if (isHeightmapSurface(s)) {
    return { key: JSON.stringify(s), load: async () => ({ ...(await sampleHeightmapImage(s, 128)), aspect: 1 }) };
  }
  if (isTilesSurface(s) && normalizeTileLayout(s).some((row) => row.some(tileSourceIsAsync))) {
    return { key: JSON.stringify(s), load: () => sampleTilesElevation(s) };
  }
  return null;
}

/** The loaded grid as a surface. A geo patch flatter than 25 m is not stretched to full relief. */
export function resolveLoadedSurface(s: TopoSurface, loaded: LoadedElevation, explicitRange?: [number, number]): ResolvedSurface {
  const minSpan = typeof s === "object" && !Array.isArray(s) && isGeoSurface(s) ? 25 : 1;
  return buildGridSurface(loaded.data, explicitRange ?? loaded.range, minSpan, loaded.aspect);
}

export interface NormalizedSpike {
  wx: number;
  wz: number;
  amplitude: number;
  radiusWorld: number;
  sharpness: number;
  harmonics: number;
  gauge: boolean;
  label?: string;
  tone: TopoTone;
}

// Mirrors the exact Evangelion sharp cusp GLSL spike formula so markers & clearance match 1:1
export function evalSpikesAt(wx: number, wz: number, spikes: NormalizedSpike[], blend = 1) {
  if (blend <= 0.0001) return 0;
  let total = 0;
  for (let i = 0; i < spikes.length; i++) {
    const sp = spikes[i];
    const amp = sp.amplitude * blend;
    if (amp <= 0.0001) continue;
    const sig = Math.max(0.12, sp.radiusWorld);
    const sharp = Math.max(0.45, Math.min(1.4, sp.sharpness));
    const dx = wx - sp.wx;
    const dz = wz - sp.wz;
    const rMain = Math.hypot(dx * 2.25, dz * 1.15);
    let h = Math.exp(-Math.pow(rMain / (sig * 0.22), sharp));
    h += 0.12 * Math.exp(-Math.hypot(dx, dz) / (sig * 0.78));
    if (sp.harmonics > 0.5) {
      const r1 = Math.hypot((dx + sig * 0.34) * 2.25, (dz - sig * 0.24) * 1.35);
      const r2 = Math.hypot((dx - sig * 0.3) * 2.25, (dz - sig * 0.14) * 1.35);
      const r3 = Math.hypot((dx + sig * 0.18) * 2.15, (dz + sig * 0.26) * 1.35);
      const r4 = Math.hypot((dx - sig * 0.46) * 2.1, (dz + sig * 0.12) * 1.35);
      h += 0.54 * Math.exp(-Math.pow(r1 / (sig * 0.15), sharp));
      h += 0.44 * Math.exp(-Math.pow(r2 / (sig * 0.14), sharp));
      h += 0.34 * Math.exp(-Math.pow(r3 / (sig * 0.14), sharp));
      h += 0.22 * Math.exp(-Math.pow(r4 / (sig * 0.13), sharp));
    }
    total += amp * h;
  }
  return total;
}

/**
 * Evangelion 24fps eruption curve (from https://i.imgur.com/Y9WPYt1.mp4):
 * - 0..45ms: brief crisp 14% precursor twitch
 * - 45..135ms: rapid snap-up to 94%
 * - 135..195ms: hard lock to 100% (stays dead-still, zero rubber bounce)
 */
export function spikeEruptionCurve(elapsedSec: number): number {
  if (elapsedSec <= 0) return 0;
  if (elapsedSec < 0.045) return 0.14 * (elapsedSec / 0.045);
  if (elapsedSec < 0.135) {
    const t = (elapsedSec - 0.045) / 0.09;
    return 0.14 + 0.8 * (1 - (1 - t) * (1 - t));
  }
  if (elapsedSec < 0.195) {
    const t = (elapsedSec - 0.135) / 0.06;
    return 0.94 + 0.06 * t;
  }
  return 1;
}
// ---------------------------------------------------------------------------
// Theme skins (unified cartographic & zone palette across all 3 themes)
// ---------------------------------------------------------------------------
export interface TopoCartoSkin {
  bedDark: string;
  bedMid: string;
  bedBright: string;
  lineMicro: string;
  linePrimary: string;
  lineIndex: string;
  lineVein: string;
  glow: string;
  regTick: string;
  grainTint: [number, number, number];
  /** [veinWeight, glowWeight, grainAmp, pad] */
  params: [number, number, number, number];
}

export interface TopoSkin {
  bg: string;
  floorTint: string;
  lineLow: string;
  lineHigh: string;
  lineMajor: string;
  gridMajor: string;
  gridTick: string;
  frame: string;
  heatLow: string;
  heatMid: string;
  heatHigh: string;
  stackGrid: string;
  carto: TopoCartoSkin;
  tones: Record<TopoTone, string>;
}

/** Parse #rrggbb directly into [0..1] display-referred RGB (bypassing THREE.Color SRGBToLinear for direct ShaderMaterial output). */
export function setSrgbVec3(target: THREE.Vector3, hex: string): THREE.Vector3 {
  const n = Number.parseInt(hex.slice(1), 16);
  return target.set(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export const VIEW_ANGLES: Record<TopoViewPreset, { pitch: number; dist: number; targetY: number }> = {
  "3d": { pitch: 38, dist: 6.4, targetY: 0.25 },
  top: { pitch: 88.5, dist: 6.2, targetY: 0.0 },
  low: { pitch: 22, dist: 5.6, targetY: 0.35 },
  stack: { pitch: 24, dist: 11.4, targetY: 1.75 },
};

// ---------------------------------------------------------------------------
// GLSL Shaders
// ---------------------------------------------------------------------------
export const SURFACE_VERT = /* glsl */ `
  attribute float aNormH;
  varying vec3 vWorldPos;
  varying float vNormH;
  varying float vSpikeH;

  uniform float uReliefScale;
  uniform int uSpikeCount;
  uniform vec4 uSpikePos[${MAX_SPIKES}];    // x, z, amplitude, radiusWorld
  uniform vec4 uSpikeParams[${MAX_SPIKES}]; // sharpness, harmonics, pad, pad
  uniform float uSpikeBlend;

  void main() {
    vec3 pos = position;
    float baseY = aNormH * uReliefScale;

    float spikeY = 0.0;
    if (uSpikeBlend > 0.0005) {
      for (int i = 0; i < ${MAX_SPIKES}; i++) {
        if (i >= uSpikeCount) break;
        vec2 sc = uSpikePos[i].xy;
        float amp = uSpikePos[i].z * uSpikeBlend;
        float sig = max(0.12, uSpikePos[i].w);
        float sharp = clamp(uSpikeParams[i].x, 0.45, 1.4);
        float harm = uSpikeParams[i].y;

        vec2 d = pos.xz - sc;
        float rMain = length(vec2(d.x * 2.25, d.y * 1.15));
        float h = exp(-pow(rMain / (sig * 0.22), sharp));
        h += 0.12 * exp(-length(d) / (sig * 0.78));

        if (harm > 0.5) {
          float r1 = length(vec2((d.x + sig * 0.34) * 2.25, (d.y - sig * 0.24) * 1.35));
          float r2 = length(vec2((d.x - sig * 0.30) * 2.25, (d.y - sig * 0.14) * 1.35));
          float r3 = length(vec2((d.x + sig * 0.18) * 2.15, (d.y + sig * 0.26) * 1.35));
          float r4 = length(vec2((d.x - sig * 0.46) * 2.10, (d.y + sig * 0.12) * 1.35));
          h += 0.54 * exp(-pow(r1 / (sig * 0.15), sharp));
          h += 0.44 * exp(-pow(r2 / (sig * 0.14), sharp));
          h += 0.34 * exp(-pow(r3 / (sig * 0.14), sharp));
          h += 0.22 * exp(-pow(r4 / (sig * 0.13), sharp));
        }
        spikeY += amp * h;
      }
    }

    pos.y = baseY + spikeY;
    vNormH = aNormH;
    vSpikeH = spikeY;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const SURFACE_FRAG = /* glsl */ `
  precision highp float;

  varying vec3 vWorldPos;
  varying float vNormH;
  varying float vSpikeH;

  uniform vec3 uBg;
  uniform vec3 uFloorTint;
  uniform vec3 uLineLow;
  uniform vec3 uGridMajor;
  uniform vec3 uGridTick;
  uniform vec3 uFrame;
  // Unified theme-driven cartographic contour palette (display-referred RGB)
  uniform vec3 uBedDark;
  uniform vec3 uBedMid;
  uniform vec3 uBedBright;
  uniform vec3 uLineMicro;
  uniform vec3 uLinePrimary;
  uniform vec3 uLineIndex;
  uniform vec3 uLineVein;
  uniform vec3 uGlow;
  uniform vec3 uRegTick;
  uniform vec3 uGrainTint;
  uniform vec4 uCartoParams; // x = veinWeight, y = glowWeight, z = grainAmp, w = pad
  uniform float uContourLevels;
  uniform float uWaterLevel; // normalized [0..1] cutoff, or -1.0 when disabled
  uniform float uIsFlat;
  uniform float uShowFrame;
  uniform float uAlpha;
  uniform vec2 uPlaneHalf;   // real undistorted world-space half-dimensions (halfW, halfD)

  // Unified GPU SDF zones (up to 8 arbitrary custom polygons, concave/convex, circles or radials)
  uniform int uZoneCount;
  uniform sampler2D uZoneSdfA;              // zones 0..3 signed distances in normalized [-1..1] plane units
  uniform sampler2D uZoneSdfB;              // zones 4..7 signed distances in normalized [-1..1] plane units
  uniform vec4 uZoneStyle[${MAX_ZONES}];    // r, g, b, opacity
  uniform float uZoneContour[${MAX_ZONES}]; // 1.0 = contour-aware, 0.0 = strict geometric

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbmGsi(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * vnoise(p);
      p = p * 2.07 + vec2(13.7, -7.3);
      a *= 0.5;
    }
    return v;
  }

  float sampleZoneSd(int idx, vec2 uv) {
    vec4 s = idx < 4 ? texture2D(uZoneSdfA, uv) : texture2D(uZoneSdfB, uv);
    int ch = idx < 4 ? idx : idx - 4;
    if (ch == 0) return s.r;
    if (ch == 1) return s.g;
    if (ch == 2) return s.b;
    return s.a;
  }

  void main() {
    float rawH = vNormH + vSpikeH * 0.42;
    float effH = clamp(rawH, 0.0, 1.25);
    // Normalized [0..1] surface UV across the real undistorted terrain slab
    vec2 sectorUv = vWorldPos.xz / (uPlaneHalf * 2.0) + 0.5;

    vec3 dpdx = dFdx(vWorldPos);
    vec3 dpdy = dFdy(vWorldPos);
    vec3 n = normalize(cross(dpdx, dpdy));
    float slope = clamp(1.0 - abs(n.y), 0.0, 1.0);
    float light = clamp(dot(n, normalize(vec3(0.32, 0.9, 0.28))), 0.0, 1.0);

    // Optional water / basin black cutout with razor-sharp gradient-guarded coastline contour
    float waterMask = 0.0;
    float shoreLine = 0.0;
    if (uWaterLevel >= 0.0 && uIsFlat < 0.5) {
      float coastWobble = (fbmGsi(vWorldPos.xz * 2.2) - 0.5) * 0.012;
      float wDepth = uWaterLevel - (rawH + coastWobble);
      float rawWf = fwidth(wDepth);
      float wf = max(rawWf, 0.00015);
      waterMask = smoothstep(-wf * 0.6, wf * 0.8, wDepth);
      float shoreGuard = smoothstep(0.00025, 0.0018, rawWf);
      shoreLine = (1.0 - smoothstep(0.0, wf * 1.45, abs(wDepth))) * shoreGuard;
    }

    // 1. Base surface tint
    vec3 col = mix(uBg, uFloorTint, 0.36 + 0.34 * light + 0.22 * clamp(effH, 0.0, 1.0));

    // 2. Topographic contours (or flat datum architectural grid when uIsFlat >= 0.5)
    if (uIsFlat < 0.5) {
      // === UNIFIED MULTI-TIER GSI CARTOGRAPHIC CONTOUR ENGINE ===
      // Every layer (micro-contours, index contours, cartographic veins, density glow) scales with uContourLevels (STEP)
      float stepDensity = clamp((uContourLevels - 8.0) / 36.0, 0.0, 1.0);
      float trueElevGrad = fwidth(rawH);
      float slopeGuard = smoothstep(0.00015, 0.0014, trueElevGrad);
      float wobbleScale = clamp(0.42 / max(6.0, uContourLevels), 0.007, 0.022);
      float nWarp = fbmGsi(vWorldPos.xz * mix(2.0, 4.2, stepDensity));
      float nFine = vnoise(vWorldPos.xz * mix(7.0, 14.0, stepDensity));
      float gsiH = rawH + ((nWarp - 0.5) * wobbleScale + (nFine - 0.5) * wobbleScale * 0.25) * slopeGuard;

      // Tier 1: Sub-interval micro-contours (tracks uContourLevels 3x, density-weighted by stepDensity)
      float microBand = gsiH * (uContourLevels * 3.0);
      float rawMicroF = fwidth(microBand);
      float microGuard = smoothstep(0.0014, 0.009, rawMicroF) * slopeGuard;
      float microDist = abs(fract(microBand - 0.5) - 0.5) / max(rawMicroF, 0.0005);
      float microLine = (1.0 - min(microDist / 1.02, 1.0)) * microGuard;

      // Tier 2: Primary step-interval index contours
      float hBand = gsiH * uContourLevels;
      float rawCF = fwidth(hBand);
      float cGuard = smoothstep(0.0008, 0.006, rawCF) * slopeGuard;
      float cDistLine = abs(fract(hBand - 0.5) - 0.5) / max(rawCF, 0.0005);
      float cLine = (1.0 - min(cDistLine / 1.18, 1.0)) * cGuard;

      // Tier 3: Bold major index contours
      float mBand = gsiH * (uContourLevels * 0.25);
      float rawMCF = fwidth(mBand);
      float mGuard = smoothstep(0.0004, 0.003, rawMCF) * slopeGuard;
      float mCDist = abs(fract(mBand - 0.5) - 0.5) / max(rawMCF, 0.0005);
      float mCLine = (1.0 - min(mCDist / 1.38, 1.0)) * mGuard;

      // Branching cartographic road/valley filaments — frequency & intensity scale smoothly with STEP
      float veinScale = mix(0.85, 2.75, stepDensity);
      float vField1 = fbmGsi(vWorldPos.xz * veinScale + vec2(rawH * 1.1, -rawH * 0.9));
      float vField2 = fbmGsi(vWorldPos.xz * (veinScale * 2.05) + vec2(-rawH * 0.8 + 4.3, rawH * 1.2 - 2.1));
      float vf1 = max(fwidth(vField1), 0.002);
      float vf2 = max(fwidth(vField2), 0.002);
      float vein1 = 1.0 - smoothstep(0.0, vf1 * 1.55, abs(vField1 - 0.5));
      float vein2 = (1.0 - smoothstep(0.0, vf2 * 1.3, abs(vField2 - 0.5))) * stepDensity * 0.72;
      float artery = clamp(vein1 + vein2, 0.0, 1.0) * uCartoParams.x;

      // Density-driven topographic bed — tight & quiet at coarse step, lush & luminous at fine step
      float lineDensity = clamp(
        rawCF * 1.75 + slope * mix(0.16, 0.54, stepDensity) + artery * mix(0.06, 0.28, stepDensity),
        0.0,
        1.0
      );
      col = mix(uBedDark, uBedMid, mix(0.14, 0.32, stepDensity) + mix(0.48, 0.68, stepDensity) * lineDensity);
      col = mix(col, uBedBright, smoothstep(0.58, 1.0, lineDensity) * mix(0.14, 0.40, stepDensity));

      // Crisp 3-tier contours + step-responsive branching cartographic veins + active spike phosphor surge
      float spikeHot = smoothstep(0.12, 1.35, vSpikeH);
      vec3 primaryCol = mix(uLinePrimary, uLineIndex * 1.24, spikeHot);
      vec3 indexCol = mix(uLineIndex, uLineIndex * 1.28 + vec3(0.08), spikeHot);
      col = mix(col, uLineMicro, microLine * mix(0.24, 0.78, stepDensity));
      col = mix(col, primaryCol, cLine * mix(0.90, 1.0, spikeHot));
      col = mix(col, indexCol, mCLine * mix(0.94, 1.0, spikeHot));
      col = mix(col, uLineVein, artery * mix(0.20, 0.78, stepDensity));

      // Tight local optical glow scaled by stepDensity, crowding, active spike energy & theme glow weight
      float hotSpot = clamp((microLine * 0.38 + cLine * 0.55 + artery * 0.50) * lineDensity, 0.0, 1.0);
      col += uGlow * hotSpot * mix(0.16, 0.46, stepDensity) * uCartoParams.y;
      col += (uLinePrimary * 0.42 + uGlow * 0.65) * spikeHot * (0.18 + 0.58 * max(cLine, mCLine)) * uCartoParams.y;

      // Subtle film grain & sparse optical registration ticks
      float grain = (hash21(floor(gl_FragCoord.xy)) - 0.5) * uCartoParams.z;
      col += uGrainTint * grain;

      // Optical '+' registration ticks strictly on the flat y=0 datum plane below the contours (never lifted onto peaks/slopes)
      vec3 rayDir = vWorldPos - cameraPosition;
      if (cameraPosition.y > 0.01 && rayDir.y < -0.001) {
        float tPlane = -cameraPosition.y / rayDir.y;
        vec2 flatXZ = cameraPosition.xz + rayDir.xz * tPlane;
        float insideFlat = step(abs(flatXZ.x), uPlaneHalf.x) * step(abs(flatXZ.y), uPlaneHalf.y);
        vec2 flatUv = flatXZ / (uPlaneHalf * 2.0) + 0.5;
        vec2 regCoord = flatUv * 4.0;
        vec2 regF = max(fwidth(regCoord), vec2(0.0006));
        vec2 regD = abs(fract(regCoord - 0.5) - 0.5) / regF;
        vec2 regFrac = abs(fract(regCoord - 0.5) - 0.5);
        float regTick = max(
          (1.0 - min(regD.y / 0.95, 1.0)) * step(regFrac.x, 0.024),
          (1.0 - min(regD.x / 0.95, 1.0)) * step(regFrac.y, 0.024)
        );
        // Strictly reveal on the flat lowlands below the mountain; occluded cleanly by elevated terrain & contour lines
        float flatSurfaceMask = (1.0 - smoothstep(0.07, 0.22, rawH)) * (1.0 - smoothstep(0.12, 0.30, slope));
        float underLines = 1.0 - clamp(max(cLine, mCLine) * 1.15, 0.0, 1.0);
        col = mix(col, uRegTick, regTick * insideFlat * flatSurfaceMask * underLines * 0.48);
      }
    } else {
      // Flat datum plane: crisp architectural grid + spike contours if erupting
      vec2 mCoord = sectorUv * 8.0;
      vec2 mF = max(fwidth(mCoord), vec2(0.0005));
      vec2 mDist = abs(fract(mCoord - 0.5) - 0.5) / mF;
      float majorGrid = 1.0 - min(min(mDist.x, mDist.y), 1.0);
      vec2 mFrac = abs(fract(mCoord - 0.5) - 0.5);
      float crossH = (1.0 - min(mDist.y / 0.95, 1.0)) * step(mFrac.x, 0.036);
      float crossV = (1.0 - min(mDist.x / 0.95, 1.0)) * step(mFrac.y, 0.036);
      float majorTick = max(crossH, crossV);

      vec2 fineC = sectorUv * 32.0;
      vec2 fineF = max(fwidth(fineC), vec2(0.0005));
      vec2 fineD = abs(fract(fineC - 0.5) - 0.5) / fineF;
      float fineGrid = 1.0 - min(min(fineD.x, fineD.y), 1.0);

      col = mix(col, uGridMajor, fineGrid * 0.42);
      col = mix(col, uLineLow, majorGrid * 0.65);
      col = mix(col, uGridTick, majorTick * 0.64);

      if (vSpikeH > 0.01) {
        float hBand = rawH * uContourLevels;
        float rawCF = fwidth(hBand);
        float cLine = (1.0 - min(abs(fract(hBand - 0.5) - 0.5) / max(rawCF, 0.0005) / 1.15, 1.0))
          * smoothstep(0.0008, 0.006, rawCF);
        col = mix(col, uLinePrimary, cLine * 0.9);
      }
    }

    // Apply dead-black water cutout + glowing shoreline contour
    if (waterMask > 0.01) {
      col = mix(col, uBg, waterMask);
    }
    if (shoreLine > 0.01 && uWaterLevel >= 0.0) {
      vec3 shoreCol = mix(uLineIndex, vec3(1.0), 0.18);
      col = mix(col, shoreCol, shoreLine * 0.92);
    }

    // 3. Unified GPU-SDF luminous zone pass (custom polygons, contour-aware edges, glowing overlaps & bold borders)
    if (uZoneCount > 0) {
      vec2 zoneUv = clamp(sectorUv, 0.0, 1.0);
      float mapLuma = clamp(
        mix(dot(col, vec3(0.2126, 0.7152, 0.0722)), max(col.r, max(col.g, col.b)), 0.48),
        0.0,
        1.15
      );
      vec3 gelScreen = vec3(0.0);
      float gelCoverage = 0.0;
      float overlapCount = 0.0;
      vec3 zoneBorderAccum = vec3(0.0);
      float zoneBorderMask = 0.0;

      for (int i = 0; i < ${MAX_ZONES}; i++) {
        if (i >= uZoneCount) break;
        vec3 zCol = uZoneStyle[i].rgb;
        float zOp = uZoneStyle[i].a;
        float cAware = uZoneContour[i] * (1.0 - uIsFlat);

        float sd = sampleZoneSd(i, zoneUv);
        float cSd = sd - (rawH - 0.46) * 0.042 * cAware;
        float sf = max(fwidth(cSd), 0.0014);

        float fillMask = 1.0 - smoothstep(-sf * 0.85, sf * 0.85, cSd);
        float borderLine = 1.0 - smoothstep(1.9, 3.1, abs(cSd) / sf);
        float innerRim = fillMask * smoothstep(-0.085, 0.0, cSd);

        if (fillMask > 0.01) {
          // Topographic contours shine brightly through the zone in a luminous tint of the zone hue
          vec3 litLines = mix(zCol, vec3(0.92, 0.97, 1.0), 0.44) * mapLuma;
          float baseWash = mix(0.14, 0.24, uIsFlat);
          vec3 gelWash = zCol * (baseWash + 0.26 * innerRim + 0.14 * light) * clamp(zOp * 1.4, 0.25, 0.85);
          vec3 zContrib = clamp(gelWash + litLines * (0.68 + 0.24 * innerRim), 0.0, 1.0) * fillMask;
          // Screen-style accumulation so overlapping zones glow brighter instead of turning muddy
          gelScreen = 1.0 - (1.0 - gelScreen) * (1.0 - zContrib);
          gelCoverage = max(gelCoverage, fillMask);
          overlapCount += fillMask;
        }

        float borderStr = borderLine * 0.96;
        if (borderStr > 0.01) {
          zoneBorderAccum = zoneBorderMask > 0.01
            ? mix(zoneBorderAccum, zCol * 1.22, borderStr)
            : zCol * 1.22;
          zoneBorderMask = max(zoneBorderMask, borderStr);
        }
      }

      if (gelCoverage > 0.01) {
        float overlapBoost = smoothstep(1.05, 1.85, overlapCount) * 0.20;
        col = mix(col, gelScreen + vec3(overlapBoost) * gelScreen, gelCoverage * 0.88);
      }

      if (zoneBorderMask > 0.01) {
        col = mix(col, min(zoneBorderAccum, vec3(1.18)), zoneBorderMask * 0.96);
      }
    }

    // 4. Optional architectural perimeter frame + edge scale notches
    if (uShowFrame > 0.5) {
      vec2 edgeD = min(sectorUv, 1.0 - sectorUv);
      float minEdge = min(edgeD.x, edgeD.y);
      float ef = max(fwidth(minEdge), 0.0005);
      float rim = 1.0 - smoothstep(0.0, ef * 1.65, minEdge);
      col = mix(col, uFrame, rim * 0.92);

      vec2 tickC = sectorUv * 40.0;
      vec2 tickF = max(fwidth(tickC), vec2(0.0005));
      vec2 tickD = abs(fract(tickC - 0.5) - 0.5) / tickF;
      float tickX = 1.0 - min(tickD.x, 1.0);
      float tickY = 1.0 - min(tickD.y, 1.0);
      float onTB = 1.0 - smoothstep(0.016, 0.02, edgeD.y);
      float onLR = 1.0 - smoothstep(0.016, 0.02, edgeD.x);
      float edgeNotch = max(tickX * onTB, tickY * onLR);
      col = mix(col, uGridTick, edgeNotch * 0.65);
    }

    gl_FragColor = vec4(col, uAlpha);
  }
`;
// Stacked Layer Shader
export const LAYER_VERT = /* glsl */ `
  attribute float aNormH;
  varying vec2 vUv;
  varying float vNormH;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vNormH = aNormH;
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const LAYER_FRAG = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying float vNormH;
  varying vec3 vLocalPos;

  uniform int uLayerKind; // 0 = heatmap, 1 = grid, 2 = contours
  uniform vec3 uColLow;
  uniform vec3 uColMid;
  uniform vec3 uColHigh;
  uniform float uDensity;
  uniform float uOpacity;

  void main() {
    vec2 edgeD = min(vUv, 1.0 - vUv);
    float minEdge = min(edgeD.x, edgeD.y);
    float ef = max(fwidth(minEdge), 0.0005);
    float border = 1.0 - smoothstep(0.0, ef * 1.8, minEdge);

    if (uLayerKind == 0) {
      float h = clamp(vNormH, 0.0, 1.0);
      vec3 c = mix(uColLow, uColMid, smoothstep(0.05, 0.52, h));
      c = mix(c, uColHigh, smoothstep(0.48, 0.96, h));

      float bands = h * uDensity;
      float bf = max(fwidth(bands), 0.001);
      float bDist = abs(fract(bands - 0.5) - 0.5) / bf;
      float bLine = 1.0 - min(bDist / 1.2, 1.0);
      c = mix(c, uColHigh * 1.15, bLine * 0.52);
      c = mix(c, uColHigh, border * 0.85);

      float alpha = clamp((0.36 + 0.56 * h + bLine * 0.25 + border * 0.5) * uOpacity, 0.0, 0.94);
      gl_FragColor = vec4(c, alpha);
      return;
    }

    if (uLayerKind == 1) {
      vec2 gCoord = vUv * uDensity;
      vec2 gF = max(fwidth(gCoord), vec2(0.0006));
      vec2 gDist = abs(fract(gCoord - 0.5) - 0.5) / gF;
      float line = 1.0 - min(min(gDist.x, gDist.y), 1.0);

      vec2 mFrac = abs(fract(gCoord - 0.5) - 0.5);
      float crossH = (1.0 - min(gDist.y / 1.05, 1.0)) * step(mFrac.x, 0.048);
      float crossV = (1.0 - min(gDist.x / 1.05, 1.0)) * step(mFrac.y, 0.048);
      float tick = max(crossH, crossV);

      float mask = clamp(line * 0.72 + tick * 0.85 + border * 0.95, 0.0, 1.0);
      float plate = 0.045;
      float alpha = clamp((plate + mask) * uOpacity, 0.0, 0.95);
      if (alpha < 0.01) discard;
      vec3 c = mix(uColMid, uColHigh, clamp(tick + border, 0.0, 1.0));
      gl_FragColor = vec4(c, alpha);
      return;
    }

    float h = clamp(vNormH, 0.0, 1.0);
    float bands = h * uDensity;
    float bf = max(fwidth(bands), 0.001);
    float bDist = abs(fract(bands - 0.5) - 0.5) / bf;
    float bLine = 1.0 - min(bDist / 1.25, 1.0);
    float mask = clamp(bLine * 0.88 + border * 0.78, 0.0, 1.0);
    float alpha = clamp((0.05 + mask) * uOpacity, 0.0, 0.92);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(uColMid, uColHigh, h), alpha);
  }
`;

// ---------------------------------------------------------------------------
// Geometry & formatting helpers
// ---------------------------------------------------------------------------
export function formatLatLng(lat: number, lng: number) {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}°${ns} ${Math.abs(lng).toFixed(2)}°${ew}`;
}

export function buildMarkerGeometry(shape: TopoMarkerShape): {
  edges: THREE.BufferGeometry;
  core: THREE.BufferGeometry;
} {
  if (shape === "diamond") {
    const g = new THREE.OctahedronGeometry(0.22, 0);
    g.scale(0.82, 1.4, 0.82);
    return { edges: new THREE.EdgesGeometry(g), core: g };
  }
  if (shape === "ring") {
    const g = new THREE.TorusGeometry(0.22, 0.024, 6, 20);
    return { edges: new THREE.EdgesGeometry(g), core: g };
  }
  if (shape === "pin") {
    const g = new THREE.OctahedronGeometry(0.11, 0);
    return { edges: new THREE.EdgesGeometry(g), core: g };
  }
  const g = new THREE.OctahedronGeometry(0.28, 0);
  return { edges: new THREE.EdgesGeometry(g), core: g };
}

export function buildFootprintReticle(radius: number, locked: boolean): THREE.BufferGeometry {
  const segs: number[] = [];
  const steps = 24;
  const addCircle = (r: number) => {
    for (let i = 0; i < steps; i++) {
      const a0 = (i / steps) * Math.PI * 2;
      const a1 = ((i + 1) / steps) * Math.PI * 2;
      segs.push(Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r);
    }
  };
  addCircle(radius);
  if (locked) addCircle(radius * 0.5);
  const arm = radius * 1.4;
  segs.push(-arm, 0, 0, arm, 0, 0, 0, 0, -arm, 0, 0, arm);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(segs, 3));
  return geo;
}

/**
 * Builds the iconic vertical graduated red measurement gauge beside an active Evangelion spike
 * (observed in https://i.imgur.com/Y9WPYt1.mp4 at 3.3s–4.5s: spine + fine minor ticks + bold major bars + base chevron).
 */
export function buildSpikeGaugeGeometry(x: number, z: number, yBot: number, yTop: number): THREE.BufferGeometry {
  const segs: number[] = [];
  const h = Math.max(0.5, yTop - yBot);
  // Main vertical spine
  segs.push(x, yBot, z, x, yTop, z);

  // Minor + major horizontal graduations extending to the right (+X) and subtle left notch
  const tickSteps = 20;
  for (let i = 0; i <= tickSteps; i++) {
    const y = yBot + (i / tickSteps) * h;
    const isMajor = i % 4 === 0;
    const rightLen = isMajor ? 0.24 : 0.095;
    const leftLen = isMajor ? 0.07 : 0;
    segs.push(x - leftLen, y, z, x + rightLen, y, z);
    if (isMajor) {
      // Double-thickness major bar for strong CRT presence
      segs.push(x, y + 0.018, z, x + rightLen, y + 0.018, z);
    }
  }

  // Base datum chevron / triangle marker
  segs.push(x - 0.09, yBot - 0.04, z, x + 0.14, yBot - 0.04, z);
  segs.push(x, yBot - 0.04, z, x + 0.14, yBot + 0.07, z);
  segs.push(x + 0.14, yBot - 0.04, z, x + 0.14, yBot + 0.07, z);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(segs, 3));
  return geo;
}

export interface ResolvedZone {
  key: string;
  label?: string;
  kind: TopoZoneShape;
  px: number;
  pz: number;
  rad: number;
  polyPts: [number, number][] | null;
  cornerRadius: number;
  sectors: number;
  contourAware: boolean;
  opacity: number;
  tone?: TopoTone;
  color?: string;
  seed: number;
}

/** Exact signed distance to any simple 2D polygon (concave or convex) in normalized [-1..1] plane space. */
function sdPolygon2D(px: number, pz: number, pts: [number, number][]): number {
  const n = pts.length;
  let minDistSq = Infinity;
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[j][0];
    const bz = pts[j][1];
    if ((az > pz) !== (bz > pz) && px < ((bx - ax) * (pz - az)) / (bz - az) + ax) {
      inside = !inside;
    }
    const ex = bx - ax;
    const ez = bz - az;
    const wx = px - ax;
    const wz = pz - az;
    const denom = ex * ex + ez * ez;
    const t = denom > 1e-10 ? Math.max(0, Math.min(1, (wx * ex + wz * ez) / denom)) : 0;
    const dx = wx - ex * t;
    const dz = wz - ez * t;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDistSq) minDistSq = dSq;
  }
  const d = Math.sqrt(minDistSq);
  return inside ? -d : d;
}

/** Signed distance for a stepped serrated radial sector footprint in normalized [-1..1] plane space. */
function sdRadial2D(
  px: number,
  pz: number,
  cx: number,
  cz: number,
  rad: number,
  sectors: number,
  seed: number,
): number {
  const dx = px - cx;
  const dz = pz - cz;
  const dist = Math.hypot(dx, dz);
  const theta = Math.atan2(dz, dx);
  const normA = ((theta / (Math.PI * 2)) % 1 + 1) % 1;
  const secIdx = Math.floor(normA * sectors);
  const hRaw = Math.sin(secIdx * 12.9898 + seed * 78.233) * 43758.5453;
  const hStep = hRaw - Math.floor(hRaw);
  const effRad = rad * (0.76 + 0.3 * hStep);
  return dist - effRad;
}

/** Bakes up to 8 arbitrary custom polygon / circle / radial zone SDFs into two RGBA16F DataTextures. */
export function bakeZoneSdfBuffers(
  zones: ResolvedZone[],
  bufA: Uint16Array,
  bufB: Uint16Array,
  size = ZONE_SDF_SIZE,
) {
  const farHalf = THREE.DataUtils.toHalfFloat(2.0);
  bufA.fill(farHalf);
  bufB.fill(farHalf);

  const count = Math.min(MAX_ZONES, zones.length);
  if (count === 0) return;

  for (let zi = 0; zi < count; zi++) {
    const z = zones[zi];
    const target = zi < 4 ? bufA : bufB;
    const ch = zi < 4 ? zi : zi - 4;
    const cr = z.cornerRadius;

    for (let row = 0; row < size; row++) {
      const pz = ((row + 0.5) / size) * 2 - 1;
      const rowOff = row * size * 4;
      for (let col = 0; col < size; col++) {
        const px = ((col + 0.5) / size) * 2 - 1;
        let sd: number;
        if (z.kind === "polygon" && z.polyPts && z.polyPts.length >= 3) {
          sd = sdPolygon2D(px, pz, z.polyPts) - cr;
        } else if (z.kind === "radial") {
          sd = sdRadial2D(px, pz, z.px, z.pz, z.rad, z.sectors, z.seed);
        } else {
          sd = Math.hypot(px - z.px, pz - z.pz) - z.rad;
        }
        target[rowOff + col * 4 + ch] = THREE.DataUtils.toHalfFloat(sd);
      }
    }
  }
}

/** Resolves up to 8 zones into plane space. */
export function resolveZones(zones: EvaTopoZone[], surface: TopoSurface): ResolvedZone[] {
  const customRadiusKm = isCustomSurface(surface) ? Math.max(0.5, surface.radiusKm ?? 12) : null;
  const geo = geoProjection(surface);
  return zones.slice(0, MAX_ZONES).map((z, idx) => {
    const key = z.id ?? `zone-${idx}`;
    const isPoly = Array.isArray(z.points) && z.points.length >= 3;
    if (isPoly && z.points) {
      const polyPts: [number, number][] = z.points.map((pt) => {
        return Array.isArray(pt) ? pt : planePosition(pt, geo);
      });
      let cx = 0;
      let cz = 0;
      for (const [px, pz] of polyPts) {
        cx += px;
        cz += pz;
      }
      cx /= polyPts.length;
      cz /= polyPts.length;
      return {
        key,
        label: z.label,
        kind: "polygon",
        px: cx,
        pz: cz,
        rad: 0,
        polyPts,
        cornerRadius: Math.max(0, z.cornerRadius ?? 0.02),
        sectors: z.sectors ?? 12,
        contourAware: z.contourAware !== false,
        opacity: z.opacity ?? 0.34,
        tone: z.tone,
        color: z.color,
        seed: idx + 1,
      };
    }

    const [px, pz] = planePosition(z, geo);
    let rad = z.radius ?? 0.34;
    if (geo && z.radiusKm !== undefined) rad = geo.kmToPlaneRadius(z.radiusKm);
    else if (customRadiusKm !== null && z.radiusKm !== undefined) rad = z.radiusKm / customRadiusKm;
    return {
      key,
      label: z.label,
      kind: z.shape === "radial" ? "radial" : "circle",
      px,
      pz,
      rad,
      polyPts: null,
      cornerRadius: 0,
      sectors: z.sectors ?? 12,
      contourAware: z.contourAware !== false,
      opacity: z.opacity ?? 0.34,
      tone: z.tone,
      color: z.color,
      seed: idx + 1,
    };
  });
}

export interface StackedLayer {
  layer: EvaTopoLayer;
  surface: ResolvedSurface;
  /** height of the plane above the datum, in world units */
  y: number;
}

export interface LayerStack {
  /** visible layers, bottom first */
  layers: StackedLayer[];
  /** highest point any layer reaches, which the camera frames */
  ceiling: number;
}

/** Spaces the visible layers above the terrain peaks and spikes, clear of each layer's relief and tilt. */
export function stackLayers(
  base: ResolvedSurface,
  relief: number,
  spikes: NormalizedSpike[],
  layers: EvaTopoLayer[],
  layerGap: number,
): LayerStack {
  const visible = layers.filter((l) => l.visible !== false);
  if (!visible.length) return { layers: [], ceiling: 0 };
  const [halfW, halfD] = planeHalfDims(base.aspect);
  let maxNorm = 0;
  if (!base.isFlat) {
    const steps = 28;
    for (let r = 0; r <= steps; r++) {
      for (let c = 0; c <= steps; c++) {
        maxNorm = Math.max(maxNorm, base.normAt((c / steps) * 2 - 1, (r / steps) * 2 - 1));
      }
    }
  }
  const terrainPeak = maxNorm * RELIEF_UNIT * relief;
  let ceiling = terrainPeak;
  for (const sp of spikes) {
    const ground = base.normAt(sp.wx / halfW, sp.wz / halfD) * RELIEF_UNIT * relief;
    ceiling = Math.max(ceiling, ground + evalSpikesAt(sp.wx, sp.wz, [sp], 1) + (sp.gauge ? 0.14 : 0));
  }
  const baseGap = Math.max(0.9, 0.78 + terrainPeak * 0.42);
  const interGap = Math.max(layerGap, 1.15 + terrainPeak * 0.36);
  let top = ceiling;
  const stacked = visible.map((layer, i) => {
    const scale = layer.scale ?? (layer.kind === "grid" ? 0.9 : 1.0);
    const tiltHalfSpan = HALF * scale * Math.sin(Math.abs(layer.tilt ?? 0) * DEG);
    const reliefHeight =
      (layer.relief ?? 0) > 0 && !base.isFlat ? Math.max(0.35, terrainPeak) * (layer.relief ?? 0) : 0;
    // the dipped edge of a tilted plane still has to clear the layer below
    const lowest = top + (i === 0 ? baseGap : interGap) + tiltHalfSpan;
    const y = layer.offsetY !== undefined ? Math.max(layer.offsetY, lowest) : lowest;
    top = y + Math.max(tiltHalfSpan * 0.65, reliefHeight);
    ceiling = Math.max(ceiling, top);
    return { layer, surface: layer.surface ? resolveSyncSurface(layer.surface) : base, y };
  });
  return { layers: stacked, ceiling };
}
