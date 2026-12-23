import Component from '@glimmer/component';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import type { TOC } from '@ember/component/template-only';
import { tracked } from '@glimmer/tracking';
import { htmlSafe } from '@ember/template';
import { guidFor } from '@ember/object/internals';
import { modifier } from 'ember-modifier';
import {
  calcAutoPan,
  getHandleBounds,
  getHandlePosition,
  getInternalNodesBounds,
  getViewportForBounds,
  PanOnScrollMode,
  XYPanZoom,
  type InternalNodeBase,
  type PanZoomInstance,
  type Viewport,
} from '@xyflow/system';
import {
  evaFlowLinkTravel,
  GEOMETRY,
  LISTING_LINE,
  makeListing,
  splitRef,
  type EvaFlowGraph,
  type EvaFlowListingNode,
  type EvaFlowStackNode,
} from '../model.ts';

/** What `fitView` frames. */
export interface EvaFlowFitOptions {
  /** Fraction of the frame left empty around the fitted nodes. Default 0.06. */
  padding?: number;
  /** Fit only these nodes. */
  nodes?: { id: string }[];
}

/** The camera, given to `onInit`. */
export interface EvaFlowInstance {
  /** Zooms in one step. */
  zoomIn(): void;
  /** Zooms out one step. */
  zoomOut(): void;
  /** Frames the graph, or the nodes named. */
  fitView(options?: EvaFlowFitOptions): void;
  /** The current pan and zoom. */
  getViewport(): { x: number; y: number; zoom: number };
}

interface Signature {
  /** The frame of the graph. */
  Element: HTMLDivElement;
  Args: {
    /** Nodes and links. */
    graph: EvaFlowGraph;
    /** Controlled breach ids. Fixed cell and listing states still apply. */
    breached?: readonly string[];
    /** Initial ids when the breach set is uncontrolled. */
    defaultBreached?: readonly string[];
    /** Called with the breach ids when the user toggles a cell. */
    onBreachedChange?: (ids: string[]) => void;
    /** When a link is red: `both` ends breached (default), `either`, or the `source`. */
    edgeBreach?: 'both' | 'either' | 'source';
    /** Drag, select, delete, zoom and toggle cells. Default true. */
    interactive?: boolean;
    /** Zoom and fit buttons. Defaults to `@interactive`. */
    controls?: boolean;
    /** Frame height. Default 560. */
    height?: number | string;
    /** Frame the graph at first. Default true. */
    fitView?: boolean;
    /** What to frame and how much room to leave. */
    fitViewOptions?: EvaFlowFitOptions;
    /**
     * At 600px and under, frame only the leftmost stack of the fitted nodes so
     * the type stays readable; the rest is a pan away. Default true.
     */
    phoneFit?: boolean;
    /** Receives the camera after the first measurement. */
    onInit?: (flow: EvaFlowInstance) => void;
  };
}

const DEFAULT_PADDING = 0.06;
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4;
const ZOOM_STEP = 1.2;
const INITIAL_VIEW: Viewport = { x: 0, y: 0, zoom: 1 };
const NARROW_QUERY = '(max-width: 600px)';
const NO_EXTENT: [[number, number], [number, number]] = [
  [-Infinity, -Infinity],
  [Infinity, Infinity],
];

/**
 * React Flow reads a padding number as a fraction of the frame. This version of
 * @xyflow/system reads it as pixels, so hand it React Flow's pixels.
 */
function paddingPx(fraction: number, size: number): `${number}px` {
  return `${Math.floor((size - size / (1 + fraction)) * 0.5)}px`;
}

/** Eva's phoneFit: with three or more candidates, only the leftmost stack. */
function phoneFitOptions(
  graph: EvaFlowGraph,
  base: EvaFlowFitOptions | undefined,
): EvaFlowFitOptions | undefined {
  const pool = base?.nodes?.length ? new Set(base.nodes.map(({ id }) => id)) : undefined;
  const candidates = graph.nodes
    .filter((node) => !pool || pool.has(node.id))
    .sort((a, b) => a.position.x - b.position.x);
  const first = candidates.find((node) => node.type === 'stack') ?? candidates[0];
  if (candidates.length < 3 || !first) return base;
  return { padding: 0.1, nodes: [{ id: first.id }] };
}

interface EdgeView {
  id: string;
  label: string;
  d: string;
  d2: string | undefined;
  weight: 1 | 2 | 3;
  breach: boolean;
  packet?: { path: string; direction: 'fwd' | 'rev'; style: ReturnType<typeof htmlSafe> };
}

