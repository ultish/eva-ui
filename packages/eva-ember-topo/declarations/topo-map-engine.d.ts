import { type LayerStack, type NormalizedSpike, type ResolvedSurface, type ResolvedZone, type TopoSkin, type TopoTone, type TopoViewPreset, type TopoMarkerShape } from './topo-map-core.ts';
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
/** The Topo Map skin, from the --tms-* tokens the active theme sets. */
export declare function readTopoSkin(element: Element): TopoSkin;
/** One WebGL scene: terrain, spikes, markers, orbit camera. `destroy()` frees the GL context. */
export declare class TopoEngine {
    failed: boolean;
    readonly cam: {
        yaw: number;
        pitch: number;
        dist: number;
        targetX: number;
        targetY: number;
        targetZ: number;
        goalYaw: number;
        goalPitch: number;
        goalDist: number;
        goalTargetX: number;
        goalTargetY: number;
        goalTargetZ: number;
        dragging: boolean;
        dragMode: "orbit" | "pan";
        moved: boolean;
        downX: number;
        downY: number;
        lastX: number;
        lastY: number;
    };
    private renderer;
    private scene;
    private camera;
    private terrainGroup;
    private overlayGroup;
    private gaugeGroup;
    private layerGroup;
    private layerDisposables;
    private disposables;
    private overlayDisposables;
    private frameMat;
    private terrainMat;
    /** Signed distances to the zone edges: zones 0-3 in the first texture's channels, 4-7 in the second's. */
    private zoneTextures;
    private zoneAnchors;
    private zoneLabelState;
    private uniforms;
    private spikePos;
    private spikeParams;
    private rotating;
    private anchors;
    private spike;
    private cfg;
    private view;
    private skin;
    private w;
    private h;
    private visible;
    private raf;
    private prev;
    private elapsed;
    private dirty;
    private gaugeShown;
    private lastTel;
    private lastCallout;
    private lastLeader;
    private calloutShown;
    private calloutW;
    private calloutH;
    private markerStyle;
    private reduced;
    private ro?;
    private calloutRo?;
    private io?;
    private themed?;
    private destroyed;
    private tmp;
    private cleanups;
    private host;
    constructor(host: EngineHost, scene: EngineScene, view: TopoViewPreset);
    private applyScene;
    /** Apply new props. Cheap when nothing that needs a rebuild changed. */
    update(next: EngineScene, view: TopoViewPreset): void;
    setView(view: TopoViewPreset): void;
    /** Rebuild the markers after the pin changes. */
    refreshMarkers(): void;
    private bakeZones;
    private styleZones;
    private rebuildTerrain;
    private rebuildOverlay;
    private disposeLayers;
    private rebuildLayers;
    /** Re-read the --tms-* tokens after a theme change. */
    restyle(): void;
    private applyTheme;
    private aspect;
    /** Zoom-out bound; a visible stack widens it, except looking straight down. */
    private maxDist;
    private snapCamera;
    zoom(factor: number): void;
    pointerDown(e: PointerEvent): void;
    pointerMove(e: PointerEvent): void;
    /** Returns true when the gesture was a plain click, not a drag. */
    pointerUp(): boolean;
    private resize;
    markDirty(): void;
    private startLoop;
    private stopLoop;
    private project;
    private tick;
    private hud;
    /** Stop the loop and free every GL resource, including the context. */
    destroy(): void;
}
//# sourceMappingURL=topo-map-engine.d.ts.map