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
export type TopoTileSource = TopoSlippyTile | TopoGeoSurface | TopoCustomSurface | TopoHeightmapSurface | TopoGridSurface | number[][] | ((x: number, z: number) => number);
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
export type TopoSurface = TopoGeoSurface | TopoTilesSurface | TopoCustomSurface | TopoHeightmapSurface | TopoGridSurface | "flat" | number[][] | ((x: number, z: number) => number);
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
export type EvaTopoZoneVertex = [number, number] | {
    x?: number;
    z?: number;
    lat?: number;
    lng?: number;
};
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
    title?: ReactNode;
    /** Large kanji. */
    jp?: ReactNode;
    /** Line under the title. */
    subtitle?: ReactNode;
    /** Boxed word at the right. */
    badge?: ReactNode;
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
export declare const PLANE_SIZE = 10;
export declare const HALF: number;
export declare const RELIEF_UNIT = 1.65;
export declare const MAX_ZONES = 8;
export declare const ZONE_SDF_SIZE = 192;
export declare const MAX_SPIKES = 6;
export declare const DEG: number;
export declare const MIN_DIST = 2.6;
export declare const MIN_PITCH: number;
export declare const MAX_PITCH: number;
export declare const CAM_FOV_DEG = 38;
export declare const TAN_HALF_V: number;
/** Compute undistorted world-space half-dimensions for a surface aspect ratio (cols / rows). */
export declare function planeHalfDims(aspect?: number): [number, number];
/**
 * Constrained tactical zoom-out bounds:
 * - Single-surface map: keeps the real undistorted terrain slab tightly framed (full-bleed in TOP view,
 *   constrained in 3D/LOW so you never shrink it into distant empty void).
 * - Stacked layers active (in 3D / LOW / STACK): expands smoothly with `topLayerCeiling` so every floating
 *   layer can be viewed without clipping.
 */
export declare function computeMaxDist(pitchRad: number, aspect: number, allowLayerZoomOut: boolean, topLayerCeiling: number, halfW?: number, halfD?: number): number;
/** Zoom-scaled tactical pan clamp inside the real terrain bounds. */
export declare function computePanLimit(dist: number, maxDist: number, aspect: number, halfW?: number, halfD?: number): [number, number];
/** The DEM tiles `sampleGeoElevation` loads for a patch. */
export declare function geoTiles(surface: Omit<TopoGeoSurface, "tileUrl">): {
    z: number;
    x: number;
    y: number;
}[];
/** Places latitude, longitude and kilometres in a geo surface's plane space; null for other surfaces. */
export declare function geoProjection(surface: TopoSurface): {
    toPlaneXZ: (lat: number, lng: number) => [number, number];
    kmToNorm: (km: number) => number;
} | null;
/** Plane position of a marker or spike: its lat / lng on a geo surface, else its x / z. */
export declare function planePosition(at: {
    x?: number;
    z?: number;
    lat?: number;
    lng?: number;
}, projection: ReturnType<typeof geoProjection>): [number, number];
/** Fetch and seamlessly stitch N real-world Earth DEM tiles around `(lat, lng)` with cross-tile bilinear interpolation. */
export declare function sampleGeoElevation(surface: TopoGeoSurface, sampleSize?: number): Promise<{
    data: number[][];
    range: [number, number];
    zoom: number;
    tileCount: number;
}>;
/** Decode any heightmap image URL (grayscale PNG/WebP/JPG or Terrarium/Mapbox RGB) into a 2D elevation grid. */
export declare function sampleHeightmapImage(surface: TopoHeightmapSurface, sampleSize?: number): Promise<{
    data: number[][];
    range: [number, number];
}>;
/**
 * Seamlessly combine an arbitrary `rows × cols` matrix of N elevation tiles into one continuous
 * undistorted 2D elevation grid with shared-border averaging and optional cosine seam feathering.
 */
