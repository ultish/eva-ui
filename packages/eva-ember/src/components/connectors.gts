import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { registerDestructor } from '@ember/destroyable';
import type Owner from '@ember/owner';
import { htmlSafe } from '@ember/template';
import { on } from '@ember/modifier';
import { modifier } from 'ember-modifier';
import {
  ALL_IDS,
  BARS,
  CONNECTORS_SWEEP_MS,
  R,
  SKEW,
  WIRING,
  colOf,
  band,
  u,
  connectorsPreset,
} from '../connectors-wall.ts';

/** One bar per connector, or a plug and a socket. */
export type ConnectorsVariant = 'slab' | 'coupling';
/** How much text the wall prints. */
export type ConnectorsLabels = 'all' | 'codes' | 'none';

interface Signature {
  Args: {
    /** Ids of the seated connectors. Uncontrolled when omitted. */
    value?: readonly string[];
    /**
     * Seated ids when uncontrolled; the critical level when omitted.
     * @default connectorsPreset('critical')
     */
    defaultValue?: readonly string[];
    /** Called with the new seated ids after a click. */
    onValueChange?: (ids: string[]) => void;
    /**
     * Change it to replay the sweep.
     * @default 0
     */
    sweepKey?: string | number;
    /**
     * Also play the sweep once on mount.
     * @default false
     */
    sweepOnMount?: boolean;
    /**
     * Let a click seat or sever a single connector.
     * @default true
     */
    interactive?: boolean;
    /**
     * `coupling` splits each bar into a plug and a socket.
     * @default 'slab'
     */
    variant?: ConnectorsVariant;
    /**
     * The amber wiring behind the wall.
     * @default true
     */
    traces?: boolean;
    /**
     * The BORDER-LINE plate across column c.
     * @default true
     */
    borderLine?: boolean;
    /**
     * The red ABSOLUTE-LINE leads and feeder, with their captions.
     * @default true
     */
    absoluteLines?: boolean;
    /**
     * Which text to print: everything, only the row numbers and codes, or none.
     * @default 'all'
     */
    labels?: ConnectorsLabels;
  };
  /** The scrolling wrapper, a focusable group named "Connector wall". */
  Element: HTMLDivElement;
}

const SWEEP_STYLE = htmlSafe(`--cb-sweep: ${CONNECTORS_SWEEP_MS}ms`);
const VIEWBOX = '0 0 1060 520';

const c = colOf('c');
const plateBand = band(c, c.plateAt!);
const PLATE_STYLE = htmlSafe(
  `left: ${u(c.x - 18)}; top: ${u(plateBand + R + 2 + 18 * Math.tan((SKEW * Math.PI) / 180))}; transform: skewY(${(-SKEW).toFixed(2)}deg)`,
);

const BAR_VIEW = BARS.map((bar) => ({
  id: bar.id,
  code: bar.code,
  slope: bar.col.slope === '-' ? 'flat' : bar.col.slope === '/' ? 'rise' : 'fall',
  style: htmlSafe(
    `left: ${u(bar.x)}; top: ${u(bar.y)}; transform: skewY(${bar.skew.toFixed(2)}deg); --cb-delay: ${bar.delay}ms`,
  ),
}));

const NODE_VIEW = WIRING.nodes.map(([x, y]) => ({ x: x - 2.5, y: y - 2.5 }));

/** Position of each label, computed once. */
const LABEL_VIEW = WIRING.labels.map((l) => ({
  ...l,
  style: htmlSafe(`left: ${u(l.x)}; top: ${u(l.y)}`),
}));

const reduceMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Watches what the wall shows. When `sweepKey` changes the sweep restarts; when
 * the seated set changes after that, the connectors that changed flicker.
 */
const watch = modifier(
  (
    _element: Element,
    [seated, sweepKey]: [readonly string[], string | number],
    { wall }: { wall: EvaConnectors },
  ) => {
    wall.observe(seated, sweepKey);
  },
);

/** Drag sideways with a mouse to scroll the wall; a drag never counts as a click. */
interface Drag {
  x: number;
  left: number;
  moved: boolean;
}

