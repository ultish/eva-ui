import { registerDestructor } from '@ember/destroyable';
import type Owner from '@ember/owner';
import type RouterService from '@ember/routing/router-service';
import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

const STORAGE_KEY = 'eva-post';

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.matches('select, textarea, input:not([type="checkbox"])'));

/** Whether the post layer is on: a switch, the `P` key, and `?post=0|off`. */
export default class EvaPostService extends Service {
  @service declare private router: RouterService;

  @tracked private chosen: boolean | undefined;
  private remembered = localStorage.getItem(STORAGE_KEY) !== 'off';

  /** Set once WebGPU could not start; the layer then stays away. */
  @tracked unavailable = false;

  constructor(owner?: Owner) {
    super(owner);
    this.unavailable = !('gpu' in navigator && navigator.gpu);
    window.addEventListener('keydown', this.onKey);
    registerDestructor(this, () =>
      window.removeEventListener('keydown', this.onKey),
    );
  }

  /** Whether the layer is switched on. `?post=0` or `off` turns it off; a choice is remembered. */
  get enabled(): boolean {
    if (this.chosen !== undefined) return this.chosen;
    const param = this.router.currentRoute?.queryParams['post'];
    if (param === '0' || param === 'off') return false;
    return this.remembered;
  }

  /** Switches it and remembers the choice. */
  setEnabled = (next: boolean) => {
    localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    this.chosen = next;
  };

  /** Flips `enabled`; the `P` key does the same. */
  toggle = () => this.setEnabled(!this.enabled);

  private onKey = (event: KeyboardEvent) => {
    if (event.key !== 'p' && event.key !== 'P') return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (!isTyping(event.target)) this.toggle();
  };
}

declare module '@ember/service' {
  interface Registry {
    'eva-post': EvaPostService;
  }
}