type Point = { x: number; y: number };

/** What the user has done to one graph: a new graph starts clean. */
interface Edits {
  graph: EvaFlowGraph;
  moved: ReadonlyMap<string, Point>;
  selected: ReadonlySet<string>;
  /** Removed with Backspace; their links go with them. */
  removed: ReadonlySet<string>;
  /** A Shift-drag box leaves a draggable outline round what it selected. */
  grouped: boolean;
}

/** React Flow's multiSelectionKeyCode: Meta on a Mac, Control elsewhere. */
const multiKey = (event: MouseEvent | KeyboardEvent) =>
  navigator.userAgent.includes('Mac') ? event.metaKey : event.ctrlKey;

/** Where keys are text, not commands (React Flow's isInputDOMNode). */
const typing = (target: EventTarget | null) =>
  target instanceof Element &&
  !!target.closest('input, select, textarea, [contenteditable]:not([contenteditable="false"]), .nokey');

/** React Flow's screen-reader node description. */
const NODE_HELP =
  'Press enter or space to select a node. You can then use the arrow keys to move the node around. Press delete to remove it and escape to cancel.';
const SR_ONLY = htmlSafe(
  'position: absolute; width: 1px; height: 1px; margin: -1px; border: 0; padding: 0; overflow: hidden; clip-path: inset(100%);',
);

const CellHandles = <template>
  <span
    class="react-flow__handle react-flow__handle-{{if @left "left" "right"}} eu-flow-handle source"
    data-handleid="{{@id}}:{{if @left "l" "r"}}"
    data-nodeid={{@node}}
    data-handlepos={{if @left "left" "right"}}
  ></span>
  <span
    class="react-flow__handle react-flow__handle-{{if @left "left" "right"}} eu-flow-handle target"
    data-handleid="{{@id}}:{{if @left "l" "r"}}"
    data-nodeid={{@node}}
    data-handlepos={{if @left "left" "right"}}
  ></span>
</template> satisfies TOC<{
  Args: { id: string; node: string; left?: boolean };
}>;

export default class EvaFlow extends Component<Signature> {
  @tracked private viewport = INITIAL_VIEW;
  @tracked private measuredNodes = new Map<string, InternalNodeBase>();
  @tracked private ready = false;

  @tracked private innerBreaches: readonly string[] = this.args.defaultBreached ?? [];
  @tracked private edited?: Edits;
  /** The Shift-drag box, in frame pixels, while it is being drawn. */
  @tracked private box?: { x: number; y: number; width: number; height: number };
  /** React Flow's held keys: Space pans, Shift selects. */
  @tracked private spaceHeld = false;
  @tracked private shiftHeld = false;
  /** What a screen reader hears after an arrow-key move. */
  @tracked private announcement = '';

  private uid = guidFor(this);
  helpId = `${this.uid}-node-help`;
  /** Space again as plain state, for the modifier that must not rebuild on it. */
  private panKey = false;
  private updatePanZoom: () => void = () => {};
  /** A drag just ended: the click that follows it is not one. */
  private dragged = false;
  private elements = new Map<string, HTMLElement>();
  private framing?: EvaFlowFitOptions;
  private panZoom?: PanZoomInstance;
  private frame?: HTMLDivElement;
  private fittedViewport?: Viewport;

  private get edits(): Edits {
    return this.edited?.graph === this.args.graph
      ? this.edited
      : { graph: this.args.graph, moved: new Map(), selected: new Set(), removed: new Set(), grouped: false };
  }

  private edit(change: Partial<Edits>) {
    this.edited = { ...this.edits, ...change };
  }

  private position(id: string): Point {
    return this.edits.moved.get(id) ?? this.args.graph.nodes.find((node) => node.id === id)!.position;
  }

