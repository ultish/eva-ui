# Topo Map

Contoured 3D terrain in three.js, with markers, spikes, zones and stacked data layers. Package: `eva-ember-topo`.

## When to use it

Use it for data with a place: elevation, a sensor grid, positions on a map.

It needs WebGL. For a graph of services use `EvaSystemMap`.

## Install and setup

From `eva-ember-topo`, styled by `eva-daisyui`. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

/* relative to this CSS file */
@source "../../node_modules/eva-ember-topo/dist";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

Import it in a template:

```
import { EvaTopoMap, type TopoSurface } from 'eva-ember-topo';
```

Local assets. There is no default tile URL, because nothing may load from a CDN or another host. A `custom`, grid, function or `"flat"` surface needs no files. For the image surfaces your app must serve them itself, for example from `public/`: a `heightmap` needs the image named by `src` (grayscale, Terrarium or Mapbox RGB); `geo` and slippy `tiles` need Terrarium or Mapbox RGB DEM tiles at the `tileUrl` you give, one file per `{z}/{x}/{y}`. `geoTiles(surface)` lists the tiles a `geo` patch needs.

```
public/topo/heightmap.png
public/topo/dem/{z}/{x}/{y}.png

// then
{ type: 'geo', lat: 35.31, lng: 139.588, radiusKm: 7, zoom: 11,
  tileUrl: '/topo/dem/{z}/{x}/{y}.png' }
```

## Examples

### Procedural terrain

A `custom` surface is generated from a seed and landforms, so it needs no asset.

```gts
import { EvaTopoMap, type TopoSurface } from 'eva-ember-topo';

const TERRAIN: TopoSurface = {
  type: 'custom',
  seed: 7,
  range: [0, 3200],
  features: [{ kind: 'peak', x: -0.3, z: 0.1, height: 0.75, radius: 0.34 }],
};

const MARKERS = [
  { id: 'hq', label: 'GEOFRONT', x: -0.3, z: 0.1, altitude: 300 },
];

<template>
  <EvaTopoMap
    @surface={{TERRAIN}}
    @markers={{MARKERS}}
    @height={{360}}
    @ariaLabel="Sector terrain"
  />
</template>
```

### Your own grid and zones

A `grid` surface from a matrix, with a zone and a header. A heightmap, geo or tiles surface is passed the same way, once the app serves its images.

```gts
import { EvaTopoMap, type EvaTopoZone, type TopoSurface } from 'eva-ember-topo';

const MATRIX: TopoSurface = {
  type: 'grid',
  data: [
    [420, 450, 500, 560, 640],
    [330, 380, 540, 780, 1110],
    [130, 160, 310, 860, 940],
    [-20, -80, -140, 270, 420],
    [40, 20, 20, 120, 370],
  ],
};

const ZONES: EvaTopoZone[] = [
  { id: 'a', label: 'ZONE A', tone: 'red', x: 0.2, z: -0.1, radius: 0.3 },
];

const HEADER = { title: 'LATENCY', subtitle: 'by region', badge: 'LIVE' };

<template>
  <EvaTopoMap
    @surface={{MATRIX}}
    @zones={{ZONES}}
    @header={{HEADER}}
    @unit="MS"
    @height={{360}}
    @ariaLabel="Latency surface"
  />
</template>
```

## API

### `<EvaTopoMap>` arguments

