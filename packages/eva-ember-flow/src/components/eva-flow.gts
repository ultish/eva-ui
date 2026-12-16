import Component from '@glimmer/component';
import type { TOC } from '@ember/component/template-only';
import { tracked } from '@glimmer/tracking';
import { registerDestructor } from '@ember/destroyable';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { htmlSafe } from '@ember/template';
import { modifier } from 'ember-modifier';
import {
  XYPanZoom,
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
  d: string;
  d2: string | undefined;
  path: string;
  breach: boolean;
  weight: 1 | 2 | 3;
  selected: boolean;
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
  @tracked private selectedNode: string | undefined;
  @tracked private selectedEdge: string | undefined;
  @tracked private inner: readonly string[] = this.args.defaultBreached ?? [];
  @tracked private narrow = false;
  @tracked private ready = false;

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
        this.selectedNode = this.selectedEdge = undefined;
        this.measureAll();
      });
      return this.args.graph.nodes.find((n) => n.id === id)?.position ?? { x: 0, y: 0 };
    }
    return this.positions[id] ?? this.args.graph.nodes.find((n) => n.id === id)?.position ?? { x: 0, y: 0 };
  }

  nodeStyle = (id: string) => {
    const p = this.pos(id);
    return htmlSafe(`transform: translate(${p.x}px, ${p.y}px)`);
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
    return this.args.graph.nodes.map((spec) => ({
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
      out.push({ id: l.id, d, d2, breach, weight, selected: this.selectedEdge === l.id, packets, path });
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
      if (pool && !pool.has(id)) continue;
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
      0.2,
      4,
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

  // --------------------------------------------------------------- modifiers

  /** The zoom pane: d3 pan/zoom from @xyflow/system, rebuilt when interactivity or the phone breakpoint changes. */
  pane = modifier((el: HTMLElement, [interactive, narrow]: [boolean, boolean]) => {
    void narrow;
    this.root = el.closest<HTMLElement>('.eu-flow') ?? el;
    const pz = XYPanZoom({
      domNode: el,
      minZoom: 0.2,
      maxZoom: 4,
      translateExtent: NO_EXTENT,
      viewport: this.vp,
      onDraggingChange: (d) => el.classList.toggle('dragging', d),
      onPanZoom: (_e, vp) => this.setView(vp),
    });
    this.panZoom = pz;
    pz.update({
      noWheelClassName: 'nowheel',
      noPanClassName: 'nopan',
      preventScrolling: false,
      panOnScroll: false,
      panOnDrag: interactive,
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
    const frame = this.root;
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

  /** Node drag: the pointer moves the node by its distance over the zoom. */
  nodeDown = (id: string, e: PointerEvent) => {
    if (!this.interactive || e.button !== 0) return;
    const start = { x: e.clientX, y: e.clientY };
    const origin = { ...this.pos(id) };
    const scale = renderedScale(e.currentTarget as HTMLElement, undefined, this.vp.zoom);
    let moved = false;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 1) return;
      moved = true;
      const z = scale;
      this.positions = { ...this.positions, [id]: { x: origin.x + dx / z, y: origin.y + dy / z } };
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (moved) {
        this.dragged = true;
        setTimeout(() => (this.dragged = false), 0);
      }
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  };

  nodeClick = (id: string, e: MouseEvent) => {
    if (!this.interactive) return;
    e.stopPropagation();
    if (this.dragged) return;
    this.selectedNode = id;
    this.selectedEdge = undefined;
  };

  nodeKey = (id: string, e: KeyboardEvent) => {
    if (!this.interactive) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
      e.preventDefault();
      this.selectedNode = id;
      this.selectedEdge = undefined;
    } else if (e.key === 'Escape') {
      this.selectedNode = undefined;
    } else if (this.selectedNode === id && e.key.startsWith('Arrow')) {
      e.preventDefault();
      const step = e.shiftKey ? 20 : 5;
      const p = this.pos(id);
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      this.positions = { ...this.positions, [id]: { x: p.x + dx, y: p.y + dy } };
    }
  };

  edgeClick = (id: string, e: MouseEvent) => {
    if (!this.interactive) return;
    e.stopPropagation();
    this.selectedEdge = id;
    this.selectedNode = undefined;
  };

  paneClick = () => {
    if (this.dragged) return;
    this.selectedNode = this.selectedEdge = undefined;
  };

  zoomIn = () => this.flow.zoomIn();
  zoomOut = () => this.flow.zoomOut();
  fitView = () => this.fit();

  isSelected = (id: string) => this.selectedNode === id;

  <template>
    <div
      class="eu-flow"
      style={{this.frameStyle}}
      data-intrusion={{if this.anyHot ""}}
      ...attributes
    >
      <div class="react-flow dark">
        <div class="react-flow__renderer" {{this.pane this.interactive this.narrow}}>
          {{! template-lint-disable no-invalid-interactive }}
          <div
            class="react-flow__pane {{if this.interactive "draggable"}}"
            {{on "click" this.paneClick}}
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
                    class="react-flow__edge {{if e.selected "selected"}}"
                    data-id={{e.id}}
                    role="group"
                    aria-roledescription="edge"
                    {{on "click" (fn this.edgeClick e.id)}}
                  >
                    <path
                      class="react-flow__edge-path eu-flow-edge"
                      d={{e.d}}
                      fill="none"
                      data-state={{if e.breach "breach" "ok"}}
                      data-weight={{e.weight}}
                      data-selected={{if e.selected ""}}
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
                        data-selected={{if e.selected ""}}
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
                    tabindex={{if this.interactive "0"}}
                    role="group"
                    aria-roledescription="node"
                    {{this.node n.id}}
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
                                  {{#each l.lines as |line|}}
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
            </div>
          </div>
        </div>
        {{#if this.showControls}}
          <div
            class="react-flow__panel react-flow__controls eu-flow-controls vertical top right"
            aria-label="Zoom controls"
          >
            <button
              type="button"
              class="react-flow__controls-button react-flow__controls-zoomin"
              title="zoom in"
              aria-label="zoom in"
              {{on "click" this.zoomIn}}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path
                  d="M32 18.133H18.133V32h-4.266V18.133H0v-4.266h13.867V0h4.266v13.867H32z"
                /></svg>
            </button>
            <button
              type="button"
              class="react-flow__controls-button react-flow__controls-zoomout"
              title="zoom out"
              aria-label="zoom out"
              {{on "click" this.zoomOut}}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 5"><path d="M0 0h32v4.2H0z" /></svg>
            </button>
            <button
              type="button"
              class="react-flow__controls-button react-flow__controls-fitview"
              title="fit view"
              aria-label="fit view"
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
      </div>
    </div>
  </template>
}
