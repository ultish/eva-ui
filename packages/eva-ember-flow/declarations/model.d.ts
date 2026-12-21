/**
 * Logic Flow data model, geometry and seeded listing.
 * Ported from reference/evangelion-react/flow.tsx; the rules and numbers are
 * the reference's.
 */
export type EvaFlowCellState = "ok" | "breach";
export interface EvaFlowCell {
    /** Unique across the whole graph: it names the cell's handles and its breach state. */
    id: string;
    /** Mnemonic printed beside the cell. Edges leaving the right side start at the label's end. */
    label?: string;
    /** Fixed state. */
    state?: EvaFlowCellState;
}
export interface EvaFlowTag {
    /** Cell index the boxed tag sits against. */
    at: number;
    label: string;
}
export interface EvaFlowStackNode {
    id: string;
    type: "stack";
    position: {
        x: number;
        y: number;
    };
    /** Slab name under the stack ("SYNCsys"). */
    name?: string;
    namePosition?: "top" | "bottom";
    /** "lg" is the big main stack: taller cells and a wider column. */
    size?: "md" | "lg";
    /** Boxed address tags in the gutter (A-4, B-4 …). */
    tags?: EvaFlowTag[];
    cells: EvaFlowCell[];
    /** A huge vertical word under the stack (MAIN) with a few lines of tiny text. */
    banner?: {
        text: string;
        sub?: string[];
    };
    gutterWidth?: number;
    cellWidth?: number;
}
export interface EvaFlowListingSection {
    /** Line index the section label sits on. */
    at: number;
    label: string;
    /** Short mnemonic rows under the label, one per line. */
    rows?: string[];
}
export interface EvaFlowListingNode {
    id: string;
    type: "listing";
    position: {
        x: number;
        y: number;
    };
    title?: string;
    /** Number of listing lines. Default 64. */
    lines?: number;
    /** Seed for the generated listing. */
    seed?: number;
    /** Width of the box. Default 220. */
    width?: number;
    /** Underlined section labels and their rows, to the left of the box. */
    sections?: EvaFlowListingSection[];
    /** Width of the column to the left of the box. 0 hides it. Default 96. */
    sideWidth?: number;
    /** Connection points on the box's left edge, at a line index. Ids share the cell namespace. */
    ports?: {
        id: string;
        at: number;
    }[];
    /** "breach" pins the whole listing red, like the second panel on the show's screen. */
    state?: EvaFlowCellState;
}
export type EvaFlowNodeSpec = EvaFlowStackNode | EvaFlowListingNode;
export interface EvaFlowLink {
    id: string;
    /** "nodeId.cellId" */
    from: string;
    /** "nodeId.cellId" (or "nodeId.portId" for a listing) */
    to: string;
    /** Which side of the source cell the line leaves from. Default "right". */
    fromSide?: "left" | "right";
    /** Which side of the target cell it lands on. Default "left". */
    toSide?: "left" | "right";
    /** Two parallel lines. */
    double?: boolean;
    /** 1 hairline, 2 trace, 3 trunk. Default 1. */
    weight?: 1 | 2 | 3;
}
export interface EvaFlowGraph {
    nodes: EvaFlowNodeSpec[];
    links: EvaFlowLink[];
}
export declare const GEOMETRY: {
    readonly md: {
        readonly pitch: 16;
        readonly gap: 3;
        readonly gutter: 34;
        readonly cell: 70;
    };
    readonly lg: {
        readonly pitch: 19;
        readonly gap: 3.5;
        readonly gutter: 36;
        readonly cell: 82;
    };
};
export declare const LISTING_LINE = 10;
export declare function makeListing(seed: number, count: number): string[];
export declare function splitRef(ref: string): [string, string];
export declare const EVA_FLOW_SAMPLE: EvaFlowGraph;
/** Frames the sample like the camera: MAIN and the trace panel are cropped at the edges. */
export declare const EVA_FLOW_SAMPLE_FIT: {
    padding: number;
    nodes: {
        id: string;
    }[];
};
//# sourceMappingURL=model.d.ts.map