- `@surface` (`TopoSurface`, required): The base terrain. See the surface types; only image surfaces need files served by the app.
- `@elevationRange` (`[number, number]`, optional): Overrides the [min, max] elevation of the surface.
- `@unit` (`string`, optional): Elevation unit in labels. Default `M`.
- `@resolution` (`number`, optional): Mesh vertices per side. Default 196.
- `@contourLevels` (`number`, optional): Number of contour lines. Default 22.
- `@step` (`number`, optional): Elevation between contour lines, instead of `@contourLevels`.
- `@relief` (`number`, optional): Vertical exaggeration. Default 1.
- `@waterLevel` (`number`, optional): Elevation below which the terrain is water.
- `@spikes` (`EvaTopoSpike[]`, optional): Up to 6 spires raised from the terrain.
- `@markers` (`EvaTopoMarker[]`, optional): Labelled points on the terrain.
- `@showMarkers` (`boolean`, optional): Default true.
- `@zones` (`EvaTopoZone[]`, optional): Up to 8 polygon, circle or radial zones draped on the terrain, in plane space [-1..1]
- `@layers` (`EvaTopoLayer[]`, optional): Spatial data planes stacked above the terrain, bottom first; `visible: false` hides one
- `@layerGap` (`number`, optional): Least vertical spacing between layers, in world units (default 1.45)
- `@showZones` (`boolean`, optional): Draws the zones and their labels (default true)
- `@showLabels` (`boolean`, optional): Shows the zone labels and the layer legend (default true)
- `@tooltip` (`'hover' | 'click' | false`, optional): When a marker shows its callout: `hover` (default), `click` or false.
- `@selectedMarkerId` (`string | null`, optional): Controlled pinned marker.
- `@defaultSelectedMarkerId` (`string | null`, optional): Initially pinned marker when uncontrolled.
- `@onSelectMarker` (`(id: string | null) => void`, optional): Called when a marker is pinned or released.
- `@frame` (`boolean`, optional): Perimeter frame and edge ticks. Default false.
- `@onSurfaceLoad` (`(meta: TopoSurfaceMeta) => void`, optional): Called with each resolved surface: after its images load, or at once for local data
- `@onSurfaceError` (`(error: Error) => void`, optional): Called when a geo, tiles or heightmap surface cannot be loaded
- `@view` (`TopoViewPreset`, optional): Controlled camera view: `3d`, `top`, `low` or `stack`.
- `@defaultView` (`TopoViewPreset`, optional): Initial view when uncontrolled. Default `3d`.
- `@onViewChange` (`(view: TopoViewPreset) => void`, optional): Called when a view button is pressed.
- `@yaw` (`number`, optional): Camera yaw in degrees. Default 22.
- `@pitch` (`number`, optional): Camera pitch in degrees, overriding the view preset.
- `@autoRotate` (`boolean | number`, optional): Turntable: true for 4 degrees a second, or a speed.
- `@interactive` (`boolean`, optional): Orbit, pan, zoom and marker picking. Default true.
- `@header` (`false | (Omit<EvaTopoHeader, 'title' | 'jp' | 'subtitle' | 'badge'> & { title?: string; jp?: string; subtitle?: string; badge?: string; })`, optional): Title strip above the map; false or omitted for none.
- `@controls` (`boolean`, optional): View and zoom buttons. Default true.
- `@elevationRuler` (`boolean`, optional): Elevation scale at the right edge. Default false.
- `@readouts` (`EvaTopoReadout[]`, optional): Small labelled bars at the bottom left.
- `@telemetry` (`boolean`, optional): Camera azimuth and elevation line. Default false.
- `@footer` (`string`, optional): Text under the map.
- `@fullscreen` (`boolean`, optional): Shows the fullscreen dialog button in the map chrome (default true)
- `@height` (`number | string`, optional): Height in px or a CSS length. Default 520.
- `@ariaLabel` (`string`, optional): Accessible name of the map.

Blocks: 

- `fullscreenFooter`: Extra controls under the map, in the fullscreen dialog only

`...attributes` goes to an `HTMLDivElement`: The map region.

### Exported types

#### `EvaTopoHeader`

The title strip.

- `title` (`string | number | null | undefined`, optional): Title.
- `jp` (`string | number | null | undefined`, optional): Large kanji.
- `subtitle` (`string | number | null | undefined`, optional): Line under the title.
- `badge` (`string | number | null | undefined`, optional): Boxed word at the right.
- `badgeTone` (`TopoTone`, optional): Colour of the badge. Default `red`.

#### `EvaTopoLayer`

A data plane stacked above the terrain.

- `id` (`string`, required): Unique.
- `kind` (`TopoLayerKind`, required): Stacked layer rendering mode
- `label` (`string`, optional): Optional label shown in the top-left layer legend when showLabels is true
- `surface` (`TopoSurface`, optional): Optional independent surface/matrix for this layer (defaults to base surface)
- `offsetY` (`number`, optional): Explicit Y offset above the base datum plane; auto-stacked above terrain peaks & spikes when omitted
- `relief` (`number`, optional): Optional 3D vertical displacement on this layer (0 = flat sheet, >0 = sculpted relief)
- `tilt` (`number`, optional): Optional plane tilt around X axis in degrees (e.g. 16 for an angled index grid, default 0)
- `scale` (`number`, optional): Relative plane scale (default 1.0, or 0.9 for grid)
- `density` (`number`, optional): Grid divisions (for "grid") or contour band count (for "heatmap" | "contours")
- `opacity` (`number`, optional): Visual opacity 0..1
- `tone` (`TopoTone`, optional): Accent color tone
- `color` (`string`, optional): Optional custom CSS hex color override
- `visible` (`boolean`, optional): Toggle visibility without removing from array (default true)

