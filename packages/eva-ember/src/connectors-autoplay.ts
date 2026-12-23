import { tracked } from '@glimmer/tracking';
import { registerDestructor } from '@ember/destroyable';
import {
  connectorsAutoplayFrame,
  type ConnectorsAutoplayOptions,
} from './connectors-wall.ts';

/**
 * Plays the wall by itself. Starting from `target` (the ids seated at rest),
 * `seated` severs them one by one in wall order, rests, seats them again in the
 * same order, rests, and loops. Pass it to `EvaConnectors` as `@value`.
 *
 * The loop waits while the tab is hidden and does not run under
 * prefers-reduced-motion. Create it with the owner (a component) that should
 * stop it. Pass `running: false`, or set `running` to false later, to hold the
 * wall on `target`.
 */
export default class ConnectorsAutoplay {
  @tracked private tick = 0;
  /** The ids seated at rest, where each loop starts. */
  @tracked target: readonly string[];
  /** False holds the wall on `target`. */
  @tracked running: boolean;
  private options: ConnectorsAutoplayOptions;
  private timer: number | undefined;

  constructor(
    owner: object,
    target: readonly string[],
    options: ConnectorsAutoplayOptions = {},
  ) {
    this.target = target;
    this.options = options;
    this.running = options.running ?? true;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.timer = window.setInterval(() => {
        if (this.running && !document.hidden) this.tick += 1;
      }, options.stepMs ?? 60);
      registerDestructor(owner, () => window.clearInterval(this.timer));
    }
  }

  /** The ids seated right now. */
  get seated(): string[] {
    return connectorsAutoplayFrame(this.target, this.tick, {
      ...this.options,
      running: this.running,
    });
  }
}
