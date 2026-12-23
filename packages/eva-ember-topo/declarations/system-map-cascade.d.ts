import { type EvaSystemMapData } from './system-map-model.ts';
/** Where a cascade starts and how fast it spreads. */
export interface SystemMapCascadeOptions {
    /** the node it starts at (default: the first node with kind "relay", else the first node) */
    origin?: string;
    /** ms from start until the last node is red (default 2500) */
    duration?: number;
    /** ms each node spends amber before it goes red (default 300) */
    stage?: number;
}
/**
 * A failure that spreads link by link from one node until the whole map is
 * down: each node goes amber as the wave reaches it, then red `stage` ms
 * later, and every link to a red node severs. Members of a cluster fall one
 * after another round their hub. Pass `.data` to EvaSystemMap; `start()` and
 * `reset()` drive it. Reduced motion jumps to the end.
 */
export default class SystemMapCascade {
    private elapsed;
    private run;
    private raf;
    private source;
    private opts;
    constructor(source: () => EvaSystemMapData, opts?: SystemMapCascadeOptions);
    private get duration();
    private get stage();
    private get arrive();
    /** Starts the cascade from the beginning. */
    start: () => void;
    /** Returns to the source data. */
    reset: () => void;
    /** call when the owner is torn down */
    stopLoop: () => void;
    /** Whether it is still spreading. */
    get running(): boolean;
    /** Whether every reachable node has failed. */
    get done(): boolean;
    /** The source data with the failures so far; pass its members to `EvaSystemMap`. */
    get data(): EvaSystemMapData;
}
//# sourceMappingURL=system-map-cascade.d.ts.map