#### `TopoMarkerShape`

Marker solid.

```ts
type TopoMarkerShape = "octahedron" | "diamond" | "pin" | "ring";
```

#### `TopoTerrainFeature`

One landform.

- `kind` (`TopoTerrainFeatureKind`, required): Landform primitive composed into a procedural terrain surface
- `x` (`number`, required): Normalized X in [-1..1] (+X = East)
- `z` (`number`, required): Normalized Z in [-1..1] (-Z = North)
- `height` (`number`, required): Feature height (or depth for "basin") in `unit` (or 0..1 normalized if <= 1.5)
- `radius` (`number`, optional): Footprint radius in normalized [-1..1] plane space (default 0.35)
- `angle` (`number`, optional): Orientation angle in degrees (used by "ridge", default 0)
- `aspect` (`number`, optional): Elongation ratio (used by "ridge", default 2.8)
- `rim` (`number`, optional): Rim width factor 0.1..0.8 (used by "caldera", default 0.32)

#### `TopoTerrainFeatureKind`

Landform of a `custom` surface.

```ts
type TopoTerrainFeatureKind = "peak" | "ridge" | "caldera" | "basin" | "plateau";
```

#### `EvaTopoMarker`

A labelled point. Place it by `x`/`z`, or `lat`/`lng` on a geo surface.

- `id` (`string`, required): Unique.
- `label` (`string`, required): Text of the marker.
- `detail` (`string`, optional): Secondary line shown in the hover/pinned tooltip
- `x` (`number`, optional): Normalized X in [-1..1] across the surface (+X = East)
- `z` (`number`, optional): Normalized Z in [-1..1] across the surface (-Z = North)
- `lat` (`number`, optional): Real-world latitude (projected automatically when `surface` is `{ type: "geo" }`)
- `lng` (`number`, optional): Real-world longitude (projected automatically when `surface` is `{ type: "geo" }`)
- `altitude` (`number`, optional): Elevation offset above local terrain in `unit` (0 sits on the surface)
- `tone` (`TopoTone`, optional): Colour.
- `shape` (`TopoMarkerShape`, optional): Default `octahedron`.
- `locked` (`boolean`, optional): Pins this marker initially if no controlled selection is set

#### `EvaTopoReadout`

One labelled bar.

- `label` (`string`, required): Name.
- `value` (`string`, required): Text shown.
- `progress` (`number`, optional): Bar fill, 0 to 1.
- `tone` (`TopoTone`, optional): Colour.

#### `EvaTopoSpike`

A spire raised from the terrain.

- `id` (`string`, optional): Optional key.
- `x` (`number`, optional): Normalized X in [-1..1] (or provide lat/lng on geo surfaces)
- `z` (`number`, optional): Normalized Z in [-1..1]
- `lat` (`number`, optional): Latitude, on a geo surface.
- `lng` (`number`, optional): Longitude, on a geo surface.
- `amplitude` (`number`, optional): Peak vertical displacement in world relief units (default 1.35)
- `radius` (`number`, optional): Footprint radius in normalized [-1..1] plane space (default 0.24)
- `sharpness` (`number`, optional): Cusp sharpness exponent: lower = sharper needle spire (default 0.78)
- `harmonics` (`boolean`, optional): Adds sharp flanking satellite spires around the main needle (default true)
- `gauge` (`boolean`, optional): Show the blinking 3D vertical graduated measurement scale beside the spike (default true)
- `tone` (`TopoTone`, optional): Gauge color tone (default "red")
- `label` (`string`, optional): Text of the spike.

#### `EvaTopoZone`

An area draped on the terrain.

