export type SystemMapStatus = 'ok' | 'warn' | 'fail' | 'offline' | 'idle';
export type SystemMapVerdict = 'approve' | 'reject' | 'pending';
export type SystemMapLayout = 'auto' | 'triad' | 'clusters' | 'ring';
export type SystemMapAlert = 'standby' | 'contact' | 'critical' | 'berserk';
export interface SystemMapNode {
    id: string;
    label: string;
    /** printed after the label: CORTEX·2, API·7F9C */
    code?: string | undefined;
    /** free text: "chamber", "node", "pod", "vehicle" … Read out on select, exposed as data-kind. */
    kind?: string | undefined;
    status?: SystemMapStatus | undefined;
    verdict?: SystemMapVerdict | undefined;
    group?: string | undefined;
    /** the group's hub in the clusters layout (default: the group's first node) */
    hub?: boolean | undefined;
    /** short live value printed in the slab: "62%", "CPU 41%" */
    value?: string | undefined;
    /** extra lines for the file block when the node is selected */
    meta?: string[] | undefined;
}
export interface SystemMapLink {
    from: string;
    to: string;
    /** "fail" severs the bar; a failed endpoint severs it too. "offline" draws no bar, only a dashed trace. */
    status?: SystemMapStatus | undefined;
    label?: string | undefined;
    weight?: 1 | 2 | 3 | undefined;
}
export interface SystemMapGroup {
    id: string;
    label: string;
    code?: string | undefined;
}
export interface SystemMapPlate {
    /** CODE : 204 */
    code?: string;
    /** the file block under the code line */
    lines?: string[];
    /** the large kanji title in the opposite corner, e.g. 決議 */
    title?: string;
    /** the boxed result beside the title */
    result?: {
        label: string;
        tone?: SystemMapStatus;
    };
}
export interface EvaSystemMapData {
    nodes: SystemMapNode[];
    links?: SystemMapLink[] | undefined;
    groups?: SystemMapGroup[] | undefined;
    /** id of the node drawn as the centre plate */
    center?: string | undefined;
    plate?: SystemMapPlate | undefined;
    layout?: SystemMapLayout | undefined;
}
export type Corner = 'tl' | 'tr' | 'br' | 'bl';
export type Pt = {
    x: number;
    y: number;
};
export type Seg = {
    a: Pt;
    b: Pt;
};
export type Placed = {
    node: SystemMapNode;
    status: SystemMapStatus;
    x: number;
    y: number;
    w: number;
    h: number;
    cuts: Corner[];
    cut: number;
    core: boolean;
    fs: number;
    /** triad: which side the vertical verdict plate goes */
    verdictSide?: 'left' | 'right';
};
/** `right`: the label sits at the frame's right end, away from the bar that comes in from the centre */
export type Frame = {
    id: string;
    label: string;
    x: number;
    y: number;
    w: number;
    h: number;
    right: boolean;
};
export type Layout = {
    kind: Exclude<SystemMapLayout, 'auto'>;
    vb: {
        x: number;
        y: number;
        w: number;
        h: number;
    };
    placed: Placed[];
    frames: Frame[];
    /** bar half-width per weight unit */
    bar: number;
    file: {
        x: number;
        y: number;
        fs: number;
        max: number;
        width: number;
    };
    title: {
        x: number;
        y: number;
        fs: number;
    };
};
export declare const f1: (n: number) => number;
export declare function slabPoints(p: Pick<Placed, 'x' | 'y' | 'w' | 'h' | 'cuts' | 'cut'>): string;
/** where the ray from the centre of a box towards `to` leaves the box */
export declare function exitPoint(p: Placed, to: Pt): Pt;
export declare function resolveLayout(data: Pick<EvaSystemMapData, 'nodes' | 'center' | 'layout'>): Exclude<SystemMapLayout, 'auto'>;
export declare function layoutTriad(data: EvaSystemMapData, compact: boolean): Layout;
export declare function layoutClusters(data: EvaSystemMapData, compact: boolean, mode: 'clusters' | 'ring'): Layout;
export declare function computeLayout(data: EvaSystemMapData, compact: boolean): Layout;
/** a bar as a polygon; `slantA` / `slantB` cut that end at an angle */
export declare function barPoints(a: Pt, b: Pt, hw: number, slantA?: number, slantB?: number): string;
export declare const lerp: (s: Seg, t: number) => Pt;
export declare function hash(s: string): number;
export declare const STATUS_WORD: Record<SystemMapStatus, string>;
export declare const VERDICT_JP: Record<SystemMapVerdict, string>;
export declare const VERDICT_EN: Record<SystemMapVerdict, string>;
export declare const nameOf: (n: SystemMapNode) => string;
export declare const fit: (s: string, width: number, fs: number, k?: number) => string;
/** one step of the show's stepped motion, ms */
export declare const SYSTEM_MAP_STEP_MS = 70;
export declare const PACKET_STEPS = 9;
export declare const FLICKER_STEPS = 6;
export declare const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
/**
 * Fail nodes: each turns "fail" (a verdict turns "reject"), and when it is a
 * group's hub the rest of that group goes "offline". Links that touch a
 * failed node sever on their own.
 */
export declare function systemMapFail(data: EvaSystemMapData, ids: readonly string[]): EvaSystemMapData;
/**
 * The three-chamber decision screen for an alert level. Berserk: the third
 * chamber fails and rejects. `failed` fails more chambers by id
 * ("thalamus", "cortex", "medulla"); the result plate counts the votes.
 */
export declare function systemMapTriad(alert?: SystemMapAlert, failed?: readonly string[]): EvaSystemMapData;
/**
 * A Kubernetes cluster: the control plane in the centre, four worker nodes as
 * the group hubs, their pods round them. `failed` defaults to one worker
 * down: its bars sever and its pods go offline.
 */
export declare function systemMapKubernetes(failed?: readonly string[]): EvaSystemMapData;
/**
 * A vehicle fleet: a ground hub in the centre, one relay per region, vehicles
 * round their relay. Connectivity reads from the links: degraded links are
 * amber, lost ones drop to a dashed trace. `failed` defaults to none.
 */
export declare function systemMapFleet(failed?: readonly string[], size?: {
    regions?: number;
    units?: number;
}): EvaSystemMapData;
/**
 * When a failure wave reaches each node, in ms from the start: hops are
 * weighted (a backbone hop is slower than a hop out to a vehicle) and
 * siblings are staggered, then the whole schedule is scaled to finish on time.
 */
export declare function cascadeSchedule(links: readonly SystemMapLink[], origin: string | undefined, duration: number, stage: number): Map<string, number>;
//# sourceMappingURL=system-map-model.d.ts.map