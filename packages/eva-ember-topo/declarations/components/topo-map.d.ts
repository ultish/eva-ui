import Component from '@glimmer/component';
import Modifier from 'ember-modifier';
import { type EvaTopoHeader, type EvaTopoLayer, type EvaTopoMarker, type EvaTopoReadout, type EvaTopoSpike, type EvaTopoZone, type LoadedElevation, type NormalizedSpike, type TopoSurface, type TopoSurfaceMeta, type TopoTone, type TopoViewPreset } from '../topo-map-core.ts';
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
            title?: string;
            jp?: string;
            subtitle?: string;
            badge?: string;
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
declare class TopoStage extends Modifier<{
    Element: HTMLElement;
    Args: {
        Named: {
            host: (el: HTMLElement) => EngineHost;
            live: Live;
            ready: (e: TopoEngine) => void;
        };
    };
}> {
    engine: TopoEngine | null;
    last: Live | null;
    modify(element: HTMLElement, _: [], { host, live, ready }: {
        host: (el: HTMLElement) => EngineHost;
        live: Live;
        ready: (e: TopoEngine) => void;
    }): void;
}
export default class EvaTopoMap extends Component<EvaTopoMapSignature> {
    private internalView;
    private internalSelected;
    private hovered;
    webglFailed: boolean;
    isFullscreen: boolean;
    private refocus;
    private closing;
    /** The last finished image load, and the key of the surface it was for. */
    private loaded;
    private failedKey;
    private requestedKey;
    private request;
    private reported;
    private engine;
    private buttons;
    private zoneLabels;
    get activeView(): TopoViewPreset;
    get interactive(): boolean;
    get controls(): boolean;
    get header(): false | (Omit<EvaTopoHeader, "title" | "jp" | "subtitle" | "badge"> & {
        title?: string;
        jp?: string;
        subtitle?: string;
        badge?: string;
    });
    get fullscreen(): boolean;
    /** True when the floating buttons sit over the top-right corner. */
    get hasTopRight(): boolean;
    get showMarkers(): boolean;
    get showLabels(): boolean;
    get tooltip(): false | "click" | "hover";
    get unit(): string;
    get height(): import("@ember/template").TrustedHTML;
    /** Holds the inline map's place while it is in the dialog. */
    get placeholder(): import("@ember/template").TrustedHTML;
    get dialogLabel(): string;
    get views(): {
        id: TopoViewPreset;
        label: string;
    }[];
    get stack(): import("../topo-map-core.ts").LayerStack;
    /** The labelled layers, top of the stack first. */
    get legend(): {
        id: string;
        label: string | undefined;
        tone: TopoTone;
        swatch: import("@ember/template").TrustedHTML | undefined;
    }[];
    /** The base surface counts as one. */
    get layerCount(): number;
    get source(): {
        key: string;
        load: () => Promise<LoadedElevation>;
    } | null;
    get loadState(): "idle" | "error" | "loading";
    get geoCoords(): string | null;
    /** Starts the load a new surface needs. Only the latest request may land or call back. */
    load: import("ember-modifier").FunctionBasedModifier<{
        Args: {
            Positional: [string | undefined, unknown];
            Named: import("ember-modifier/-private/signature").EmptyObject;
        };
        Element: HTMLElement;
    }>;
    get surface(): import("../topo-map-core.ts").ResolvedSurface;
    get elevSpan(): number;
    get elevMax(): number;
    get projection(): {
        toPlaneXZ: (lat: number, lng: number) => [number, number];
        kmToNorm: (km: number) => number;
    } | null;
    get markers(): {
        px: number;
        pz: number;
        id: string;
        label: string;
        detail?: string;
        x?: number;
        z?: number;
        lat?: number;
        lng?: number;
        altitude?: number;
        tone?: TopoTone;
        shape?: import("../topo-map-core.ts").TopoMarkerShape;
        locked?: boolean;
    }[];
    get pinnedId(): string | null;
    get displayedId(): string | null;
    get displayed(): {
        px: number;
        pz: number;
        id: string;
        label: string;
        detail?: string;
        x?: number;
        z?: number;
        lat?: number;
        lng?: number;
        altitude?: number;
        tone?: TopoTone;
        shape?: import("../topo-map-core.ts").TopoMarkerShape;
        locked?: boolean;
    } | null;
    get displayedPinned(): boolean;
    get metaLine(): string;
    get rulerTicks(): string[];
    get spikes(): NormalizedSpike[];
    get zones(): import("../topo-map-core.ts").ResolvedZone[];
    get scene(): EngineScene;
    get live(): Live;
    makeHost: (stage: HTMLElement) => EngineHost;
    ready: (engine: TopoEngine) => void;
    stageMod: typeof TopoStage;
    hotspot: import("ember-modifier").FunctionBasedModifier<{
        Args: {
            Positional: [string];
            Named: import("ember-modifier/-private/signature").EmptyObject;
        };
        Element: HTMLElement;
    }>;
    /** The engine writes opacity and transform on the label, so its colour is set here, not in a style attribute. */
    zoneLabel: import("ember-modifier").FunctionBasedModifier<{
        Args: {
            Positional: [string, string | undefined];
            Named: import("ember-modifier/-private/signature").EmptyObject;
        };
        Element: HTMLElement;
    }>;
    pickView: (view: TopoViewPreset) => void;
    select: (id: string | null) => void;
    openFullscreen: () => void;
    /** Fades the dialog out, then puts the map back inline. */
    exitFullscreen: (dialog: HTMLDialogElement) => Promise<void>;
    exit: (e: Event) => void;
    modal: import("ember-modifier").FunctionBasedModifier<{
        Args: {
            Positional: unknown[];
            Named: import("ember-modifier/-private/signature").EmptyObject;
        };
        Element: HTMLDialogElement;
    }>;
    /** Escape goes through `exitFullscreen`, so the dialog can fade. */
    escape: (e: KeyboardEvent) => void;
    /** Closed by the browser rather than by us. */
    closed: () => void;
    /** The button that opened the dialog was replaced, so focus its successor. */
    opener: import("ember-modifier").FunctionBasedModifier<{
        Args: {
            Positional: unknown[];
            Named: import("ember-modifier/-private/signature").EmptyObject;
        };
        Element: HTMLElement;
    }>;
    zoomIn: () => void | undefined;
    zoomOut: () => void | undefined;
    onPointerDown: (e: PointerEvent) => void;
    onPointerMove: (e: PointerEvent) => void;
    onPointerUp: (e: PointerEvent) => void;
    noMenu: (e: Event) => void;
    enter: (id: string) => void;
    leave: (id: string) => void;
    /** Removing or moving a focused button blurs it in the middle of a render,
        where tracked state cannot be written, so wait for the render to end. */
    blurred: (id: string) => void;
    toggle: (id: string, e: Event) => void;
    isSet: (n: number | undefined) => n is number;
    isPinned: (id: string) => boolean;
    isActive: (id: string) => boolean;
    isHover: (id: string) => boolean;
    isView: (id: string) => boolean;
    isLoad: (state: string) => boolean;
    pct: (n: number) => import("@ember/template").TrustedHTML;
    label: (m: {
        label: string;
        px: number;
        pz: number;
    }) => string;
    tone: (t?: string) => string;
    get displayedTone(): TopoTone;
}
export {};
//# sourceMappingURL=topo-map.d.ts.map