  /** The measured nodes that are still there, where they are now. */
  private placed(nodes = this.measuredNodes) {
    const { removed } = this.edits;
    return new Map(
      [...nodes]
        .filter(([id]) => !removed.has(id))
        .map(([id, node]) => [
          id,
          { ...node, internals: { ...node.internals, positionAbsolute: this.position(id) } },
        ]),
    );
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

  get breachIds() {
    return this.args.breached ?? this.innerBreaches;
  }

  private toggleCell(id: string) {
    const ids = this.breachIds;
    const next = ids.includes(id) ? ids.filter((current) => current !== id) : [...ids, id];
    if (this.args.breached === undefined) this.innerBreaches = next;
    this.args.onBreachedChange?.(next);
  }

  cellClick = (id: string, event: MouseEvent) => {
    if (!this.toggleable) return;
    event.stopPropagation();
    if (this.dragged) return;
    this.toggleCell(id);
  };

  cellKey = (id: string, event: KeyboardEvent) => {
    if (!this.toggleable || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    event.stopPropagation();
    this.toggleCell(id);
  };

  zoomIn = () => void this.panZoom?.scaleBy(ZOOM_STEP);
  zoomOut = () => void this.panZoom?.scaleBy(1 / ZOOM_STEP);
  fitCamera = () => {
    if (!this.frame || !this.ready) return;
    const viewport = this.viewportForFit(this.frame, this.placed(), this.framing);
    if (viewport) this.setViewport((this.fittedViewport = viewport));
  };

  private camera: EvaFlowInstance = {
    zoomIn: this.zoomIn,
    zoomOut: this.zoomOut,
    fitView: (options) => {
      if (!options) {
        this.fitCamera();
      } else if (this.frame && this.ready) {
        const viewport = this.viewportForFit(this.frame, this.placed(), options);
        if (viewport) this.setViewport(viewport);
      }
    },
    getViewport: () => ({ ...this.viewport }),
  };

  get cannotZoomIn() {
    return !this.ready || this.viewport.zoom >= MAX_ZOOM;
  }

  get cannotZoomOut() {
    return !this.ready || this.viewport.zoom <= MIN_ZOOM;
  }

  private setViewport(viewport: Viewport) {
    this.viewport = viewport;
    this.panZoom?.syncViewport(viewport);
  }

  get frameStyle() {
    const h = this.args.height ?? 560;
    return htmlSafe(`height: ${typeof h === 'number' ? `${h}px` : h}`);
  }
  get viewportStyle() {
    const { x, y, zoom } = this.viewport;
    return htmlSafe(
      `transform: translate(${x}px, ${y}px) scale(${zoom});${this.ready ? '' : ' visibility: hidden;'}`,
    );
  }

  nodeStyle = (id: string) => {
    const { x, y } = this.position(id);
    // React Flow's elevateNodesOnSelect
    const z = this.edits.selected.has(id) ? 1000 : 0;
    const still = this.interactive ? '' : '; pointer-events: none';
    return htmlSafe(`transform: translate(${x}px, ${y}px); z-index: ${z}${still}`);
  };

  isSelected = (id: string) => this.edits.selected.has(id);

  get stacks() {
    const breached = new Set(this.breachIds);
    return this.args.graph.nodes
      .filter((n): n is EvaFlowStackNode => n.type === 'stack')
      .map((spec) => {
        const size = spec.size ?? 'md';
        const g = GEOMETRY[size];
        const gutter = spec.gutterWidth ?? g.gutter;
        const cellW = spec.cellWidth ?? g.cell;
        const rows = spec.cells.map((cell, index) => {
          const breach = cell.state === 'breach' || breached.has(cell.id);
          return { cell, index, breach, label: `${cell.label ?? cell.id}: ${breach ? 'breach' : 'ok'}` };
        });
        const hot = rows.filter((row) => row.breach).length;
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
          rows,
          banner: spec.banner && {
            letters: Array.from(spec.banner.text),
            sub: spec.banner.sub ?? [],
          },
        };
      });
  }

  get listings() {
    const breached = new Set(this.breachIds);
    return this.args.graph.nodes
      .filter((n): n is EvaFlowListingNode => n.type === 'listing')
      .map((spec) => {
        const count = spec.lines ?? 64;
        const side = spec.sideWidth ?? 96;
        const breach = spec.state === 'breach' || spec.ports?.some((port) => breached.has(port.id));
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
          lines: makeListing(spec.seed ?? 11, count + 12).map((text, index) => ({
            text,
            style: htmlSafe(`--l: ${Math.min(index, count)}`),
          })),
          ports: (spec.ports ?? []).map((p) => ({
            id: p.id,
            breach: breached.has(p.id),
            style: htmlSafe(`top: ${p.at * LISTING_LINE}px`),
          })),
        };
      });
  }

  /** Every node in graph order, so nodes keep their DOM and their stacking. */
  get nodes() {
    const stacks = new Map(this.stacks.map((s) => [s.spec.id, s]));
    const listings = new Map(this.listings.map((l) => [l.spec.id, l]));
    const { removed } = this.edits;
    return this.args.graph.nodes.filter((spec) => !removed.has(spec.id)).map((spec) => ({
      spec,
      id: spec.id,
      // React Flow leaves a node unnamed; its group is a tab stop, so name it
      name: (spec.type === 'stack' ? (spec.name ?? spec.banner?.text) : spec.title) ?? spec.id,
      stack: stacks.get(spec.id),
      listing: listings.get(spec.id),
    }));
  }

