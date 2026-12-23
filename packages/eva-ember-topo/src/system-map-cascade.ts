import { cached, tracked } from '@glimmer/tracking';
import {
  REDUCE_QUERY,
  SYSTEM_MAP_STEP_MS,
  cascadeSchedule,
  type EvaSystemMapData,
} from './system-map-model.ts';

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
  @tracked private elapsed: number | null = null;
  @tracked private run = 0;
  private raf = 0;

  private source: () => EvaSystemMapData;
  private opts: SystemMapCascadeOptions;

  constructor(
    source: () => EvaSystemMapData,
    opts: SystemMapCascadeOptions = {},
  ) {
    this.source = source;
    this.opts = opts;
  }

  private get duration() {
    return this.opts.duration ?? 2500;
  }
  private get stage() {
    return this.opts.stage ?? 300;
  }

  @cached private get arrive() {
    const data = this.source();
    const origin =
      this.opts.origin ??
      (data.nodes.find((n) => n.kind === 'relay') ?? data.nodes[0])?.id;
    return cascadeSchedule(data.links ?? [], origin, this.duration, this.stage);
  }

  /** Starts the cascade from the beginning. */
  start = () => {
    this.stopLoop();
    if (window.matchMedia(REDUCE_QUERY).matches) {
      this.run = 0;
      this.elapsed = this.duration;
      return;
    }
    this.elapsed = 0;
    this.run += 1;
    const t0 = performance.now();
    const tick = () => {
      // stepped, like the rest of the map
      const e =
        Math.floor((performance.now() - t0) / SYSTEM_MAP_STEP_MS) *
        SYSTEM_MAP_STEP_MS;
      this.elapsed = Math.min(this.duration, e);
      this.raf = e < this.duration ? requestAnimationFrame(tick) : 0;
    };
    this.raf = requestAnimationFrame(tick);
  };

  /** Returns to the source data. */
  reset = () => {
    this.stopLoop();
    this.run = 0;
    this.elapsed = null;
  };

  /** call when the owner is torn down */
  stopLoop = () => {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  };

  /** Whether it is still spreading. */
  get running() {
    return this.run > 0 && this.elapsed !== null && this.elapsed < this.duration;
  }

  /** Whether every reachable node has failed. */
  get done() {
    return this.elapsed !== null && this.elapsed >= this.duration;
  }

  /** The source data with the failures so far; pass its members to `EvaSystemMap`. */
  get data(): EvaSystemMapData {
    const data = this.source();
    const elapsed = this.elapsed;
    if (elapsed === null) return data;
    const { stage, arrive } = this;
    return {
      ...data,
      nodes: data.nodes.map((n) => {
        const a = arrive.get(n.id);
        if (a === undefined || elapsed < a) return n;
        if (elapsed < a + stage) return { ...n, status: 'warn' as const };
        return {
          ...n,
          status: 'fail' as const,
          verdict: n.verdict ? ('reject' as const) : undefined,
        };
      }),
    };
  }
}
