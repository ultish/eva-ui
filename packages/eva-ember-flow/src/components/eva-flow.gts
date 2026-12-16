import Component from '@glimmer/component';
import type { TOC } from '@ember/component/template-only';
import { tracked } from '@glimmer/tracking';
import { registerDestructor } from '@ember/destroyable';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { htmlSafe } from '@ember/template';
import { guidFor } from '@ember/object/internals';
import { modifier } from 'ember-modifier';
import {
  XYPanZoom,
  calcAutoPan,
  getHandleBounds,
  getHandlePosition,
  getInternalNodesBounds,
  getViewportForBounds,
  PanOnScrollMode,
  type HandleBounds,
  type InternalNodeBase,
  type PanZoomInstance,
  type Viewport,
} from '@xyflow/system';
import {
  GEOMETRY,
  LISTING_LINE,
  evaFlowLinkTravel,
  makeListing,
  LISTING_ROLL,
  splitRef,
  type EvaFlowCell,
  type EvaFlowGraph,
  type EvaFlowListingNode,
  type EvaFlowNodeSpec,
  type EvaFlowStackNode,
} from '../model.ts';

export interface EvaFlowFitOptions {
  /** Fraction of the frame left empty around the fitted nodes. Default 0.06. */
  padding?: number;
  /** Fit only these nodes. */
  nodes?: { id: string }[];
}

interface Signature {
  Element: HTMLDivElement;
  Args: {
    graph: EvaFlowGraph;
    /** Breached cell/port ids (controlled). Cells with `state: "breach"` are breached regardless. */
    breached?: readonly string[];
    /** Initial breached ids when uncontrolled. */
    defaultBreached?: readonly string[];
    /** Called when a cell is clicked (interactive only): the new breached list. */
    onBreachedChange?: (ids: string[]) => void;
    /** Pan, zoom, drag and click-to-flip. false renders a still picture. Default true. */
    interactive?: boolean;
    /** Show the restyled zoom/fit controls. Default: when interactive. */
    controls?: boolean;
    /** When a line turns red: both ends fallen (default), either end, or the end it leaves from. */
    edgeBreach?: 'both' | 'either' | 'source';
    /** Frame height. Default 560. */
    height?: number | string;
    /** On screens 600 px wide or less, frame only the leftmost stack. Default true. */
    phoneFit?: boolean;
    /** Fit the graph on mount and from the fit control. Default true. */
    fitView?: boolean;
    fitViewOptions?: EvaFlowFitOptions;
    /** Receives the instance once the first fit is done. */
    onInit?: (flow: EvaFlowInstance) => void;
  };
}

export interface EvaFlowInstance {
  zoomIn(): void;
  zoomOut(): void;
  fitView(options?: EvaFlowFitOptions): void;
  getViewport(): Viewport;
}

const isMac = () => navigator.userAgent.includes('Mac');
/** React Flow's multiSelectionKeyCode: Meta on a Mac, Control elsewhere. */
const multiKey = (e: MouseEvent | KeyboardEvent) => (isMac() ? e.metaKey : e.ctrlKey);

/** Where keys are text, not commands (React Flow's isInputDOMNode). */
const typing = (target: EventTarget | null) =>
  target instanceof Element &&
  !!target.closest('input, select, textarea, [contenteditable]:not([contenteditable="false"]), .nokey');

type Rect = { x: number; y: number; width: number; height: number };

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4;
/** React Flow's screen-reader node description. */
const NODE_HELP =
  'Press enter or space to select a node. You can then use the arrow keys to move the node around. Press delete to remove it and escape to cancel.';
const SR_ONLY = htmlSafe(
  'position: absolute; width: 1px; height: 1px; margin: -1px; border: 0; padding: 0; overflow: hidden; clip-path: inset(100%);',
);
const DEFAULT_FIT: EvaFlowFitOptions = { padding: 0.06 };
const NARROW_QUERY = '(max-width: 600px)';
const NO_EXTENT: [[number, number], [number, number]] = [
  [-Infinity, -Infinity],
  [Infinity, Infinity],
];

/**
 * Screen pixels per CSS pixel of a node: the flow zoom times any scale an
 * ancestor applies (a scaled preview frame), so handle offsets and drag
 * distances stay right inside one.
 */
function renderedScale(el: HTMLElement, box: DOMRect | undefined, zoom: number) {
  const width = (box ?? el.getBoundingClientRect()).width;
  return el.offsetWidth ? width / el.offsetWidth : zoom || 1;
}

type HandleSet = { source: HandleBounds[]; target: HandleBounds[] };
type Packet = { dir: 'fwd' | 'rev'; style: ReturnType<typeof htmlSafe> };
interface EdgeView {
  id: string;
  label: string;
  d: string;
  d2: string | undefined;
  path: string;
  breach: boolean;
  weight: 1 | 2 | 3;
  packets: Packet[];
}

const CellHandles = <template>
  <div
    class="react-flow__handle react-flow__handle-{{if @left "left" "right"}} eu-flow-handle nodrag nopan source"
    data-handleid="{{@id}}:{{if @left "l" "r"}}"
    data-nodeid={{@node}}
    data-handlepos={{if @left "left" "right"}}
  ></div>
  <div
    class="react-flow__handle react-flow__handle-{{if @left "left" "right"}} eu-flow-handle nodrag nopan target"
    data-handleid="{{@id}}:{{if @left "l" "r"}}"
    data-nodeid={{@node}}
    data-handlepos={{if @left "left" "right"}}
  ></div>