  private endpoint(nodeId: string, type: 'source' | 'target', handleId: string) {
    const node = this.measuredNodes.get(nodeId);
    const bounds = node?.internals.handleBounds?.[type]?.find((h) => h.id === handleId);
    if (!bounds || !node) return undefined;
    const positionAbsolute = this.position(nodeId);
    return getHandlePosition({ ...node, internals: { ...node.internals, positionAbsolute } }, bounds);
  }

  get edges(): EdgeView[] {
    const out: EdgeView[] = [];
    const breached = new Set(this.breachIds);
    const rule = this.args.edgeBreach ?? 'both';
    for (const l of this.args.graph.links) {
      const [s, sc] = splitRef(l.from);
      const [t, tc] = splitRef(l.to);
      if (this.edits.removed.has(s) || this.edits.removed.has(t)) continue;
      const a = this.endpoint(s, 'source', `${sc}:${(l.fromSide ?? 'right') === 'right' ? 'r' : 'l'}`);
      const b = this.endpoint(t, 'target', `${tc}:${(l.toSide ?? 'left') === 'left' ? 'l' : 'r'}`);
      if (!a || !b) continue;
      const weight = l.weight ?? 1;
      const path = `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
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
      const source = breached.has(sc);
      const target = breached.has(tc);
      const breach = rule === 'source' ? source : rule === 'either' ? source || target : source && target;
      const packet = this.interactive && source !== target
        ? {
            path,
            direction: source ? 'fwd' as const : 'rev' as const,
            style: htmlSafe(`--eu-flow-travel: ${evaFlowLinkTravel(sc, tc)}ms`),
          }
        : undefined;
      out.push({ id: l.id, label: `Edge from ${s} to ${t}`, d, d2, weight, breach, packet });
    }
    return out;
  }

  private viewportForFit(
    frame: HTMLDivElement,
    nodes: Map<string, InternalNodeBase>,
    options?: EvaFlowFitOptions,
  ) {
    const ids = options?.nodes?.length ? new Set(options.nodes.map(({ id }) => id)) : undefined;
    const fittedNodes = ids ? new Map([...nodes].filter(([id]) => ids.has(id))) : nodes;
    if (!fittedNodes.size || !frame.clientWidth || !frame.clientHeight) return undefined;
    const padding = options?.padding ?? DEFAULT_PADDING;
    return getViewportForBounds(
      getInternalNodesBounds(fittedNodes),
      frame.clientWidth,
      frame.clientHeight,
      MIN_ZOOM,
      MAX_ZOOM,
      { x: paddingPx(padding, frame.clientWidth), y: paddingPx(padding, frame.clientHeight) },
    );
  }

  // ---------------------------------------------------------------- selection

  /** React Flow's node click: replace the selection, or toggle with the multi key. */
  private select(id: string, multi: boolean) {
    const selected = new Set(this.edits.selected);
    if (!selected.has(id)) {
      if (!multi) selected.clear();
      selected.add(id);
    } else if (multi) {
      selected.delete(id);
    }
    this.edit({ selected, grouped: false });
  }

  private clearSelection() {
    this.edit({ selected: new Set(), grouped: false });
  }

  private moveSelected(event: KeyboardEvent) {
    const step = event.shiftKey ? 20 : 5;
    const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
    const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    const moved = new Map(this.edits.moved);
    for (const id of this.edits.selected) {
      const { x, y } = this.position(id);
      moved.set(id, { x: x + dx, y: y + dy });
    }
    this.edit({ moved });
    const first = this.args.graph.nodes.find((node) => this.edits.selected.has(node.id));
    if (first) {
      const { x, y } = this.position(first.id);
      this.announcement = `Moved selected node ${event.key.slice(5).toLowerCase()}. New position, x: ${~~x}, y: ${~~y}`;
    }
  }

  // ------------------------------------------------------------------ pointer

  private toFlow({ x, y }: Point): Point {
    const view = this.viewport;
    return { x: (x - view.x) / view.zoom, y: (y - view.y) / view.zoom };
  }

  /**
   * Follows one pointer until it lifts. `move` gets its position in frame
   * pixels; near the frame's edge the view pans under it (React Flow's autoPan).
   * Returns where it started.
   */
  private track(event: PointerEvent, move: (at: Point) => void, end: () => void = () => {}) {
    const flow = this.frame!.querySelector<HTMLElement>('.react-flow')!;
    const client = { x: event.clientX, y: event.clientY };
    const local = () => {
      const box = flow.getBoundingClientRect();
      const scale = box.width / flow.offsetWidth || 1;
      return { x: (client.x - box.left) / scale, y: (client.y - box.top) / scale };
    };
    let moved = false;
    let frame = 0;
    const pan = () => {
      const [dx = 0, dy = 0] = calcAutoPan(local(), { width: flow.offsetWidth, height: flow.offsetHeight });
      if (dx || dy) {
        const { x, y, zoom } = this.viewport;
        this.setViewport({ x: x + dx, y: y + dy, zoom });
        move(local());
      }
      frame = requestAnimationFrame(pan);
    };
    const onMove = (next: PointerEvent) => {
      if (next.pointerId !== event.pointerId) return;
      if (!moved && Math.hypot(next.clientX - client.x, next.clientY - client.y) < 1) return;
      client.x = next.clientX;
      client.y = next.clientY;
      if (!moved) frame = requestAnimationFrame(pan);
      moved = true;
      move(local());
    };
    const up = (last: PointerEvent) => {
      if (last.pointerId !== event.pointerId) return;
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (moved) {
        this.dragged = true;
        setTimeout(() => (this.dragged = false), 0);
      }
      end();
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    return local();
  }

  /** Drags `id` or, when it is part of the selection, everything selected. */
  private drag(event: PointerEvent, id?: string) {
    let origins: [string, Point][] | undefined;
    let from = { x: 0, y: 0 };
    const at = this.track(event, (to) => {
      if (!origins) {
        if (id && !this.edits.selected.has(id)) this.select(id, multiKey(event));
        origins = [...this.edits.selected].map((n) => [n, { ...this.position(n) }]);
      }
      const now = this.toFlow(to);
      const moved = new Map(this.edits.moved);
      for (const [n, p] of origins) moved.set(n, { x: p.x + now.x - from.x, y: p.y + now.y - from.y });
      this.edit({ moved });
    });
    from = this.toFlow(at);
  }

  nodeDown = (id: string, event: PointerEvent) => {
    if (this.interactive && event.button === 0) this.drag(event, id);
  };

  groupDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    this.drag(event);
  };

  /** Shift-drag anywhere on the pane draws a box; nodes wholly inside it are selected. */
  boxDown = (event: PointerEvent) => {
    if (!this.interactive || !event.shiftKey || event.button !== 0) return;
    // no drag of the node underneath, and no mouse events for d3 to pan with
    event.stopPropagation();
    event.preventDefault();
    this.clearSelection();
    // the box is anchored to the graph, so it holds when the view auto-pans
    let anchor = { x: 0, y: 0 };
    const at = this.track(
      event,
      (to) => {
        const b = this.toFlow(to);
        const { x, y, zoom } = this.viewport;
        const start = { x: anchor.x * zoom + x, y: anchor.y * zoom + y };
        this.box = {
          x: Math.min(start.x, to.x),
          y: Math.min(start.y, to.y),
          width: Math.abs(to.x - start.x),
          height: Math.abs(to.y - start.y),
        };
        const selected = new Set<string>();
        for (const [id, node] of this.placed()) {
          const p = node.internals.positionAbsolute;
          if (
            p.x >= Math.min(anchor.x, b.x) &&
            p.y >= Math.min(anchor.y, b.y) &&
            p.x + node.measured.width! <= Math.max(anchor.x, b.x) &&
            p.y + node.measured.height! <= Math.max(anchor.y, b.y)
          )
            selected.add(id);
        }
        this.edit({ selected });
      },
      () => {
        this.box = undefined;
        this.edit({ grouped: this.edits.selected.size > 0 });
      },
    );
    anchor = this.toFlow(at);
  };

  // ------------------------------------------------------------- clicks, keys

  /** A cell that flips stops its click, so that click does not select the node. */
  nodeClick = (id: string, event: MouseEvent) => {
    if (this.interactive && !this.dragged) this.select(id, multiKey(event));
  };

  nodeKey = (id: string, event: KeyboardEvent) => {
    if (!this.interactive || typing(event.target)) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.select(id, multiKey(event));
    } else if (event.key === 'Escape') {
      const selected = new Set(this.edits.selected);
      selected.delete(id);
      this.edit({ selected, grouped: false });
      (event.currentTarget as HTMLElement).blur();
    } else if (this.isSelected(id)) {
      this.moveSelected(event);
    }
  };

  groupKey = (event: KeyboardEvent) => this.moveSelected(event);

  /** The reference's links never show as selected; a click still deselects. */
  edgeClick = (event: MouseEvent) => {
    if (this.interactive && !multiKey(event)) this.clearSelection();
  };

  paneClick = (event: MouseEvent) => {
    if (this.dragged) return;
    if ((event.target as Element).closest('.react-flow__node, .react-flow__edge, .react-flow__nodesselection')) return;
    this.clearSelection();
  };

  /** React Flow's deleteKeyCode: Backspace anywhere on the page, except where one types. */
  private deleteKey = (event: KeyboardEvent) => {
    if (event.key !== 'Backspace' || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const { selected, removed } = this.edits;
    if (!this.interactive || !selected.size || typing(event.target)) return;
    this.edit({ removed: new Set([...removed, ...selected]), selected: new Set(), grouped: false });
  };

  private holdSpace(held: boolean) {
    if (held === this.panKey) return;
    this.panKey = this.spaceHeld = held;
    this.updatePanZoom();
  }

  private keyHeld = (event: KeyboardEvent) => {
    if (typing(event.target)) return;
    if (event.key === 'Shift') this.shiftHeld = true;
    if (event.code !== 'Space') return;
    // the page does not scroll; buttons and the like still take their Space
    if (!(event.target instanceof Element && event.target.closest('button, a, summary'))) event.preventDefault();
    this.holdSpace(true);
  };

  private keyReleased = (event: KeyboardEvent) => {
    if (event.key === 'Shift') this.shiftHeld = false;
    if (event.code === 'Space') this.holdSpace(false);
  };

  private keysLost = () => {
    this.shiftHeld = false;
    this.holdSpace(false);
  };

  // ------------------------------------------------------------- keyboard view

  /**
   * The frame hides its overflow, so the browser scrolls it to show a focused
   * element and the graph slides out from under the camera. React Flow undoes it.
   */
  unscroll = (event: Event) =>
    (event.currentTarget as HTMLElement).scrollTo({ top: 0, left: 0, behavior: 'instant' });

  /**
   * React Flow's autoPanOnNodeFocus: keyboard focus on something wholly outside
   * the view pans to centre it, at the same zoom. It also covers the cells, which
   * are tab stops of their own when they can be flipped.
   */
  nodeFocus = (event: FocusEvent) => {
    const target = event.target as HTMLElement;
    const flow = (event.currentTarget as HTMLElement).closest<HTMLElement>('.react-flow')!;
    if (!target.matches(':focus-visible')) return;
    // the browser has already scrolled: undo that before measuring
    flow.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const view = flow.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    if (box.right > view.left && box.left < view.right && box.bottom > view.top && box.top < view.bottom) return;
    const scale = view.width / flow.offsetWidth || 1;
    const { x, y, zoom } = this.viewport;
    this.setViewport({
      x: x + (view.x + view.width / 2 - box.x - box.width / 2) / scale,
      y: y + (view.y + view.height / 2 - box.y - box.height / 2) / scale,
      zoom,
    });
  };

  get pans() {
    return this.interactive || this.spaceHeld;
  }

  get groupStyle() {
    if (!this.edits.grouped) return undefined;
    const nodes = new Map([...this.placed()].filter(([id]) => this.isSelected(id)));
    if (!nodes.size) return undefined;
    const { x, y, width, height } = getInternalNodesBounds(nodes);
    return htmlSafe(`width: ${width}px; height: ${height}px; transform: translate(${x}px, ${y}px)`);
  }

  get boxStyle() {
    const b = this.box;
    return b && htmlSafe(`width: ${b.width}px; height: ${b.height}px; transform: translate(${b.x}px, ${b.y}px)`);
  }

  focusOnInsert = modifier((el: HTMLElement) => el.focus({ preventScroll: true }));

  nodeElement = modifier((el: HTMLElement, [id]: [string]) => {
    this.elements.set(id, el);
    return () => void this.elements.delete(id);
  });

  measure = modifier((
    root: HTMLDivElement,
    [graph, fit, fitView, interactive, phoneFit]: [
      EvaFlowGraph, EvaFlowFitOptions | undefined, boolean | undefined, boolean, boolean | undefined,
    ],
  ) => {
    const narrow = window.matchMedia(NARROW_QUERY);
    const panZoom = XYPanZoom({
      domNode: root,
      viewport: INITIAL_VIEW,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      translateExtent: NO_EXTENT,
      onDraggingChange: (dragging) => root.classList.toggle('dragging', dragging),
    });
    const update = () => panZoom.update({
      lib: 'react',
      noPanClassName: 'nopan',
      noWheelClassName: 'nowheel',
      preventScrolling: false,
      panOnDrag: interactive || this.panKey ? [0, 1] : false,
      panOnScroll: false,
      panOnScrollMode: PanOnScrollMode.Free,
      panOnScrollSpeed: 0.5,
      userSelectionActive: false,
      zoomOnPinch: interactive,
      zoomOnScroll: interactive,
      zoomOnDoubleClick: interactive,
      zoomActivationKeyPressed: false,
      connectionInProgress: false,
      paneDragThreshold: 1,
      onTransformChange: ([x, y, zoom]) => (this.viewport = { x, y, zoom }),
    });
    update();
    this.updatePanZoom = update;
    document.addEventListener('keydown', this.deleteKey);
    document.addEventListener('keydown', this.keyHeld);
    document.addEventListener('keyup', this.keyReleased);
    window.addEventListener('blur', this.keysLost);
    this.panZoom = panZoom;
    this.frame = root;
    // the node modifiers have installed: children run first
    const elements = this.elements;
    const svg = root.querySelector<SVGSVGElement>('.react-flow__edges');
    let initialMeasure = true;
    const measure = () => {
      const scale = svg?.getScreenCTM()?.a;
      if (!scale || !root.clientWidth || !root.clientHeight) return;

      const measuredNodes = new Map<string, InternalNodeBase>();
      for (const node of graph.nodes) {
        const el = elements.get(node.id) as HTMLDivElement | undefined;
        if (!el) continue;
        const box = el.getBoundingClientRect();
        const userNode = { id: node.id, position: node.position, data: {} };
        const measured = {
          ...userNode,
          measured: { width: el.offsetWidth, height: el.offsetHeight },
          internals: {
            positionAbsolute: node.position,
            z: 0,
            userNode,
            isParent: false,
            handleBounds: {
              source: getHandleBounds('source', el, box, scale, node.id),
              target: getHandleBounds('target', el, box, scale, node.id),
            },
          },
        };
        measuredNodes.set(node.id, measured);
      }

      this.measuredNodes = measuredNodes;
      const wasFitted = this.viewport === this.fittedViewport;
      const framing = narrow.matches && phoneFit !== false ? phoneFitOptions(graph, fit) : fit;
      this.framing = framing;
      this.fittedViewport = this.viewportForFit(root, this.placed(measuredNodes), framing) ?? INITIAL_VIEW;
      if (initialMeasure) {
        this.setViewport(fitView === false ? INITIAL_VIEW : this.fittedViewport);
      } else if (wasFitted) {
        this.setViewport(this.fittedViewport);
      }
      initialMeasure = false;
      if (!this.ready) {
        this.ready = true;
        this.args.onInit?.(this.camera);
      }
    };

    // Crossing the breakpoint starts from the fitted view again, as Eva remounts.
    const refit = () => {
      initialMeasure = true;
      measure();
    };
    narrow.addEventListener('change', refit);
    const sizes = new ResizeObserver(measure);
    sizes.observe(root);
    for (const el of elements.values()) sizes.observe(el);
    document.fonts.addEventListener('loadingdone', measure);
    const themes = new MutationObserver(measure);
    themes.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => {
      document.removeEventListener('keydown', this.deleteKey);
      document.removeEventListener('keydown', this.keyHeld);
      document.removeEventListener('keyup', this.keyReleased);
      window.removeEventListener('blur', this.keysLost);
      this.updatePanZoom = () => {};
      panZoom.destroy();
      this.panZoom = undefined;
      this.frame = undefined;
      narrow.removeEventListener('change', refit);
      sizes.disconnect();
      themes.disconnect();
      document.fonts.removeEventListener('loadingdone', measure);
    };
  });

  <template>
    <div class="eu-flow" data-interactive={{if this.interactive ""}} data-still={{unless this.interactive ""}} style={{this.frameStyle}} ...attributes {{this.measure @graph @fitViewOptions @fitView this.interactive @phoneFit}}>
      {{! template-lint-disable no-invalid-interactive no-pointer-down-event-binding }}
      <div class="react-flow" role="application" {{on "scroll" this.unscroll}}>
        <div
          class="react-flow__pane {{if this.pans "draggable"}} {{if this.shiftHeld "selection"}}"
          {{on "click" this.paneClick}}
          {{on "pointerdown" this.boxDown capture=true}}
        >
        <div
          class="react-flow__viewport"
          style={{this.viewportStyle}}
          data-ready={{if this.ready "true" "false"}}
        >
          <svg class="react-flow__edges">
            {{#each this.edges key="id" as |e|}}
              <g
                class="react-flow__edge react-flow__edge-evaLink nopan {{if this.interactive "selectable" "inactive"}}"
                data-id={{e.id}}
                role="img"
                aria-label={{e.label}}
                aria-roledescription="edge"
                {{on "click" this.edgeClick}}
              >
                <path class="react-flow__edge-interaction" d={{e.d}} fill="none" stroke-opacity="0" stroke-width="12"></path>
                <path class="react-flow__edge-path eu-flow-edge" d={{e.d}} fill="none" data-weight={{e.weight}} data-state={{if e.breach "breach" "ok"}}></path>
                {{#if e.d2}}
                  <path class="react-flow__edge-path eu-flow-edge" d={{e.d2}} fill="none" data-weight={{e.weight}} data-state={{if e.breach "breach" "ok"}}></path>
                {{/if}}
                {{#if e.packet}}
                  <path class="eu-flow-packet" d={{e.packet.path}} pathLength="1"
                    fill="none" data-dir={{e.packet.direction}} data-weight={{e.weight}}
                    style={{e.packet.style}}></path>
                {{/if}}
              </g>
            {{/each}}
          </svg>
          <div class="react-flow__nodes">
            {{#each this.nodes key="id" as |n|}}
              <div
                class="react-flow__node react-flow__node-{{if n.stack "evaStack" "evaListing"}}
                  {{if this.interactive "nopan draggable selectable"}}
                  {{if (this.isSelected n.id) "selected"}}"
                data-id={{n.id}}
                style={{this.nodeStyle n.id}}
                tabindex="0"
                role="group"
                aria-roledescription="node"
                aria-label={{n.name}}
                aria-describedby={{this.helpId}}
                {{this.nodeElement n.id}}
                {{on "focusin" this.nodeFocus}}
                {{on "pointerdown" (fn this.nodeDown n.id)}}
                {{on "click" (fn this.nodeClick n.id)}}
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
                                data-bloom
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
                              data-cell-id={{p.id}}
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
          {{#if this.groupStyle}}
            <div class="react-flow__nodesselection nopan">
              <div
                class="react-flow__nodesselection-rect"
                style={{this.groupStyle}}
                tabindex="-1"
                {{this.focusOnInsert}}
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
        {{#if this.showControls}}
          <div
            class="react-flow__panel react-flow__controls eu-flow-controls vertical top right nopan nowheel"
            role="group"
            aria-label="Control Panel"
          >
            <button type="button" class="react-flow__controls-button react-flow__controls-zoomin"
              aria-label="Zoom In" disabled={{this.cannotZoomIn}} {{on "click" this.zoomIn}}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M32 18.133H18.133V32h-4.266V18.133H0v-4.266h13.867V0h4.266v13.867H32z"></path></svg></button>
            <button type="button" class="react-flow__controls-button react-flow__controls-zoomout"
              aria-label="Zoom Out" disabled={{this.cannotZoomOut}} {{on "click" this.zoomOut}}><svg viewBox="0 0 32 5" aria-hidden="true"><path d="M0 0h32v4.2H0z"></path></svg></button>
            <button type="button" class="react-flow__controls-button react-flow__controls-fitview"
              aria-label="Fit View" disabled={{if this.ready false true}} {{on "click" this.fitCamera}}>
              <svg viewBox="0 0 32 30" aria-hidden="true"><path d="M3.692 4.63c0-.53.4-.938.939-.938h5.215V0H4.708C2.13 0 0 2.054 0 4.63v5.216h3.692V4.631zM27.354 0h-5.2v3.692h5.17c.53 0 .984.4.984.939v5.215H32V4.631A4.624 4.624 0 0027.354 0zm.954 24.83c0 .532-.4.94-.939.94h-5.215v3.768h5.215c2.577 0 4.631-2.13 4.631-4.707v-5.139h-3.692v5.139zm-23.677.94c-.531 0-.939-.4-.939-.94v-5.138H0v5.139c0 2.577 2.13 4.707 4.708 4.707h5.138V25.77H4.631z"></path></svg>
            </button>
          </div>
        {{/if}}
        <div id={{this.helpId}} style="display: none">{{NODE_HELP}}</div>
        <div aria-live="assertive" aria-atomic="true" style={{SR_ONLY}}>{{this.announcement}}</div>
      </div>
    </div>
  </template>
}