export default class EvaConnectors extends Component<Signature> {
  @tracked private internal: readonly string[] =
    this.args.defaultValue ?? connectorsPreset('critical');
  @tracked phase: 'sweep' | 'done' = this.args.sweepOnMount ? 'sweep' : 'done';
  @tracked touched: ReadonlySet<string> = new Set();

  /** what `touched` will show, readable without consuming it */
  private flipped: ReadonlySet<string> = new Set();
  private lastKey = this.args.sweepKey ?? 0;
  private lastSeated: ReadonlySet<string> | undefined;
  private timer: number | undefined;
  private drag: Drag | null = null;
  private swallowClick = false;

  constructor(owner: Owner, args: Signature['Args']) {
    super(owner, args);
    registerDestructor(this, () => window.clearTimeout(this.timer));
  }

  get seated(): readonly string[] {
    return this.args.value ?? this.internal;
  }

  get seatedSet(): ReadonlySet<string> {
    return new Set(this.seated);
  }

  get sweepKey() {
    return this.args.sweepKey ?? 0;
  }

  get sweepKeys() {
    return [this.sweepKey];
  }

  get variant() {
    return this.args.variant ?? 'slab';
  }

  get coupling() {
    return this.variant === 'coupling';
  }

  get interactive() {
    return this.args.interactive ?? true;
  }

  get count() {
    return `${this.seated.length}/${ALL_IDS.length}`;
  }

  get showBorderLine() {
    return this.args.borderLine ?? true;
  }

  get traces() {
    const traces = this.args.traces ?? true;
    const absolute = this.args.absoluteLines ?? true;
    return WIRING.traces.filter((t) => (t.tone === 'red' ? absolute : traces));
  }

  get nodes() {
    return (this.args.traces ?? true) ? NODE_VIEW : [];
  }

  get labels() {
    const mode = this.args.labels ?? 'all';
    const absolute = this.args.absoluteLines ?? true;
    return LABEL_VIEW.filter((l) => {
      if (mode === 'none') return false;
      if (l.absolute) return absolute && mode === 'all';
      return mode === 'all' || l.kind === 'code' || l.kind === 'num';
    });
  }

  get bars() {
    const seated = this.seatedSet;
    return BAR_VIEW.map((bar) => ({
      ...bar,
      on: seated.has(bar.id),
      label: `${bar.code} ${seated.has(bar.id) ? 'seated' : 'severed'}`,
      flip: this.touched.has(bar.id),
    }));
  }

  get sweepStyle() {
    return SWEEP_STYLE;
  }

  get viewBox() {
    return VIEWBOX;
  }

  get plateStyle() {
    return PLATE_STYLE;
  }

  watch = watch;

  /**
   * Called after every render with what the wall shows. The wall has already
   * rendered, so state it changes is written on the next microtask.
   */
  observe(seated: readonly string[], sweepKey: string | number) {
    const now = new Set(seated);
    const before = this.lastSeated;
    this.lastSeated = now;
    if (before === undefined) {
      if (this.phase === 'sweep') this.endSweepLater();
      return;
    }
    if (this.lastKey !== sweepKey) {
      this.lastKey = sweepKey;
      this.flipped = new Set();
      queueMicrotask(() => {
        this.touched = new Set();
        this.phase = 'sweep';
      });
      this.endSweepLater();
      return;
    }
    const changed = ALL_IDS.filter(
      (id) => now.has(id) !== before.has(id) && !this.flipped.has(id),
    );
    if (!changed.length) return;
    this.flipped = new Set([...this.flipped, ...changed]);
    queueMicrotask(() => (this.touched = this.flipped));
  }

  private endSweepLater() {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(
      () => (this.phase = 'done'),
      reduceMotion() ? 0 : CONNECTORS_SWEEP_MS,
    );
  }

  toggle = (id: string) => {
    if (!this.interactive) return;
    const next = this.seatedSet.has(id)
      ? this.seated.filter((x) => x !== id)
      : [...this.seated, id];
    if (this.args.value === undefined) this.internal = next;
    this.args.onValueChange?.([...next]);
  };