export declare function combineElevationTiles(tileGrids: (number[][] | null | undefined)[][], options?: {
    range?: [number, number];
    tileResolution?: number;
    seamBlend?: number;
}): {
    data: number[][];
    range: [number, number];
    cols: number;
    rows: number;
    aspect: number;
};
export interface ResolvedSurface {
    normAt: (nx: number, nz: number) => number;
    valueAt: (nx: number, nz: number) => number;
    range: [number, number];
    isFlat: boolean;
    /** Physical width / depth aspect ratio (cols / rows, 1.0 for square surfaces) */
    aspect?: number;
}
/**
 * Generates a deterministic 2D elevation grid `{ data, range }` for a custom or
 * procedural terrain spec — the exact same data shape returned by `sampleGeoElevation`.
 */
export declare function generateCustomElevation(spec: TopoCustomSurface, sampleSize?: number): {
    data: number[][];
    range: [number, number];
};
export declare function resolveSyncSurface(s: TopoSurface, explicitRange?: [number, number]): ResolvedSurface;
/** Fetch, decode, and seamlessly stitch N tiles (`TopoTilesSurface`) into one continuous undistorted elevation grid. */
export declare function sampleTilesElevation(spec: TopoTilesSurface): Promise<{
    data: number[][];
    range: [number, number];
    cols: number;
    rows: number;
    aspect: number;
}>;
export interface LoadedElevation {
    data: number[][];
    range: [number, number];
    aspect: number;
}
/** A surface that has to fetch images: the key that names what it fetches, and the fetch. */
export declare function asyncElevation(s: TopoSurface): {
    key: string;
    load: () => Promise<LoadedElevation>;
} | null;
/** The loaded grid as a surface. A geo patch flatter than 25 m is not stretched to full relief. */
export declare function resolveLoadedSurface(s: TopoSurface, loaded: LoadedElevation, explicitRange?: [number, number]): ResolvedSurface;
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
export declare function evalSpikesAt(wx: number, wz: number, spikes: NormalizedSpike[], blend?: number): number;
/**
 * Evangelion 24fps eruption curve (from https://i.imgur.com/Y9WPYt1.mp4):
 * - 0..45ms: brief crisp 14% precursor twitch
 * - 45..135ms: rapid snap-up to 94%
 * - 135..195ms: hard lock to 100% (stays dead-still, zero rubber bounce)
 */