- `id` (`string`, optional): Optional key.
- `label` (`string`, optional): Optional zone label shown when showLabels is true
- `points` (`EvaTopoZoneVertex[]`, optional): Custom polygon vertices in normalized `[-1..1]` plane space (`[x, z]`) or `{ lat, lng }` on geo surfaces. Supports arbitrary concave or convex shapes rendered via GPU signed-distance fields.
- `cornerRadius` (`number`, optional): Optional corner rounding for custom `points` polygons in normalized units (default 0.02; 0 = sharp vertices)
- `shape` (`TopoZoneShape`, optional): Fallback shape when `points` is omitted: "polygon", "circle", or "radial" (stepped serrated sector)
- `x` (`number`, optional): Center in normalized [-1..1] plane space (when using circle / radial without `points`)
- `z` (`number`, optional): Centre in plane space [-1..1].
- `lat` (`number`, optional): Real-world center (when surface is `{ type: "geo" }` and using circle / radial without `points`)
- `lng` (`number`, optional): Real-world longitude of the centre.
- `radius` (`number`, optional): Radius in normalized [-1..1] plane space (circle / radial)
- `radiusKm` (`number`, optional): Real-world radius in km (works on both `{ type: "geo" }` and `{ type: "custom", radiusKm }`)
- `sectors` (`number`, optional): Number of angular sectors when shape === "radial" (default 12)
- `contourAware` (`boolean`, optional): Subtle contour-aware elevation shading & gentle border coupling (default true)
- `opacity` (`number`, optional): Interior tint intensity 0..1 (default 0.34 — airy & legible)
- `tone` (`TopoTone`, optional): Color tone ("red" | "blue" | "yellow" | "amber" | "mint")
- `color` (`string`, optional): Optional custom CSS hex color override

#### `EvaTopoZoneVertex`

A polygon corner: `[x, z]`, or an object with `x`/`z` or `lat`/`lng`.

```ts
type EvaTopoZoneVertex = | [number, number] | { x?: number; z?: number; lat?: number; lng?: number };
```

#### `TopoCustomSurface`

Terrain generated from a seed, landforms, a matrix or a function; no files needed.

- `type` (`"custom"`, required): Procedural terrain or custom elevation data (alternative to `{ type: "geo", lat, lng }`)
- `seed` (`number`, optional): Deterministic seed for ridged multifractal terrain synthesis (default 1)
- `radiusKm` (`number`, optional): Half-width of the terrain patch in km (matches `geo.radiusKm` for km-based zone radii, default 12)
- `range` (`[number, number]`, optional): Physical [min, max] elevation range in `unit` (default [0, 1600])
- `roughness` (`number`, optional): Procedural ridged erosion roughness 0..1 (default 0.48)
- `octaves` (`number`, optional): Fractal detail octaves 1..6 (default 5)
- `features` (`TopoTerrainFeature[]`, optional): Declarative landforms (calderas, mountain ridges, peaks, basins, plateaus)
- `data` (`number[][]`, optional): Optional explicit 2D elevation matrix (row-major north-to-south, west-to-east)
- `sample` (`(x: number, z: number) => number`, optional): Optional custom `(x, z) => number` elevation function in normalized [-1..1] space

#### `TopoGridSurface`

A matrix of values.

- `type` (`"grid"`, required): 2D numeric grid (row-major north-to-south, west-to-east): DEM array, latency grid, LiDAR scan
- `data` (`number[][]`, required): Rows north to south, values west to east.
- `range` (`[number, number]`, optional): Physical [min, max] clamp; derived from data min/max if omitted

#### `TopoLayerKind`

How a stacked layer draws.

```ts
type TopoLayerKind = "heatmap" | "grid" | "contours";
```

#### `TopoSurface`

Where the elevation comes from.

```ts
type TopoSurface = | TopoGeoSurface | TopoTilesSurface | TopoCustomSurface | TopoHeightmapSurface | TopoGridSurface | "flat" | number[][] | ((x: number, z: number) => number);
```

#### `TopoSurfaceMeta`

What `onSurfaceLoad` receives.

- `min` (`number`, required): Lowest elevation.
- `max` (`number`, required): Highest elevation.
- `width` (`number`, required): Columns sampled.
- `height` (`number`, required): Rows sampled.

#### `TopoDemEncoding`

How elevation is packed in RGB.

```ts
type TopoDemEncoding = "terrarium" | "mapbox";
```

#### `TopoGeoSurface`

Real-world terrain from DEM tiles your app serves.

- `type` (`"geo"`, required): Real-world Earth elevation fetched from Terrarium / Mapbox DEM tiles
- `lat` (`number`, required): Latitude of the centre.
- `lng` (`number`, required): Longitude of the centre.
- `radiusKm` (`number`, optional): Half-width of the square terrain patch in kilometers (default 12)
- `tiles` (`number`, optional): Target tile grid density per side to stitch across `radiusKm` (e.g. 2 = ~2×2 tiles, 3 = ~3×3 tiles; max 6)
- `zoom` (`number`, optional): Optional Web Mercator zoom override (2..14); auto-selected from radiusKm & tiles when omitted
- `tileUrl` (`string`, required): RGB DEM tile URL template containing {z}, {x}, {y}. Required: there is no default host.
- `encoding` (`TopoDemEncoding`, optional): Pixel decoding formula (default "terrarium")