  pressBar = (event: Event) => {
    this.toggle((event.currentTarget as HTMLElement).dataset['id']!);
  };

  onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    this.swallowClick = false;
    this.drag = {
      x: event.clientX,
      left: (event.currentTarget as HTMLElement).scrollLeft,
      moved: false,
    };
  };

  onPointerMove = (event: PointerEvent) => {
    const drag = this.drag;
    if (!drag) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 5) return;
    drag.moved = true;
    const wrap = event.currentTarget as HTMLElement;
    wrap.setAttribute('data-dragging', '');
    wrap.scrollLeft = drag.left - dx;
  };

  endDrag = (event: PointerEvent) => {
    if (this.drag?.moved) this.swallowClick = true;
    this.drag = null;
    (event.currentTarget as HTMLElement).removeAttribute('data-dragging');
  };

  onClickCapture = (event: MouseEvent) => {
    if (!this.swallowClick) return;
    this.swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  <template>
    {{! template-lint-disable no-pointer-down-event-binding }}
    <div
      class="eu-cb-wrap"
      role="group"
      aria-label="Connector wall"
      tabindex="0"
      {{on "pointerdown" this.onPointerDown}}
      {{on "pointermove" this.onPointerMove}}
      {{on "pointerup" this.endDrag}}
      {{on "pointerleave" this.endDrag}}
      {{on "click" this.onClickCapture capture=true}}
      {{this.watch this.seated this.sweepKey wall=this}}
      ...attributes
    >
      <div class="eu-cb-track">
        <div
          class="eu-cb"
          data-phase={{this.phase}}
          data-variant={{this.variant}}
          data-seated={{this.count}}
          style={{this.sweepStyle}}
        >
          {{#each this.sweepKeys key="@identity" as |_key|}}
            <div class="eu-cb-wall">
              <svg
                class="eu-cb-wiring"
                viewBox={{this.viewBox}}
                aria-hidden="true"
                data-bloom
              >
                {{#each this.traces as |t|}}
                  <path class="eu-cb-trace" d={{t.d}} data-tone={{t.tone}}></path>
                {{/each}}
                {{#each this.nodes as |n|}}
                  <rect
                    class="eu-cb-node"
                    x={{n.x}}
                    y={{n.y}}
                    width="5"
                    height="5"
                  ></rect>
                {{/each}}
              </svg>

              {{#each this.labels as |l|}}
                <span
                  class="eu-cb-tx"
                  data-kind={{l.kind}}
                  data-align={{l.align}}
                  style={{l.style}}
                  aria-hidden="true"
                >{{l.text}}</span>
              {{/each}}

              {{#each this.bars key="id" as |bar|}}
                <button
                  type="button"
                  class="eu-cb-bar"
                  data-id={{bar.id}}
                  data-slope={{bar.slope}}
                  data-engaged={{if bar.on "true" "false"}}
                  data-flip={{if bar.flip ""}}
                  data-bloom={{if this.coupling "" "::before"}}
                  aria-pressed={{if bar.on "true" "false"}}
                  aria-label={{bar.label}}
                  disabled={{if this.interactive false true}}
                  style={{bar.style}}
                  {{on "click" this.pressBar}}
                >
                  {{#if this.coupling}}
                    <i class="eu-cb-half" data-side="plug" data-bloom><i
                        class="eu-cb-tab"
                      ></i></i>
                    <i class="eu-cb-half" data-side="socket" data-bloom></i>
                    <i class="eu-cb-latch"></i>
                  {{else}}
                    <i class="eu-cb-tab"></i>
                  {{/if}}
                </button>
              {{/each}}

              {{#if this.showBorderLine}}
                <div class="eu-cb-plate" style={{this.plateStyle}} aria-hidden="true">
                  <i class="eu-cb-hz"></i>
                  <span>BORDER-LINE</span>
                  <i class="eu-cb-hz"></i>
                </div>
              {{/if}}
            </div>
          {{/each}}
        </div>
      </div>
    </div>
  </template>
}