</template> satisfies TOC<{
  Args: { id: string; node: string; left?: boolean };
}>;

export default class EvaFlow extends Component<Signature> {
  @tracked private viewport: Viewport = { x: 0, y: 0, zoom: 1 };
  @tracked private positions: Record<string, { x: number; y: number }> = {};
  @tracked private handles: Record<string, HandleSet> = {};
  @tracked private selected: ReadonlySet<string> = new Set();
  /** Nodes removed with Backspace; their links go with them. */
  @tracked private removed: ReadonlySet<string> = new Set();
  /** The Shift-drag box, in frame pixels, while it is being drawn. */
  @tracked private box: Rect | undefined;
  /** A box selection leaves a draggable outline round the selected nodes. */
  @tracked private grouped = false;
  @tracked private inner: readonly string[] = this.args.defaultBreached ?? [];
  @tracked private narrow = false;
  @tracked private ready = false;
  /** What a screen reader hears after an arrow-key move. */
  @tracked private announcement = '';

  /** React Flow's held keys: Space pans, Shift selects. */
  @tracked private spaceHeld = false;
  @tracked private shiftHeld = false;
  /** Space again as plain state, for the modifier that must not rebuild on it. */
  private panKey = false;

  private uid = guidFor(this);
  helpId = `${this.uid}-node-help`;

  /** The viewport as plain state, so modifiers that read it do not subscribe to it. */
  private vp: Viewport = { x: 0, y: 0, zoom: 1 };
  private seenGraph: EvaFlowGraph | undefined;
  private panZoom: PanZoomInstance | undefined;
  private elements = new Map<string, HTMLElement>();
  private root: HTMLElement | undefined;
  private dragged = false;

  constructor(owner: unknown, args: Signature['Args']) {
    super(owner as never, args);
    const mq = window.matchMedia(NARROW_QUERY);
    this.narrow = mq.matches;
    const change = (e: MediaQueryListEvent) => (this.narrow = e.matches);
    mq.addEventListener('change', change);
    registerDestructor(this, () => mq.removeEventListener('change', change));
  }

  get interactive() {
    return this.args.interactive ?? true;
  }
  get showControls() {
    return this.args.controls ?? this.interactive;
  }
  get toggleable() {
    return this.interactive && !!this.args.onBreachedChange;
  }
  get edgeBreach() {
    return this.args.edgeBreach ?? 'both';
  }
  get list(): readonly string[] {
    return this.args.breached ?? this.inner;
  }
  get set(): ReadonlySet<string> {
    return new Set(this.list);
  }
  get frameStyle() {
    const h = this.args.height ?? 560;
    return htmlSafe(`height: ${typeof h === 'number' ? `${h}px` : h}`);
  }
  get anyHot() {
    return (
      this.list.length > 0 ||
      this.args.graph.nodes.some((n) => n.type === 'stack' && n.cells.some((c) => c.state === 'breach'))
    );
  }
  get viewportStyle() {
    const { x, y, zoom } = this.viewport;
    return htmlSafe(
      `transform: translate(${x}px, ${y}px) scale(${zoom});${this.ready ? '' : ' visibility: hidden;'}`,
    );
  }

  /** The graph's own positions until a node is dragged; a new graph resets them. */
  private pos(id: string) {
    if (this.seenGraph !== this.args.graph) {
      this.seenGraph = this.args.graph;
      const next: Record<string, { x: number; y: number }> = {};
      for (const n of this.args.graph.nodes) next[n.id] = { ...n.position };
      queueMicrotask(() => {
        this.positions = next;
        this.handles = {};
        this.selected = this.removed = new Set();
        this.grouped = false;
        this.measureAll();
      });
      return this.args.graph.nodes.find((n) => n.id === id)?.position ?? { x: 0, y: 0 };
    }
    return this.positions[id] ?? this.args.graph.nodes.find((n) => n.id === id)?.position ?? { x: 0, y: 0 };
  }

  nodeStyle = (id: string) => {
    const p = this.pos(id);
    // elevateNodesOnSelect
    const z = `; z-index: ${this.selected.has(id) ? 1000 : 0}`;
    const still = this.interactive ? '' : '; pointer-events: none';
    return htmlSafe(`transform: translate(${p.x}px, ${p.y}px)${z}${still}`);
  };

  cellBreached = (cell: { id: string; state?: string }) =>
    cell.state === 'breach' || this.set.has(cell.id);

  get stacks() {
    const set = this.set;
    return this.args.graph.nodes
      .filter((n): n is EvaFlowStackNode => n.type === 'stack')
      .map((spec) => {
        const size = spec.size ?? 'md';
        const g = GEOMETRY[size];
        const gutter = spec.gutterWidth ?? g.gutter;
        const cellW = spec.cellWidth ?? g.cell;
        const hot = spec.cells.filter((c) => c.state === 'breach' || set.has(c.id)).length;
        return {
          spec,
          size,
          hot: hot === 0 ? 'none' : hot === spec.cells.length ? 'all' : 'some',
          nameTop: spec.namePosition === 'top',
          style: htmlSafe(
            `--eu-flow-pitch: ${g.pitch}px; --eu-flow-gap: ${g.gap}px; --eu-flow-gutter: ${gutter}px; --eu-flow-cellw: ${cellW}px`,
          ),
          tags: (spec.tags ?? []).map((t) => ({
            key: `${t.at}-${t.label}`,
            label: t.label,
            style: htmlSafe(`top: ${t.at * g.pitch}px`),
          })),
          rows: spec.cells.map((cell, index) => {
            const breach = cell.state === 'breach' || set.has(cell.id);
            return {
              cell,
              index,
              breach,
              label: `${cell.label ?? cell.id}: ${breach ? 'breach' : 'ok'}`,
            };
          }),
          banner: spec.banner && {
            letters: Array.from(spec.banner.text),
            sub: spec.banner.sub ?? [],
          },
        };
      });
  }