export declare function spikeEruptionCurve(elapsedSec: number): number;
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
export declare function setSrgbVec3(target: THREE.Vector3, hex: string): THREE.Vector3;
export declare const VIEW_ANGLES: Record<TopoViewPreset, {
    pitch: number;
    dist: number;
    targetY: number;
}>;
export declare const SURFACE_VERT = "\n  attribute float aNormH;\n  varying vec3 vWorldPos;\n  varying float vNormH;\n  varying float vSpikeH;\n\n  uniform float uReliefScale;\n  uniform int uSpikeCount;\n  uniform vec4 uSpikePos[6];    // x, z, amplitude, radiusWorld\n  uniform vec4 uSpikeParams[6]; // sharpness, harmonics, pad, pad\n  uniform float uSpikeBlend;\n\n  void main() {\n    vec3 pos = position;\n    float baseY = aNormH * uReliefScale;\n\n    float spikeY = 0.0;\n    if (uSpikeBlend > 0.0005) {\n      for (int i = 0; i < 6; i++) {\n        if (i >= uSpikeCount) break;\n        vec2 sc = uSpikePos[i].xy;\n        float amp = uSpikePos[i].z * uSpikeBlend;\n        float sig = max(0.12, uSpikePos[i].w);\n        float sharp = clamp(uSpikeParams[i].x, 0.45, 1.4);\n        float harm = uSpikeParams[i].y;\n\n        vec2 d = pos.xz - sc;\n        float rMain = length(vec2(d.x * 2.25, d.y * 1.15));\n        float h = exp(-pow(rMain / (sig * 0.22), sharp));\n        h += 0.12 * exp(-length(d) / (sig * 0.78));\n\n        if (harm > 0.5) {\n          float r1 = length(vec2((d.x + sig * 0.34) * 2.25, (d.y - sig * 0.24) * 1.35));\n          float r2 = length(vec2((d.x - sig * 0.30) * 2.25, (d.y - sig * 0.14) * 1.35));\n          float r3 = length(vec2((d.x + sig * 0.18) * 2.15, (d.y + sig * 0.26) * 1.35));\n          float r4 = length(vec2((d.x - sig * 0.46) * 2.10, (d.y + sig * 0.12) * 1.35));\n          h += 0.54 * exp(-pow(r1 / (sig * 0.15), sharp));\n          h += 0.44 * exp(-pow(r2 / (sig * 0.14), sharp));\n          h += 0.34 * exp(-pow(r3 / (sig * 0.14), sharp));\n          h += 0.22 * exp(-pow(r4 / (sig * 0.13), sharp));\n        }\n        spikeY += amp * h;\n      }\n    }\n\n    pos.y = baseY + spikeY;\n    vNormH = aNormH;\n    vSpikeH = spikeY;\n    vec4 wp = modelMatrix * vec4(pos, 1.0);\n    vWorldPos = wp.xyz;\n    gl_Position = projectionMatrix * viewMatrix * wp;\n  }\n";
export declare const SURFACE_FRAG = "\n  precision highp float;\n\n  varying vec3 vWorldPos;\n  varying float vNormH;\n  varying float vSpikeH;\n\n  uniform vec3 uBg;\n  uniform vec3 uFloorTint;\n  uniform vec3 uLineLow;\n  uniform vec3 uGridMajor;\n  uniform vec3 uGridTick;\n  uniform vec3 uFrame;\n  // Unified theme-driven cartographic contour palette (display-referred RGB)\n  uniform vec3 uBedDark;\n  uniform vec3 uBedMid;\n  uniform vec3 uBedBright;\n  uniform vec3 uLineMicro;\n  uniform vec3 uLinePrimary;\n  uniform vec3 uLineIndex;\n  uniform vec3 uLineVein;\n  uniform vec3 uGlow;\n  uniform vec3 uRegTick;\n  uniform vec3 uGrainTint;\n  uniform vec4 uCartoParams; // x = veinWeight, y = glowWeight, z = grainAmp, w = pad\n  uniform float uContourLevels;\n  uniform float uWaterLevel; // normalized [0..1] cutoff, or -1.0 when disabled\n  uniform float uIsFlat;\n  uniform float uShowFrame;\n  uniform float uAlpha;\n  uniform vec2 uPlaneHalf;   // real undistorted world-space half-dimensions (halfW, halfD)\n\n  // Unified GPU SDF zones (up to 8 arbitrary custom polygons, concave/convex, circles or radials)\n  uniform int uZoneCount;\n  uniform sampler2D uZoneSdfA;              // zones 0..3 signed distances in normalized [-1..1] plane units\n  uniform sampler2D uZoneSdfB;              // zones 4..7 signed distances in normalized [-1..1] plane units\n  uniform vec4 uZoneStyle[8];    // r, g, b, opacity\n  uniform float uZoneContour[8]; // 1.0 = contour-aware, 0.0 = strict geometric\n\n  float hash21(vec2 p) {\n    p = fract(p * vec2(123.34, 456.21));\n    p += dot(p, p + 45.32);\n    return fract(p.x * p.y);\n  }\n\n  float vnoise(vec2 p) {\n    vec2 i = floor(p);\n    vec2 f = fract(p);\n    vec2 u = f * f * (3.0 - 2.0 * f);\n    return mix(\n      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),\n      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),\n      u.y\n    );\n  }\n\n  float fbmGsi(vec2 p) {\n    float v = 0.0;\n    float a = 0.5;\n    for (int i = 0; i < 3; i++) {\n      v += a * vnoise(p);\n      p = p * 2.07 + vec2(13.7, -7.3);\n      a *= 0.5;\n    }\n    return v;\n  }\n\n  float sampleZoneSd(int idx, vec2 uv) {\n    vec4 s = idx < 4 ? texture2D(uZoneSdfA, uv) : texture2D(uZoneSdfB, uv);\n    int ch = idx < 4 ? idx : idx - 4;\n    if (ch == 0) return s.r;\n    if (ch == 1) return s.g;\n    if (ch == 2) return s.b;\n    return s.a;\n  }\n\n  void main() {\n    float rawH = vNormH + vSpikeH * 0.42;\n    float effH = clamp(rawH, 0.0, 1.25);\n    // Normalized [0..1] surface UV across the real undistorted terrain slab\n    vec2 sectorUv = vWorldPos.xz / (uPlaneHalf * 2.0) + 0.5;\n\n    vec3 dpdx = dFdx(vWorldPos);\n    vec3 dpdy = dFdy(vWorldPos);\n    vec3 n = normalize(cross(dpdx, dpdy));\n    float slope = clamp(1.0 - abs(n.y), 0.0, 1.0);\n    float light = clamp(dot(n, normalize(vec3(0.32, 0.9, 0.28))), 0.0, 1.0);\n\n    // Optional water / basin black cutout with razor-sharp gradient-guarded coastline contour\n    float waterMask = 0.0;\n    float shoreLine = 0.0;\n    if (uWaterLevel >= 0.0 && uIsFlat < 0.5) {\n      float coastWobble = (fbmGsi(vWorldPos.xz * 2.2) - 0.5) * 0.012;\n      float wDepth = uWaterLevel - (rawH + coastWobble);\n      float rawWf = fwidth(wDepth);\n      float wf = max(rawWf, 0.00015);\n      waterMask = smoothstep(-wf * 0.6, wf * 0.8, wDepth);\n      float shoreGuard = smoothstep(0.00025, 0.0018, rawWf);\n      shoreLine = (1.0 - smoothstep(0.0, wf * 1.45, abs(wDepth))) * shoreGuard;\n    }\n\n    // 1. Base surface tint\n    vec3 col = mix(uBg, uFloorTint, 0.36 + 0.34 * light + 0.22 * clamp(effH, 0.0, 1.0));\n\n    // 2. Topographic contours (or flat datum architectural grid when uIsFlat >= 0.5)\n    if (uIsFlat < 0.5) {\n      // === UNIFIED MULTI-TIER GSI CARTOGRAPHIC CONTOUR ENGINE ===\n      // Every layer (micro-contours, index contours, cartographic veins, density glow) scales with uContourLevels (STEP)\n      float stepDensity = clamp((uContourLevels - 8.0) / 36.0, 0.0, 1.0);\n      float trueElevGrad = fwidth(rawH);\n      float slopeGuard = smoothstep(0.00015, 0.0014, trueElevGrad);\n      float wobbleScale = clamp(0.42 / max(6.0, uContourLevels), 0.007, 0.022);\n      float nWarp = fbmGsi(vWorldPos.xz * mix(2.0, 4.2, stepDensity));\n      float nFine = vnoise(vWorldPos.xz * mix(7.0, 14.0, stepDensity));\n      float gsiH = rawH + ((nWarp - 0.5) * wobbleScale + (nFine - 0.5) * wobbleScale * 0.25) * slopeGuard;\n\n      // Tier 1: Sub-interval micro-contours (tracks uContourLevels 3x, density-weighted by stepDensity)\n      float microBand = gsiH * (uContourLevels * 3.0);\n      float rawMicroF = fwidth(microBand);\n      float microGuard = smoothstep(0.0014, 0.009, rawMicroF) * slopeGuard;\n      float microDist = abs(fract(microBand - 0.5) - 0.5) / max(rawMicroF, 0.0005);\n      float microLine = (1.0 - min(microDist / 1.02, 1.0)) * microGuard;\n\n      // Tier 2: Primary step-interval index contours\n      float hBand = gsiH * uContourLevels;\n      float rawCF = fwidth(hBand);\n      float cGuard = smoothstep(0.0008, 0.006, rawCF) * slopeGuard;\n      float cDistLine = abs(fract(hBand - 0.5) - 0.5) / max(rawCF, 0.0005);\n      float cLine = (1.0 - min(cDistLine / 1.18, 1.0)) * cGuard;\n\n      // Tier 3: Bold major index contours\n      float mBand = gsiH * (uContourLevels * 0.25);\n      float rawMCF = fwidth(mBand);\n      float mGuard = smoothstep(0.0004, 0.003, rawMCF) * slopeGuard;\n      float mCDist = abs(fract(mBand - 0.5) - 0.5) / max(rawMCF, 0.0005);\n      float mCLine = (1.0 - min(mCDist / 1.38, 1.0)) * mGuard;\n\n      // Branching cartographic road/valley filaments \u2014 frequency & intensity scale smoothly with STEP\n      float veinScale = mix(0.85, 2.75, stepDensity);\n      float vField1 = fbmGsi(vWorldPos.xz * veinScale + vec2(rawH * 1.1, -rawH * 0.9));\n      float vField2 = fbmGsi(vWorldPos.xz * (veinScale * 2.05) + vec2(-rawH * 0.8 + 4.3, rawH * 1.2 - 2.1));\n      float vf1 = max(fwidth(vField1), 0.002);\n      float vf2 = max(fwidth(vField2), 0.002);\n      float vein1 = 1.0 - smoothstep(0.0, vf1 * 1.55, abs(vField1 - 0.5));\n      float vein2 = (1.0 - smoothstep(0.0, vf2 * 1.3, abs(vField2 - 0.5))) * stepDensity * 0.72;\n      float artery = clamp(vein1 + vein2, 0.0, 1.0) * uCartoParams.x;\n\n      // Density-driven topographic bed \u2014 tight & quiet at coarse step, lush & luminous at fine step\n      float lineDensity = clamp(\n        rawCF * 1.75 + slope * mix(0.16, 0.54, stepDensity) + artery * mix(0.06, 0.28, stepDensity),\n        0.0,\n        1.0\n      );\n      col = mix(uBedDark, uBedMid, mix(0.14, 0.32, stepDensity) + mix(0.48, 0.68, stepDensity) * lineDensity);\n      col = mix(col, uBedBright, smoothstep(0.58, 1.0, lineDensity) * mix(0.14, 0.40, stepDensity));\n\n      // Crisp 3-tier contours + step-responsive branching cartographic veins + active spike phosphor surge\n      float spikeHot = smoothstep(0.12, 1.35, vSpikeH);\n      vec3 primaryCol = mix(uLinePrimary, uLineIndex * 1.24, spikeHot);\n      vec3 indexCol = mix(uLineIndex, uLineIndex * 1.28 + vec3(0.08), spikeHot);\n      col = mix(col, uLineMicro, microLine * mix(0.24, 0.78, stepDensity));\n      col = mix(col, primaryCol, cLine * mix(0.90, 1.0, spikeHot));\n      col = mix(col, indexCol, mCLine * mix(0.94, 1.0, spikeHot));\n      col = mix(col, uLineVein, artery * mix(0.20, 0.78, stepDensity));\n\n      // Tight local optical glow scaled by stepDensity, crowding, active spike energy & theme glow weight\n      float hotSpot = clamp((microLine * 0.38 + cLine * 0.55 + artery * 0.50) * lineDensity, 0.0, 1.0);\n      col += uGlow * hotSpot * mix(0.16, 0.46, stepDensity) * uCartoParams.y;\n      col += (uLinePrimary * 0.42 + uGlow * 0.65) * spikeHot * (0.18 + 0.58 * max(cLine, mCLine)) * uCartoParams.y;\n\n      // Subtle film grain & sparse optical registration ticks\n      float grain = (hash21(floor(gl_FragCoord.xy)) - 0.5) * uCartoParams.z;\n      col += uGrainTint * grain;\n\n      // Optical '+' registration ticks strictly on the flat y=0 datum plane below the contours (never lifted onto peaks/slopes)\n      vec3 rayDir = vWorldPos - cameraPosition;\n      if (cameraPosition.y > 0.01 && rayDir.y < -0.001) {\n        float tPlane = -cameraPosition.y / rayDir.y;\n        vec2 flatXZ = cameraPosition.xz + rayDir.xz * tPlane;\n        float insideFlat = step(abs(flatXZ.x), uPlaneHalf.x) * step(abs(flatXZ.y), uPlaneHalf.y);\n        vec2 flatUv = flatXZ / (uPlaneHalf * 2.0) + 0.5;\n        vec2 regCoord = flatUv * 4.0;\n        vec2 regF = max(fwidth(regCoord), vec2(0.0006));\n        vec2 regD = abs(fract(regCoord - 0.5) - 0.5) / regF;\n        vec2 regFrac = abs(fract(regCoord - 0.5) - 0.5);\n        float regTick = max(\n          (1.0 - min(regD.y / 0.95, 1.0)) * step(regFrac.x, 0.024),\n          (1.0 - min(regD.x / 0.95, 1.0)) * step(regFrac.y, 0.024)\n        );\n        // Strictly reveal on the flat lowlands below the mountain; occluded cleanly by elevated terrain & contour lines\n        float flatSurfaceMask = (1.0 - smoothstep(0.07, 0.22, rawH)) * (1.0 - smoothstep(0.12, 0.30, slope));\n        float underLines = 1.0 - clamp(max(cLine, mCLine) * 1.15, 0.0, 1.0);\n        col = mix(col, uRegTick, regTick * insideFlat * flatSurfaceMask * underLines * 0.48);\n      }\n    } else {\n      // Flat datum plane: crisp architectural grid + spike contours if erupting\n      vec2 mCoord = sectorUv * 8.0;\n      vec2 mF = max(fwidth(mCoord), vec2(0.0005));\n      vec2 mDist = abs(fract(mCoord - 0.5) - 0.5) / mF;\n      float majorGrid = 1.0 - min(min(mDist.x, mDist.y), 1.0);\n      vec2 mFrac = abs(fract(mCoord - 0.5) - 0.5);\n      float crossH = (1.0 - min(mDist.y / 0.95, 1.0)) * step(mFrac.x, 0.036);\n      float crossV = (1.0 - min(mDist.x / 0.95, 1.0)) * step(mFrac.y, 0.036);\n      float majorTick = max(crossH, crossV);\n\n      vec2 fineC = sectorUv * 32.0;\n      vec2 fineF = max(fwidth(fineC), vec2(0.0005));\n      vec2 fineD = abs(fract(fineC - 0.5) - 0.5) / fineF;\n      float fineGrid = 1.0 - min(min(fineD.x, fineD.y), 1.0);\n\n      col = mix(col, uGridMajor, fineGrid * 0.42);\n      col = mix(col, uLineLow, majorGrid * 0.65);\n      col = mix(col, uGridTick, majorTick * 0.64);\n\n      if (vSpikeH > 0.01) {\n        float hBand = rawH * uContourLevels;\n        float rawCF = fwidth(hBand);\n        float cLine = (1.0 - min(abs(fract(hBand - 0.5) - 0.5) / max(rawCF, 0.0005) / 1.15, 1.0))\n          * smoothstep(0.0008, 0.006, rawCF);\n        col = mix(col, uLinePrimary, cLine * 0.9);\n      }\n    }\n\n    // Apply dead-black water cutout + glowing shoreline contour\n    if (waterMask > 0.01) {\n      col = mix(col, uBg, waterMask);\n    }\n    if (shoreLine > 0.01 && uWaterLevel >= 0.0) {\n      vec3 shoreCol = mix(uLineIndex, vec3(1.0), 0.18);\n      col = mix(col, shoreCol, shoreLine * 0.92);\n    }\n\n    // 3. Unified GPU-SDF luminous zone pass (custom polygons, contour-aware edges, glowing overlaps & bold borders)\n    if (uZoneCount > 0) {\n      vec2 zoneUv = clamp(sectorUv, 0.0, 1.0);\n      float mapLuma = clamp(\n        mix(dot(col, vec3(0.2126, 0.7152, 0.0722)), max(col.r, max(col.g, col.b)), 0.48),\n        0.0,\n        1.15\n      );\n      vec3 gelScreen = vec3(0.0);\n      float gelCoverage = 0.0;\n      float overlapCount = 0.0;\n      vec3 zoneBorderAccum = vec3(0.0);\n      float zoneBorderMask = 0.0;\n\n      for (int i = 0; i < 8; i++) {\n        if (i >= uZoneCount) break;\n        vec3 zCol = uZoneStyle[i].rgb;\n        float zOp = uZoneStyle[i].a;\n        float cAware = uZoneContour[i] * (1.0 - uIsFlat);\n\n        float sd = sampleZoneSd(i, zoneUv);\n        float cSd = sd - (rawH - 0.46) * 0.042 * cAware;\n        float sf = max(fwidth(cSd), 0.0014);\n\n        float fillMask = 1.0 - smoothstep(-sf * 0.85, sf * 0.85, cSd);\n        float borderLine = 1.0 - smoothstep(1.9, 3.1, abs(cSd) / sf);\n        float innerRim = fillMask * smoothstep(-0.085, 0.0, cSd);\n\n        if (fillMask > 0.01) {\n          // Topographic contours shine brightly through the zone in a luminous tint of the zone hue\n          vec3 litLines = mix(zCol, vec3(0.92, 0.97, 1.0), 0.44) * mapLuma;\n          float baseWash = mix(0.14, 0.24, uIsFlat);\n          vec3 gelWash = zCol * (baseWash + 0.26 * innerRim + 0.14 * light) * clamp(zOp * 1.4, 0.25, 0.85);\n          vec3 zContrib = clamp(gelWash + litLines * (0.68 + 0.24 * innerRim), 0.0, 1.0) * fillMask;\n          // Screen-style accumulation so overlapping zones glow brighter instead of turning muddy\n          gelScreen = 1.0 - (1.0 - gelScreen) * (1.0 - zContrib);\n          gelCoverage = max(gelCoverage, fillMask);\n          overlapCount += fillMask;\n        }\n\n        float borderStr = borderLine * 0.96;\n        if (borderStr > 0.01) {\n          zoneBorderAccum = zoneBorderMask > 0.01\n            ? mix(zoneBorderAccum, zCol * 1.22, borderStr)\n            : zCol * 1.22;\n          zoneBorderMask = max(zoneBorderMask, borderStr);\n        }\n      }\n\n      if (gelCoverage > 0.01) {\n        float overlapBoost = smoothstep(1.05, 1.85, overlapCount) * 0.20;\n        col = mix(col, gelScreen + vec3(overlapBoost) * gelScreen, gelCoverage * 0.88);\n      }\n\n      if (zoneBorderMask > 0.01) {\n        col = mix(col, min(zoneBorderAccum, vec3(1.18)), zoneBorderMask * 0.96);\n      }\n    }\n\n    // 4. Optional architectural perimeter frame + edge scale notches\n    if (uShowFrame > 0.5) {\n      vec2 edgeD = min(sectorUv, 1.0 - sectorUv);\n      float minEdge = min(edgeD.x, edgeD.y);\n      float ef = max(fwidth(minEdge), 0.0005);\n      float rim = 1.0 - smoothstep(0.0, ef * 1.65, minEdge);\n      col = mix(col, uFrame, rim * 0.92);\n\n      vec2 tickC = sectorUv * 40.0;\n      vec2 tickF = max(fwidth(tickC), vec2(0.0005));\n      vec2 tickD = abs(fract(tickC - 0.5) - 0.5) / tickF;\n      float tickX = 1.0 - min(tickD.x, 1.0);\n      float tickY = 1.0 - min(tickD.y, 1.0);\n      float onTB = 1.0 - smoothstep(0.016, 0.02, edgeD.y);\n      float onLR = 1.0 - smoothstep(0.016, 0.02, edgeD.x);\n      float edgeNotch = max(tickX * onTB, tickY * onLR);\n      col = mix(col, uGridTick, edgeNotch * 0.65);\n    }\n\n    gl_FragColor = vec4(col, uAlpha);\n  }\n";
export declare const LAYER_VERT = "\n  attribute float aNormH;\n  varying vec2 vUv;\n  varying float vNormH;\n  varying vec3 vLocalPos;\n\n  void main() {\n    vUv = uv;\n    vNormH = aNormH;\n    vLocalPos = position;\n    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n  }\n";
export declare const LAYER_FRAG = "\n  precision highp float;\n\n  varying vec2 vUv;\n  varying float vNormH;\n  varying vec3 vLocalPos;\n\n  uniform int uLayerKind; // 0 = heatmap, 1 = grid, 2 = contours\n  uniform vec3 uColLow;\n  uniform vec3 uColMid;\n  uniform vec3 uColHigh;\n  uniform float uDensity;\n  uniform float uOpacity;\n\n  void main() {\n    vec2 edgeD = min(vUv, 1.0 - vUv);\n    float minEdge = min(edgeD.x, edgeD.y);\n    float ef = max(fwidth(minEdge), 0.0005);\n    float border = 1.0 - smoothstep(0.0, ef * 1.8, minEdge);\n\n    if (uLayerKind == 0) {\n      float h = clamp(vNormH, 0.0, 1.0);\n      vec3 c = mix(uColLow, uColMid, smoothstep(0.05, 0.52, h));\n      c = mix(c, uColHigh, smoothstep(0.48, 0.96, h));\n\n      float bands = h * uDensity;\n      float bf = max(fwidth(bands), 0.001);\n      float bDist = abs(fract(bands - 0.5) - 0.5) / bf;\n      float bLine = 1.0 - min(bDist / 1.2, 1.0);\n      c = mix(c, uColHigh * 1.15, bLine * 0.52);\n      c = mix(c, uColHigh, border * 0.85);\n\n      float alpha = clamp((0.36 + 0.56 * h + bLine * 0.25 + border * 0.5) * uOpacity, 0.0, 0.94);\n      gl_FragColor = vec4(c, alpha);\n      return;\n    }\n\n    if (uLayerKind == 1) {\n      vec2 gCoord = vUv * uDensity;\n      vec2 gF = max(fwidth(gCoord), vec2(0.0006));\n      vec2 gDist = abs(fract(gCoord - 0.5) - 0.5) / gF;\n      float line = 1.0 - min(min(gDist.x, gDist.y), 1.0);\n\n      vec2 mFrac = abs(fract(gCoord - 0.5) - 0.5);\n      float crossH = (1.0 - min(gDist.y / 1.05, 1.0)) * step(mFrac.x, 0.048);\n      float crossV = (1.0 - min(gDist.x / 1.05, 1.0)) * step(mFrac.y, 0.048);\n      float tick = max(crossH, crossV);\n\n      float mask = clamp(line * 0.72 + tick * 0.85 + border * 0.95, 0.0, 1.0);\n      float plate = 0.045;\n      float alpha = clamp((plate + mask) * uOpacity, 0.0, 0.95);\n      if (alpha < 0.01) discard;\n      vec3 c = mix(uColMid, uColHigh, clamp(tick + border, 0.0, 1.0));\n      gl_FragColor = vec4(c, alpha);\n      return;\n    }\n\n    float h = clamp(vNormH, 0.0, 1.0);\n    float bands = h * uDensity;\n    float bf = max(fwidth(bands), 0.001);\n    float bDist = abs(fract(bands - 0.5) - 0.5) / bf;\n    float bLine = 1.0 - min(bDist / 1.25, 1.0);\n    float mask = clamp(bLine * 0.88 + border * 0.78, 0.0, 1.0);\n    float alpha = clamp((0.05 + mask) * uOpacity, 0.0, 0.92);\n    if (alpha < 0.01) discard;\n    gl_FragColor = vec4(mix(uColMid, uColHigh, h), alpha);\n  }\n";
export declare function formatLatLng(lat: number, lng: number): string;
export declare function buildMarkerGeometry(shape: TopoMarkerShape): {
    edges: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
};
export declare function buildFootprintReticle(radius: number, locked: boolean): THREE.BufferGeometry;
/**
 * Builds the iconic vertical graduated red measurement gauge beside an active Evangelion spike
 * (observed in https://i.imgur.com/Y9WPYt1.mp4 at 3.3s–4.5s: spine + fine minor ticks + bold major bars + base chevron).
 */
export declare function buildSpikeGaugeGeometry(x: number, z: number, yBot: number, yTop: number): THREE.BufferGeometry;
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
/** Bakes up to 8 arbitrary custom polygon / circle / radial zone SDFs into two RGBA16F DataTextures. */
export declare function bakeZoneSdfBuffers(zones: ResolvedZone[], bufA: Uint16Array, bufB: Uint16Array, size?: number): void;
/** Resolves up to 8 zones into plane space. */
export declare function resolveZones(zones: EvaTopoZone[], surface: TopoSurface): ResolvedZone[];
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
export declare function stackLayers(base: ResolvedSurface, relief: number, spikes: NormalizedSpike[], layers: EvaTopoLayer[], layerGap: number): LayerStack;
export {};
//# sourceMappingURL=topo-map-core.d.ts.map