import { registerDestructor } from '@ember/destroyable';
import { tracked } from '@glimmer/tracking';
import {
  planEvaFlowIntrusion,
  type EvaFlowGraph,
  type EvaFlowIntrusionOptions,
} from './model.ts';

/**
 * Drives the spread. `start()` runs it against the clock (or jumps to the end
 * under prefers-reduced-motion), `purge()` resets to all mint. Read `breached`
 * for the ids that have fallen so far.
 */
export class EvaFlowIntrusion {
  /** The ordered flips, decided at construction. */
  private readonly plan: ReturnType<typeof planEvaFlowIntrusion>;
  /** Ticks run so far. */
  @tracked step = 0;
  @tracked private on = false;
  private t0 = 0;
  private timer: number | undefined;

  constructor(graph: EvaFlowGraph, opts: EvaFlowIntrusionOptions = {}) {
    this.plan = planEvaFlowIntrusion(graph, opts);
    registerDestructor(this, () => window.clearTimeout(this.timer));
  }

  /** Ticks in the plan. */
  get total(): number {
    return this.plan.steps.length;
  }
  /** Whether it is spreading. */
  get running() {
    return this.on && this.step < this.total;
  }
  /** Whether the plan has finished. */
  get done() {
    return this.step >= this.total;
  }
  /** Cell ids fallen so far; pass to `@breached`. */
  get breached(): string[] {
    return this.plan.steps.slice(0, this.step).flat();
  }

  /** Runs from the beginning, or jumps to the end with reduced motion. */
  start = () => {
    window.clearTimeout(this.timer);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.step = this.total;
      this.on = false;
      return;
    }
    this.t0 = performance.now();
    this.step = 0;
    this.on = true;
    this.schedule();
  };
  /** Holds at the current step. */
  stop = () => {
    window.clearTimeout(this.timer);
    this.on = false;
  };
  /** Resets to nothing breached. */
  purge = () => {
    this.stop();
    this.step = 0;
  };
  /** Jumps to the end. */
  complete = () => {
    this.stop();
    this.step = this.total;
  };

  // scheduled against the start time, so timer lateness never adds up and the
  // flips stay in step with the packets drawn on the links
  private schedule() {
    if (!this.running) return;
    const wait = Math.max(0, this.t0 + this.plan.times[this.step]! - performance.now());
    this.timer = window.setTimeout(() => {
      const now = performance.now() - this.t0;
      let next = this.step + 1;
      while (next < this.total && this.plan.times[next]! <= now) next++;
      this.step = next;
      this.schedule();
    }, wait);
  }
}