  get listings() {
    const set = this.set;
    return this.args.graph.nodes
      .filter((n): n is EvaFlowListingNode => n.type === 'listing')
      .map((spec) => {
        const count = spec.lines ?? 64;
        const side = spec.sideWidth ?? 96;
        const breach = spec.state === 'breach' || (spec.ports ?? []).some((p) => set.has(p.id));
        return {
          spec,
          side,
          breach,
          style: htmlSafe(`--eu-flow-line: ${LISTING_LINE}px; --eu-flow-side: ${side}px`),
          sideStyle: htmlSafe(`width: ${side}px; height: ${count * LISTING_LINE}px`),
          boxStyle: htmlSafe(`width: ${spec.width ?? 220}px`),
          linesStyle: htmlSafe(`height: ${count * LISTING_LINE}px; --eu-flow-count: ${count}`),
          sections: (spec.sections ?? []).map((s) => ({
            key: `${s.at}-${s.label}`,
            label: s.label,
            rows: s.rows ?? [],
            style: htmlSafe(`top: ${s.at * LISTING_LINE}px`),
          })),
          // LISTING_ROLL extra lines below the fold: the listing scrolls them in as it falls
          lines: makeListing(spec.seed ?? 11, count + LISTING_ROLL).map((text, i) => ({
            text: text || ' ',
            style: htmlSafe(`--l: ${Math.min(i, count)}`),
          })),
          ports: (spec.ports ?? []).map((p) => ({
            id: p.id,
            breach: set.has(p.id),
            style: htmlSafe(`top: ${p.at * LISTING_LINE}px`),
          })),
        };
      });
  }

  /** Every node in graph order, so nodes keep their DOM and their stacking. */
  get nodes() {
    const stacks = new Map(this.stacks.map((s) => [s.spec.id, s]));
    const listings = new Map(this.listings.map((l) => [l.spec.id, l]));
    return this.args.graph.nodes.filter((n) => !this.removed.has(n.id)).map((spec) => ({
      spec,
      id: spec.id,
      stack: stacks.get(spec.id),
      listing: listings.get(spec.id),
    }));
  }

  // -------------------------------------------------------------------- edges

  private endpoint(nodeId: string, type: 'source' | 'target', handleId: string) {
    const bounds = this.handles[nodeId]?.[type].find((h) => h.id === handleId);
    if (!bounds) return undefined;
    const fake = { internals: { positionAbsolute: this.pos(nodeId) } } as unknown as InternalNodeBase;
    return getHandlePosition(fake, bounds);
  }

