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
  readonly plan: ReturnType<typeof planEvaFlowIntrusion>;
  @tracked step = 0;
  @tracked private on = false;
  private t0 = 0;
  private timer: number | undefined;

  constructor(graph: EvaFlowGraph, opts: EvaFlowIntrusionOptions = {}) {
    this.plan = planEvaFlowIntrusion(graph, opts);
    registerDestructor(this, () => window.clearTimeout(this.timer));
  }

  get total() {
    return this.plan.steps.length;
  }
  get running() {
    return this.on && this.step < this.total;
  }
  get done() {
    return this.step >= this.total;
  }
  get breached(): string[] {
    return this.plan.steps.slice(0, this.step).flat();
  }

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
  stop = () => {
    window.clearTimeout(this.timer);
    this.on = false;
  };
  purge = () => {
    this.stop();
    this.step = 0;
  };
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
