import Component from '@glimmer/component';
import { htmlSafe } from '@ember/template';
import { type EvaSystemMapData, type Layout, type Seg, type SystemMapLayout, type SystemMapLink, type SystemMapNode, type SystemMapPlate, type SystemMapStatus, type SystemMapVerdict } from '../system-map-model.ts';
export interface EvaSystemMapSignature {
    /** The frame around the map. */
    Element: HTMLDivElement;
    Args: {
        /** The nodes. */
        nodes: SystemMapNode[];
        /** Bars between nodes. */
        links?: SystemMapLink[];
        /** Named clusters, for the `clusters` layout. */
        groups?: EvaSystemMapData['groups'];
        /** id of the node drawn as the centre plate */
        center?: string;
        /** Corner texts: code, lines, title and result. */
        plate?: SystemMapPlate;
        /** `auto` (default), `triad`, `clusters` or `ring`. */
        layout?: SystemMapLayout;
        /** controlled selected node id */
        selected?: string | null;
        /** Initially selected node id when `@selected` is not given. */
        defaultSelected?: string | null;
        /** Called with the node selected, or null when the selection is cleared. */
        onSelect?: (node: SystemMapNode | null) => void;
        /** shorter frame and file block, for a dashboard card */
        compact?: boolean;
        /** packets on the live bars and the status flicker (default true) */
        animate?: boolean;
        /** below this many CSS px per drawing unit the map scrolls sideways instead of shrinking (default 0.62) */
        minScale?: number;
        /** Accessible name of the map. */
        ariaLabel?: string;
    };
}
type BarState = 'ok' | 'warn' | 'severed' | 'offline';
type Bar = {
    key: string;
    link: SystemMapLink;
    state: BarState;
    hw: number;
    full: Seg;
    vis: Seg;
    phase: number;
};
type BarShape = {
    key: string;
    trace: boolean;
    severed: boolean;
    state?: BarState;
    points?: string;
    near?: string;
    far?: string;
    x1?: string;
    y1?: string;
    x2?: string;
    y2?: string;
};
type Slab = {
    id: string;
    node: SystemMapNode;
    selected: boolean;
    status: SystemMapStatus;
    kind: string | undefined;
    aria: string;
    core: boolean;
    tx: string;
    ty: string;
    text: string;
    style: ReturnType<typeof htmlSafe>;
    rx?: string;
    ry?: string;
    rw?: string;
    rh?: string;
    points?: string;
    blocks: {
        x: string;
        y: string;
        w: string;
        h: string;
    }[];
    value?: {
        y: string;
        text: string;
        style: ReturnType<typeof htmlSafe>;
    };
    plate?: {
        verdict: SystemMapVerdict;
        x: string;
        y: string;
        w: string;
        h: string;
        cx: string;
        y1: string;
        y2: string;
        a: string | undefined;
        b: string | undefined;
        style: ReturnType<typeof htmlSafe>;
    };
    mark?: {
        verdict: SystemMapVerdict;
        x: string;
        y: string;
        text: string;
        style: ReturnType<typeof htmlSafe>;
    };
};
export default class EvaSystemMap extends Component<EvaSystemMapSignature> {
    private internalSel;
    private clock;
    private reduced;
    /** plain state, filled while the slabs are computed: nothing tracked is written during render */
    private flicker;
    private clockNow;
    private prevStatus;
    get compact(): boolean;
    get live(): boolean;
    get sel(): string | null;
    get L(): Layout;
    /** a motion preference change, the stepped clock, and the status flicker */
    motion: import("ember-modifier").FunctionBasedModifier<{
        Args: {
            Positional: [boolean];
            Named: import("ember-modifier/-private/signature").EmptyObject;
        };
        Element: Element;
    }>;
    /** status changes flicker between the old and the new fill for a few steps */
    private watchStatus;
    choose: (n: SystemMapNode) => void;
    onKey: (n: SystemMapNode, e: KeyboardEvent) => void;
    private get byId();
    get bars(): Bar[];
    get frames(): {
        id: string;
        points: string;
        label: string;
        lx: string;
        ly: string;
        anchor: string;
    }[];
    get barShapes(): BarShape[];
    /** a stepped scan along each live bar, from → to */
    get packets(): {
        key: string;
        state: BarState;
        x: string;
        y: string;
        size: string;
    }[];
    get linkLabels(): {
        key: string;
        state: BarState;
        text: string;
        rx: string;
        ry: string;
        rw: string;
        tx: string;
        ty: string;
        style: import("@ember/template").TrustedHTML;
    }[];
    get slabs(): Slab[];
    get selNode(): SystemMapNode | undefined;
    get fileLines(): {
        k: string;
        strong: boolean;
        x: string;
        y: string;
        text: string;
        style: import("@ember/template").TrustedHTML;
    }[];
    get title(): {
        x: string;
        y: string;
        text: string;
        style: import("@ember/template").TrustedHTML;
        chip: {
            tone: SystemMapStatus;
            x: string;
            y: string;
            w: string;
            h: string;
            tx: string;
            ty: string;
            text: string;
            style: import("@ember/template").TrustedHTML;
        } | undefined;
    } | undefined;
    get viewBox(): string;
    get svgStyle(): import("@ember/template").TrustedHTML;
    get label(): string;
}
export {};
//# sourceMappingURL=system-map.d.ts.map