  get edges(): EdgeView[] {
    const set = this.set;
    const mode = this.edgeBreach;
    const out: EdgeView[] = [];
    for (const l of this.args.graph.links) {
      const [s, sc] = splitRef(l.from);
      const [t, tc] = splitRef(l.to);
      if (this.removed.has(s) || this.removed.has(t)) continue;
      const a = this.endpoint(s, 'source', `${sc}:${(l.fromSide ?? 'right') === 'right' ? 'r' : 'l'}`);
      const b = this.endpoint(t, 'target', `${tc}:${(l.toSide ?? 'left') === 'left' ? 'l' : 'r'}`);
      if (!a || !b) continue;
      const breach =
        mode === 'source' ? set.has(sc) : mode === 'either' ? set.has(sc) || set.has(tc) : set.has(sc) && set.has(tc);
      const weight = l.weight ?? 1;
      const path = `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
      const hitA = set.has(sc);
      const hitB = set.has(tc);
      const packets: Packet[] =
        hitA !== hitB
          ? [{ dir: hitA ? 'fwd' : 'rev', style: htmlSafe(`--eu-flow-travel: ${evaFlowLinkTravel(sc, tc)}ms`) }]
          : [];
      let d = path;
      let d2: string | undefined;
      if (l.double) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const off = 3.2;
        const nx = (-dy / len) * off;
        const ny = (dx / len) * off;
        d = `M ${a.x + nx} ${a.y + ny} L ${b.x + nx} ${b.y + ny}`;
        d2 = `M ${a.x - nx} ${a.y - ny} L ${b.x - nx} ${b.y - ny}`;
      }
      out.push({ id: l.id, label: `Edge from ${s} to ${t}`, d, d2, breach, weight, packets, path });
    }
    return out;
  }

  // ---------------------------------------------------------------- measuring

  private measureAll = () => {
    const next: Record<string, HandleSet> = {};
    for (const [id, el] of this.elements) {
      const box = el.getBoundingClientRect();
      const zoom = renderedScale(el, box, this.vp.zoom);
      next[id] = {
        source: getHandleBounds('source', el as HTMLDivElement, box, zoom, id) ?? [],
        target: getHandleBounds('target', el as HTMLDivElement, box, zoom, id) ?? [],
      };
    }
    this.handles = next;
  };

  private setView(vp: Viewport) {
    this.vp = vp;
    this.viewport = vp;
  }

  private fitOptions(): EvaFlowFitOptions {
    const base = this.args.fitViewOptions ?? DEFAULT_FIT;
    if (!this.narrow || this.args.phoneFit === false) return base;
    const pool = base.nodes?.length ? new Set(base.nodes.map((n) => n.id)) : null;
    const candidates = this.args.graph.nodes.filter((n) => !pool || pool.has(n.id));
    if (candidates.length < 3) return base;
    const byX = [...candidates].sort((p, q) => p.position.x - q.position.x);
    const first = byX.find((n) => n.type === 'stack') ?? byX[0]!;
    return { ...base, padding: 0.1, nodes: [{ id: first.id }] };
  }

  private fit(options: EvaFlowFitOptions = this.fitOptions()) {
    const root = this.root;
    if (!root) return;
    const pool = options.nodes?.length ? new Set(options.nodes.map((n) => n.id)) : null;
    const lookup = new Map<string, InternalNodeBase>();
    for (const [id, el] of this.elements) {
      if ((pool && !pool.has(id)) || this.removed.has(id)) continue;
      lookup.set(id, {
        id,
        internals: { positionAbsolute: this.pos(id) },
        measured: { width: el.offsetWidth, height: el.offsetHeight },
      } as unknown as InternalNodeBase);
    }
    if (!lookup.size) return;
    const bounds = getInternalNodesBounds(lookup);
    const vp = getViewportForBounds(
      bounds,
      root.clientWidth,
      root.clientHeight,
      MIN_ZOOM,
      MAX_ZOOM,
      options.padding ?? DEFAULT_FIT.padding,
    );
    this.setView(vp);
    void this.panZoom?.setViewport(vp);
  }

  private flow: EvaFlowInstance = {
    zoomIn: () => void this.panZoom?.scaleBy(1.2),
    zoomOut: () => void this.panZoom?.scaleBy(1 / 1.2),
    fitView: (o) => this.fit(o),
    getViewport: () => this.vp,
  };

  get atMaxZoom() {
    return this.viewport.zoom >= MAX_ZOOM;
  }
  get atMinZoom() {
    return this.viewport.zoom <= MIN_ZOOM;
  }

  // ------------------------------------------------------------- keyboard view

  /**
   * The frame hides its overflow, so the browser scrolls it to show a focused
   * element and the graph slides out from under the camera. React Flow undoes it.
   */
  unscroll = (e: Event) => (e.currentTarget as HTMLElement).scrollTo({ top: 0, left: 0, behavior: 'instant' });

  /**
   * React Flow's autoPanOnNodeFocus: keyboard focus on something wholly outside
   * the view pans to centre it, at the same zoom. It also covers the cells, which
   * are tab stops of their own when they can be flipped.
   */
  nodeFocus = (e: FocusEvent) => {
    const target = e.target as HTMLElement;
    const flow = e.currentTarget as HTMLElement;
    const frame = flow.closest<HTMLElement>('.react-flow')!;
    if (!target.matches(':focus-visible')) return;
    // the browser has already scrolled: undo that before measuring
    frame.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const view = frame.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    if (box.right > view.left && box.left < view.right && box.bottom > view.top && box.top < view.bottom) return;
    const k = frame.offsetWidth ? view.width / frame.offsetWidth : 1;
    const vp = {
      x: this.vp.x + (view.x + view.width / 2 - box.x - box.width / 2) / k,
      y: this.vp.y + (view.y + view.height / 2 - box.y - box.height / 2) / k,
      zoom: this.vp.zoom,
    };
    this.setView(vp);
    void this.panZoom?.setViewport(vp);
  };

  // --------------------------------------------------------------- modifiers

  /** The zoom pane: d3 pan/zoom from @xyflow/system, rebuilt when interactivity or the phone breakpoint changes. */
  pane = modifier((el: HTMLElement, [interactive, narrow]: [boolean, boolean]) => {
    void narrow;
    this.root = el.closest<HTMLElement>('.eu-flow') ?? el;
    const pz = XYPanZoom({
      domNode: el,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      translateExtent: NO_EXTENT,
      viewport: this.vp,
      onDraggingChange: (d) => el.classList.toggle('dragging', d),
      onPanZoom: (_e, vp) => this.setView(vp),
    });
    this.panZoom = pz;
    const update = () => pz.update({
      noWheelClassName: 'nowheel',
      noPanClassName: 'nopan',
      preventScrolling: false,
      panOnScroll: false,
      panOnDrag: interactive || this.panKey,
      panOnScrollMode: PanOnScrollMode.Free,
      panOnScrollSpeed: 0.5,
      userSelectionActive: false,
      zoomOnPinch: interactive,
      zoomOnScroll: interactive,
      zoomOnDoubleClick: interactive,
      zoomActivationKeyPressed: false,
      lib: 'ember',
      onTransformChange: ([x, y, zoom]) => this.setView({ x, y, zoom }),
      connectionInProgress: false,
      paneDragThreshold: 1,
    });
    update();
    this.updatePanZoom = update;
    document.addEventListener('keydown', this.keyHeld);
    document.addEventListener('keyup', this.keyReleased);
    window.addEventListener('blur', this.keysLost);
    const frame = this.root;
    document.addEventListener('keydown', this.deleteKey);
    let live = true;
    // children have installed by the next microtask: measure, fit, show
    queueMicrotask(() => {
      if (!live) return;
      this.measureAll();
      if (this.args.fitView ?? true) this.fit();
      if (!this.ready) {
        this.ready = true;
        this.args.onInit?.(this.flow);
      }
    });
    // label widths set the right-hand handles; they move with fonts and themes
    const remeasure = () => live && this.measureAll();
    void document.fonts?.ready.then(remeasure);
    document.fonts?.addEventListener('loadingdone', remeasure);
    const themes = new MutationObserver(remeasure);
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const sizes = new ResizeObserver(remeasure);
    sizes.observe(frame);
    return () => {
      live = false;
      document.removeEventListener('keydown', this.deleteKey);
      document.removeEventListener('keydown', this.keyHeld);
      document.removeEventListener('keyup', this.keyReleased);
      window.removeEventListener('blur', this.keysLost);
      pz.destroy();
      this.panZoom = undefined;
      themes.disconnect();
      sizes.disconnect();
      document.fonts?.removeEventListener('loadingdone', remeasure);
    };
  });

  node = modifier((el: HTMLElement, [id]: [string]) => {
    this.elements.set(id, el);
    const sizes = new ResizeObserver(() => this.ready && this.measureAll());
    sizes.observe(el);
    return () => {
      sizes.disconnect();
      this.elements.delete(id);
    };
  });

  // ------------------------------------------------------------ interaction

  toggle = (id: string) => {
    const list = this.list;
    const next = this.set.has(id) ? list.filter((x) => x !== id) : [...list, id];
    if (this.args.breached === undefined) this.inner = next;
    this.args.onBreachedChange?.(next);
  };

  cellClick = (id: string, e: MouseEvent) => {
    if (!this.toggleable) return;
    e.stopPropagation();
    if (this.dragged) return;
    this.toggle(id);
  };

  cellKey = (id: string, e: KeyboardEvent) => {
    if (!this.toggleable || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.stopPropagation();
    this.toggle(id);
  };

  // ---------------------------------------------------------------- selection

  /** React Flow's node click: replace the selection, or toggle with the multi key. */
  private select(id: string, multi: boolean) {
    if (!this.selected.has(id)) {
      this.selected = new Set(multi ? [...this.selected, id] : [id]);
    } else if (multi) {
      this.selected = new Set([...this.selected].filter((x) => x !== id));
    }
    this.grouped = false;
  }

  private clearSelection() {
    if (this.selected.size) this.selected = new Set();
    this.grouped = false;
  }

  private moveSelected(e: KeyboardEvent) {
    const step = e.shiftKey ? 20 : 5;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    const next = { ...this.positions };
    for (const id of this.selected) {
      const p = this.pos(id);
      next[id] = { x: p.x + dx, y: p.y + dy };
    }
    this.positions = next;
    const moved = this.args.graph.nodes.find((n) => this.selected.has(n.id));
    if (moved) {
      const p = next[moved.id]!;
      this.announcement = `Moved selected node ${e.key.slice(5).toLowerCase()}. New position, x: ${~~p.x}, y: ${~~p.y}`;
    }
  }

  /** React Flow's deleteKeyCode: Backspace anywhere on the page, except where one types. */
  deleteKey = (e: KeyboardEvent) => {
    if (e.key !== 'Backspace' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (!this.interactive || !this.selected.size || typing(e.target)) return;
    this.removed = new Set([...this.removed, ...this.selected]);
    this.clearSelection();
  };

  private updatePanZoom: () => void = () => {};

  private holdSpace(held: boolean) {
    if (held === this.panKey) return;
    this.panKey = this.spaceHeld = held;
    this.updatePanZoom();
  }

  keyHeld = (e: KeyboardEvent) => {
    if (typing(e.target)) return;
    if (e.key === 'Shift') this.shiftHeld = true;
    if (e.code !== 'Space') return;
    // the page does not scroll; buttons and the like still take their Space
    if (!(e.target instanceof Element && e.target.closest('button, a, summary'))) e.preventDefault();
    this.holdSpace(true);
  };

  keyReleased = (e: KeyboardEvent) => {
    if (e.key === 'Shift') this.shiftHeld = false;
    if (e.code === 'Space') this.holdSpace(false);
  };

  keysLost = () => {
    this.shiftHeld = false;
    this.holdSpace(false);
  };

  // ------------------------------------------------------------------ pointer

  /**
   * Follows one pointer until it lifts. `move` gets its position in frame
   * pixels; near the frame's edge the view pans under it (React Flow's autoPan).
   */
  private track(
    e: PointerEvent,
    move: (at: { x: number; y: number }) => void,
    end: (moved: boolean) => void = () => {},
  ) {
    const root = this.root!;
    const client = { x: e.clientX, y: e.clientY };
    const local = () => {
      const box = root.getBoundingClientRect();
      const k = root.offsetWidth ? box.width / root.offsetWidth : 1;
      return { x: (client.x - box.left) / k, y: (client.y - box.top) / k };
    };
    let moved = false;
    let frame = 0;
    const pan = () => {
      const [dx = 0, dy = 0] = calcAutoPan(local(), { width: root.offsetWidth, height: root.offsetHeight });
      if (dx || dy) {
        const vp = { x: this.vp.x + dx, y: this.vp.y + dy, zoom: this.vp.zoom };
        this.setView(vp);
        void this.panZoom?.setViewport(vp);
        move(local());
      }
      frame = requestAnimationFrame(pan);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      if (!moved && Math.hypot(ev.clientX - client.x, ev.clientY - client.y) < 1) return;
      client.x = ev.clientX;
      client.y = ev.clientY;
      if (!moved) frame = requestAnimationFrame(pan);
      moved = true;
      move(local());
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (moved) {
        this.dragged = true;
        setTimeout(() => (this.dragged = false), 0);
      }
      end(moved);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    return local();
  }

  private toFlow(at: { x: number; y: number }) {
    const { x, y, zoom } = this.vp;
    return { x: (at.x - x) / zoom, y: (at.y - y) / zoom };
  }

  /** Drags `id` or, when it is part of the selection, everything selected. */
  private drag(e: PointerEvent, id: string | undefined) {
    let origins: [string, { x: number; y: number }][] | undefined;
    let from = { x: 0, y: 0 };
    const at = this.track(e, (to) => {
      if (!origins) {
        if (id && !this.selected.has(id)) this.select(id, multiKey(e));
        origins = [...this.selected].map((n) => [n, { ...this.pos(n) }]);
      }
      const now = this.toFlow(to);
      const next = { ...this.positions };
      for (const [n, p] of origins) next[n] = { x: p.x + now.x - from.x, y: p.y + now.y - from.y };
      this.positions = next;
    });
    from = this.toFlow(at);
  }

  nodeDown = (id: string, e: PointerEvent) => {
    if (!this.interactive || e.button !== 0) return;
    this.drag(e, id);
  };

  groupDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    this.drag(e, undefined);
  };

  /** Shift-drag anywhere on the pane draws a box; nodes wholly inside it are selected. */
  boxDown = (e: PointerEvent) => {
    if (!this.interactive || !e.shiftKey || e.button !== 0) return;
    // no drag of the node underneath, and no mouse events for d3 to pan with
    e.stopPropagation();
    e.preventDefault();
    this.clearSelection();
    // the box is anchored to the graph, so it holds when the view auto-pans
    let a = { x: 0, y: 0 };
    const at = this.track(
      e,
      (to) => {
        const b = this.toFlow(to);
        const start = { x: a.x * this.vp.zoom + this.vp.x, y: a.y * this.vp.zoom + this.vp.y };
        this.box = {
          x: Math.min(start.x, to.x),
          y: Math.min(start.y, to.y),
          width: Math.abs(to.x - start.x),
          height: Math.abs(to.y - start.y),
        };
        const inside = new Set<string>();
        for (const [id, el] of this.elements) {
          const p = this.pos(id);
          if (
            !this.removed.has(id) &&
            p.x >= Math.min(a.x, b.x) &&
            p.y >= Math.min(a.y, b.y) &&
            p.x + el.offsetWidth <= Math.max(a.x, b.x) &&
            p.y + el.offsetHeight <= Math.max(a.y, b.y)
          )
            inside.add(id);
        }
        this.selected = inside;
      },
      () => {
        this.box = undefined;
        this.grouped = this.selected.size > 0;
      },
    );
    a = this.toFlow(at);
  };

  // ------------------------------------------------------------ clicks, keys

  /** Bound in the capture phase, so a cell that stops its click still selects its node. */
  nodeClick = (id: string, e: MouseEvent) => {
    if (!this.interactive || this.dragged) return;
    this.select(id, multiKey(e));
  };

  nodeKey = (id: string, e: KeyboardEvent) => {
    if (!this.interactive || typing(e.target)) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.select(id, multiKey(e));
    } else if (e.key === 'Escape') {
      this.selected = new Set([...this.selected].filter((x) => x !== id));
      this.grouped = false;
      (e.currentTarget as HTMLElement).blur();
    } else if (this.selected.has(id)) {
      this.moveSelected(e);
    }
  };

  groupKey = (e: KeyboardEvent) => this.moveSelected(e);

  /** Edges are controlled in the reference and never show as selected; a click still deselects. */
  edgeClick = (e: MouseEvent) => {
    if (this.interactive && !multiKey(e)) this.clearSelection();
  };

  paneClick = (e: MouseEvent) => {
    if (this.dragged) return;
    const target = e.target as Element;
    if (target.closest('.react-flow__node, .react-flow__edge, .react-flow__nodesselection')) return;
    this.clearSelection();
  };

  get group() {
    if (!this.grouped || !this.selected.size) return undefined;
    const rects = [...this.selected].flatMap((id) => {
      const el = this.elements.get(id);
      return el ? [{ ...this.pos(id), w: el.offsetWidth, h: el.offsetHeight }] : [];
    });
    if (!rects.length) return undefined;
    const x = Math.min(...rects.map((r) => r.x));
    const y = Math.min(...rects.map((r) => r.y));
    const width = Math.max(...rects.map((r) => r.x + r.w)) - x;
    const height = Math.max(...rects.map((r) => r.y + r.h)) - y;
    return htmlSafe(`width: ${width}px; height: ${height}px; transform: translate(${x}px, ${y}px)`);
  }

  get boxStyle() {
    const b = this.box;
    return b && htmlSafe(`width: ${b.width}px; height: ${b.height}px; transform: translate(${b.x}px, ${b.y}px)`);
  }

  focus = modifier((el: HTMLElement) => el.focus({ preventScroll: true }));

  zoomIn = () => this.flow.zoomIn();
  zoomOut = () => this.flow.zoomOut();
  fitView = () => this.fit();

  get pans() {
    return this.interactive || this.spaceHeld;
  }

  isSelected = (id: string) => this.selected.has(id);

  <template>
    <div
      class="eu-flow"
      style={{this.frameStyle}}
      data-intrusion={{if this.anyHot ""}}
      ...attributes
    >
      <div class="react-flow" role="application" {{on "scroll" this.unscroll}}>
        <div class="react-flow__renderer" {{this.pane this.interactive this.narrow}}>
          {{! template-lint-disable no-invalid-interactive }}
          <div
            class="react-flow__pane
              {{if this.pans "draggable"}}
              {{if this.shiftHeld "selection"}}"
            {{on "click" this.paneClick}}
            {{on "pointerdown" this.boxDown capture=true}}
          >
            <div
              class="react-flow__viewport xyflow__viewport react-flow__container"
              style={{this.viewportStyle}}
              data-ready={{if this.ready "true" "false"}}
            >
              <svg class="react-flow__edges react-flow__container">
                {{#each this.edges key="id" as |e|}}
                  {{! template-lint-disable no-invalid-interactive }}
                  <g
                    class="react-flow__edge react-flow__edge-evaLink nopan {{if this.interactive "selectable" "inactive"}}"
                    data-id={{e.id}}
                    role="img"
                    aria-label={{e.label}}
                    aria-roledescription="edge"
                    {{on "click" this.edgeClick}}
                  >
                    <path
                      class="react-flow__edge-path eu-flow-edge"
                      d={{e.d}}
                      fill="none"
                      data-state={{if e.breach "breach" "ok"}}
                      data-weight={{e.weight}}
                    ></path>
                    <path
                      class="react-flow__edge-interaction"
                      d={{e.d}}
                      fill="none"
                      stroke-opacity="0"
                      stroke-width="12"
                    ></path>
                    {{#if e.d2}}
                      <path
                        class="react-flow__edge-path eu-flow-edge"
                        d={{e.d2}}
                        fill="none"
                        data-state={{if e.breach "breach" "ok"}}
                        data-weight={{e.weight}}
                      ></path>
                    {{/if}}
                    {{#each e.packets key="dir" as |p|}}
                      <path
                        d={{e.path}}
                        pathLength="1"
                        class="eu-flow-packet"
                        data-dir={{p.dir}}
                        data-weight={{e.weight}}
                        fill="none"
                        style={{p.style}}
                      ></path>
                    {{/each}}
                  </g>
                {{/each}}
              </svg>
              <div class="react-flow__nodes">
                {{#each this.nodes key="id" as |n|}}
                  {{! template-lint-disable no-invalid-interactive }}
                  <div
                    class="react-flow__node react-flow__node-{{if n.stack "evaStack" "evaListing"}}
                      {{if this.interactive "nopan draggable selectable"}}
                      {{if (this.isSelected n.id) "selected"}}"
                    data-id={{n.id}}
                    style={{this.nodeStyle n.id}}
                    tabindex="0"
                    role="group"
                    aria-roledescription="node"
                    aria-describedby={{this.helpId}}
                    {{on "focusin" this.nodeFocus}}
                    {{this.node n.id}}
                    {{on "pointerdown" (fn this.nodeDown n.id)}}
                    {{on "click" (fn this.nodeClick n.id) capture=true}}
                    {{on "keydown" (fn this.nodeKey n.id)}}
                  >
                    {{#if n.stack}}
                      {{#let n.stack as |s|}}
                        <div
                          class="eu-flow-stack"
                          data-size={{s.size}}
                          data-hot={{s.hot}}
                          style={{s.style}}
                        >
                          {{#if s.nameTop}}
                            {{#if s.spec.name}}<div class="eu-flow-name">{{s.spec.name}}</div>{{/if}}
                          {{/if}}
                          <div class="eu-flow-body">
                            <div class="eu-flow-gutter" aria-hidden="true">
                              {{#each s.tags key="key" as |t|}}
                                <span class="eu-flow-tag" style={{t.style}}>{{t.label}}</span>
                              {{/each}}
                            </div>
                            <div class="eu-flow-column" aria-hidden="true"></div>
                            <div class="eu-flow-rows">
                              {{#each s.rows key="cell.id" as |r|}}
                                <div
                                  class="eu-flow-row"
                                  data-state={{if r.breach "breach" "ok"}}
                                  data-index={{r.index}}
                                >
                                  <CellHandles @id={{r.cell.id}} @node={{n.id}} @left={{true}} />
                                  <span class="eu-flow-row-gutter" aria-hidden="true"></span>
                                  <span
                                    class="eu-flow-cell"
                                    data-bloom="true"
                                    data-cell-id={{r.cell.id}}
                                    role={{if this.toggleable "switch"}}
                                    tabindex={{if this.toggleable "0"}}
                                    aria-checked={{if this.toggleable (if r.breach "true" "false")}}
                                    aria-label={{if this.toggleable r.label}}
                                    {{on "click" (fn this.cellClick r.cell.id)}}
                                    {{on "keydown" (fn this.cellKey r.cell.id)}}
                                  ></span>
                                  {{#if r.cell.label}}
                                    <span class="eu-flow-label">{{r.cell.label}}<CellHandles
                                        @id={{r.cell.id}}
                                        @node={{n.id}}
                                      /></span>
                                  {{else}}
                                    <span class="eu-flow-label-anchor"><CellHandles
                                        @id={{r.cell.id}}
                                        @node={{n.id}}
                                      /></span>
                                  {{/if}}
                                </div>
                              {{/each}}
                            </div>
                          </div>
                          {{#unless s.nameTop}}
                            {{#if s.spec.name}}<div class="eu-flow-name">{{s.spec.name}}</div>{{/if}}
                          {{/unless}}
                          {{#if s.banner}}
                            <div class="eu-flow-banner">
                              <div class="eu-flow-banner-word">
                                {{#each s.banner.letters as |ch|}}<span>{{ch}}</span>{{/each}}
                              </div>
                              {{#if s.banner.sub.length}}
                                <div class="eu-flow-banner-sub">
                                  {{#each s.banner.sub as |line|}}<span>{{line}}</span>{{/each}}
                                </div>
                              {{/if}}
                            </div>
                          {{/if}}
                        </div>
                      {{/let}}
                    {{else}}
                      {{#let n.listing as |l|}}
                        <div
                          class="eu-flow-listing"
                          data-state={{if l.breach "breach" "ok"}}
                          style={{l.style}}
                        >
                          {{#if l.spec.title}}<div class="eu-flow-listing-title">{{l.spec.title}}</div>{{/if}}
                          <div class="eu-flow-listing-main">
                            {{#if l.side}}
                              <div class="eu-flow-listing-side" style={{l.sideStyle}}>
                                {{#each l.sections key="key" as |s|}}
                                  <div class="eu-flow-section" style={{s.style}}>
                                    <span class="eu-flow-section-label">{{s.label}}</span>
                                    {{#each s.rows as |r|}}<span class="eu-flow-section-row">{{r}}</span>{{/each}}
                                  </div>
                                {{/each}}
                              </div>
                            {{/if}}
                            <div class="eu-flow-listing-box" style={{l.boxStyle}}>
                              <div class="eu-flow-lines" style={{l.linesStyle}}>
                                <div class="eu-flow-lines-roll">
                                  {{#each l.lines key="@index" as |line|}}
                                    <div class="eu-flow-line" style={{line.style}}>{{line.text}}</div>
                                  {{/each}}
                                </div>
                              </div>
                              {{#each l.ports key="id" as |p|}}
                                <span
                                  class="eu-flow-port"
                                  data-state={{if p.breach "breach" "ok"}}
                                  style={{p.style}}
                                >
                                  <CellHandles @id={{p.id}} @node={{n.id}} @left={{true}} />
                                  <CellHandles @id={{p.id}} @node={{n.id}} />
                                </span>
                              {{/each}}
                            </div>
                          </div>
                        </div>
                      {{/let}}
                    {{/if}}
                  </div>
                {{/each}}
              </div>
              {{#if this.group}}
                <div class="react-flow__nodesselection nopan">
                  {{! template-lint-disable no-invalid-interactive no-pointer-down-event-binding }}
                  <div
                    class="react-flow__nodesselection-rect"
                    style={{this.group}}
                    tabindex="-1"
                    {{this.focus}}
                    {{on "pointerdown" this.groupDown}}
                    {{on "keydown" this.groupKey}}
                  ></div>
                </div>
              {{/if}}
            </div>
            {{#if this.box}}
              <div class="react-flow__selection" style={{this.boxStyle}}></div>
            {{/if}}
          </div>
        </div>
        {{#if this.showControls}}
          <div
            class="react-flow__panel react-flow__controls eu-flow-controls vertical top right"
            aria-label="Control Panel"
          >
            <button
              type="button"
              class="react-flow__controls-button react-flow__controls-zoomin"
              title="Zoom In"
              aria-label="Zoom In"
              disabled={{this.atMaxZoom}}
              {{on "click" this.zoomIn}}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path
                  d="M32 18.133H18.133V32h-4.266V18.133H0v-4.266h13.867V0h4.266v13.867H32z"
                /></svg>
            </button>
            <button
              type="button"
              class="react-flow__controls-button react-flow__controls-zoomout"
              title="Zoom Out"
              aria-label="Zoom Out"
              disabled={{this.atMinZoom}}
              {{on "click" this.zoomOut}}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 5"><path d="M0 0h32v4.2H0z" /></svg>
            </button>
            <button
              type="button"
              class="react-flow__controls-button react-flow__controls-fitview"
              title="Fit View"
              aria-label="Fit View"
              {{on "click" this.fitView}}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 30"><path
                  d="M3.692 4.63c0-.53.4-.938.939-.938h5.215V0H4.708C2.13 0 0 2.054 0 4.63v5.216h3.692V4.631zM27.354 0h-5.2v3.692h5.17c.53 0 .984.4.984.939v5.215H32V4.631A4.624 4.624 0 0027.354 0zm.954 24.83c0 .532-.4.94-.939.94h-5.215v3.768h5.215c2.577 0 4.631-2.13 4.631-4.707v-5.216h-3.692v5.215zm-17.523 0c0 .53-.4.939-.939.939H4.631c-.53 0-.939-.4-.939-.939v-5.215H0v5.215C0 27.408 2.13 29.538 4.631 29.538h5.215v-3.768H4.631z"
                /></svg>
            </button>
          </div>
        {{/if}}
        <div class="react-flow__panel react-flow__attribution bottom right">
          <a
            href="https://reactflow.dev"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="React Flow attribution"
          >React Flow</a>
        </div>
        <div id={{this.helpId}} style="display: none">{{NODE_HELP}}</div>
        <div id="{{this.uid}}-live" aria-live="assertive" aria-atomic="true" style={{SR_ONLY}}>{{this.announcement}}</div>
      </div>
    </div>
  </template>
}
