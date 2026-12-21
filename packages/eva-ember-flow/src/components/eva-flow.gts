import Component from '@glimmer/component';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import type { TOC } from '@ember/component/template-only';
import { tracked } from '@glimmer/tracking';
import { htmlSafe } from '@ember/template';
import { modifier } from 'ember-modifier';
import {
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

export interface EvaFlowFitOptions {
  /** Fraction of the frame left empty around the fitted nodes. Default 0.06. */
  padding?: number;
  /** Fit only these nodes. */
  nodes?: { id: string }[];
}

export interface EvaFlowInstance {
  zoomIn(): void;
  zoomOut(): void;
  fitView(options?: EvaFlowFitOptions): void;
  getViewport(): Viewport;
}

interface Signature {
  Element: HTMLDivElement;
  Args: {
    graph: EvaFlowGraph;
    /** Controlled breach ids. Fixed cell and listing states still apply. */
    breached?: readonly string[];
    /** Initial ids when the breach set is uncontrolled. */
    defaultBreached?: readonly string[];
    onBreachedChange?: (ids: string[]) => void;
    edgeBreach?: 'both' | 'either' | 'source';
    interactive?: boolean;
    controls?: boolean;
    /** Frame height. Default 560. */
    height?: number | string;
    fitView?: boolean;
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
  d: string;
  d2: string | undefined;
  weight: 1 | 2 | 3;
  breach: boolean;
  packet?: { path: string; direction: 'fwd' | 'rev'; style: ReturnType<typeof htmlSafe> };
}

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
  private panZoom?: PanZoomInstance;
  private frame?: HTMLDivElement;
  private fittedViewport?: Viewport;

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
    if (this.fittedViewport) this.setViewport(this.fittedViewport);
  };

  private camera: EvaFlowInstance = {
    zoomIn: this.zoomIn,
    zoomOut: this.zoomOut,
    fitView: (options) => {
      if (!options) {
        this.fitCamera();
      } else if (this.frame && this.ready) {
        const viewport = this.viewportForFit(this.frame, this.measuredNodes, options);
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

  nodeStyle = ({ x, y }: { x: number; y: number }) =>
    htmlSafe(`transform: translate(${x}px, ${y}px)`);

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
    return this.args.graph.nodes.map((spec) => ({
      spec,
      id: spec.id,
      stack: stacks.get(spec.id),
      listing: listings.get(spec.id),
    }));
  }

  private endpoint(nodeId: string, type: 'source' | 'target', handleId: string) {
    const node = this.measuredNodes.get(nodeId);
    const bounds = node?.internals.handleBounds?.[type]?.find((h) => h.id === handleId);
    if (!bounds || !node) return undefined;
    return getHandlePosition(node, bounds);
  }

  get edges(): EdgeView[] {
    const out: EdgeView[] = [];
    const breached = new Set(this.breachIds);
    const rule = this.args.edgeBreach ?? 'both';
    for (const l of this.args.graph.links) {
      const [s, sc] = splitRef(l.from);
      const [t, tc] = splitRef(l.to);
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
      out.push({ id: l.id, d, d2, weight, breach, packet });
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
    panZoom.update({
      lib: 'react',
      noPanClassName: 'nopan',
      noWheelClassName: 'nowheel',
      preventScrolling: false,
      panOnDrag: interactive ? [0, 1] : false,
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
    this.panZoom = panZoom;
    this.frame = root;
    const elements = new Map(
      [...root.querySelectorAll<HTMLDivElement>('.react-flow__node[data-id]')].map((el) => [
        el.dataset['id']!,
        el,
      ]),
    );
    const svg = root.querySelector<SVGSVGElement>('.react-flow__edges');
    let initialMeasure = true;
    const measure = () => {
      const scale = svg?.getScreenCTM()?.a;
      if (!scale || !root.clientWidth || !root.clientHeight) return;

      const measuredNodes = new Map<string, InternalNodeBase>();
      for (const node of graph.nodes) {
        const el = elements.get(node.id);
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
      this.fittedViewport = this.viewportForFit(root, measuredNodes, framing) ?? INITIAL_VIEW;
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
      <div class="react-flow">
        <div
          class="react-flow__viewport"
          style={{this.viewportStyle}}
          data-ready={{if this.ready "true" "false"}}
        >
          <svg class="react-flow__edges" aria-hidden="true">
            {{#each this.edges key="id" as |e|}}
              <g class="react-flow__edge" data-id={{e.id}}>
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
                class="react-flow__node nopan react-flow__node-{{if n.stack "evaStack" "evaListing"}}"
                data-id={{n.id}}
                style={{this.nodeStyle n.spec.position}}
                role="group"
                aria-roledescription="node"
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
      </div>
    </div>
  </template>
}