#### `TopoHeightmapSurface`

Terrain from one image your app serves.

- `type` (`"heightmap"`, required): Load elevation from any PNG/WebP/JPG heightmap URL
- `src` (`string`, required): URL of the image, served by your app.
- `range` (`[number, number]`, optional): Physical [min, max] elevation for grayscale heightmaps (default [0, 1000])
- `encoding` (`"grayscale" | TopoDemEncoding`, optional): Pixel decoding mode (default "grayscale")

#### `TopoSlippyTile`

One DEM tile by its coordinates.

- `z` (`number`, required): Explicit Web Mercator DEM slippy tile coordinates
- `x` (`number`, required): Tile column.
- `y` (`number`, required): Tile row.
- `tileUrl` (`string`, required): RGB DEM tile URL, which may contain {z}, {x}, {y}. Required: there is no default host.
- `encoding` (`TopoDemEncoding`, optional): Default `terrarium`.

#### `TopoTileSource`

One tile of a `tiles` surface.

```ts
type TopoTileSource = | TopoSlippyTile | TopoGeoSurface | TopoCustomSurface | TopoHeightmapSurface | TopoGridSurface | number[][] | ((x: number, z: number) => number);
```

#### `TopoTilesSurface`

Several tiles stitched into one surface.

- `type` (`"tiles"`, required): Seamlessly combine N tiles (2D `tiles[row][col]` grid or flat array of N tiles) into one continuous undistorted surface
- `tiles` (`TopoTileSource[][] | TopoTileSource[]`, required): Row-major 2D grid `[row][col]` (north-to-south, west-to-east) or flat array of N tiles
- `cols` (`number`, optional): Number of columns when `tiles` is a flat array (auto-inferred from Slippy x/y coords or ceil(sqrt(N)) when omitted)
- `range` (`[number, number]`, optional): Optional physical [min, max] elevation range override; auto-computed across all N tiles when omitted
- `tileResolution` (`number`, optional): Per-tile sample resolution before stitching (auto-scaled from tile count when omitted, clamped 24..128)
- `seamBlend` (`number`, optional): Optional cosine feather width in samples across internal seams when combining independent tiles (default 0)

#### `TopoTone`

Accent colours of the theme.

```ts
type TopoTone = "red" | "blue" | "yellow" | "amber" | "mint";
```

#### `TopoViewPreset`

Camera presets: `3d`, `top`, `low`, and `stack` for layers.

```ts
type TopoViewPreset = "3d" | "top" | "low" | "stack";
```

#### `TopoZoneShape`

Zone outline when no `points` are given.

```ts
type TopoZoneShape = "polygon" | "circle" | "radial";
```

### Helpers

- `generateCustomElevation(spec: TopoCustomSurface, sampleSize = 128): { data: number[][]; range: [number, number] }`: Generates a deterministic 2D elevation grid `{ data, range }` for a custom or procedural terrain spec — the exact same data shape returned by `sampleGeoElevation`.

- `geoProjection(surface: TopoSurface): { toPlaneXZ: (lat: number, lng: number) => [number, number]; kmToNorm: (km: number) => number; } | null`: Places latitude, longitude and kilometres in a geo surface's plane space; null for other surfaces.

- `geoTiles(surface: Omit<TopoGeoSurface, "tileUrl">): { z: number; x: number; y: number }[]`: The DEM tiles `sampleGeoElevation` loads for a patch.

## Accessibility and keyboard

- The map is a `region` named by `@ariaLabel`. View, zoom and fullscreen controls are buttons with names; the pressed view has `aria-pressed`.
- Marker labels are buttons. The callout for the hovered or pinned marker is a `status` region.
- Drag orbits, Shift-drag or right-drag pans, Ctrl or Cmd with the wheel zooms. The zoom buttons do the same job from the keyboard.
- Escape closes the fullscreen dialog. With reduced motion the camera does not animate.

## Themes

- Original: coloured contours with glow.
- Modern: hairline contours, no glow.
- Mono: grey terrain, alarm in white.

## Related

- [System Map](system-map.md): `EvaSystemMap` for a graph of services.
- Post layer: Bloom over Modern and Mono.
