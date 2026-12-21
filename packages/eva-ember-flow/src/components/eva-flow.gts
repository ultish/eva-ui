import Component from '@glimmer/component';
import type { TOC } from '@ember/component/template-only';
import { tracked } from '@glimmer/tracking';
import { htmlSafe } from '@ember/template';
import { modifier } from 'ember-modifier';
import {
  getHandleBounds,
  getHandlePosition,
  getInternalNodesBounds,
  getViewportForBounds,
  type InternalNodeBase,
  type Viewport,
} from '@xyflow/system';
import {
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

interface Signature {
  Element: HTMLDivElement;
  Args: {
    graph: EvaFlowGraph;
    /** Frame height. Default 560. */
    height?: number | string;
    fitView?: boolean;
    fitViewOptions?: EvaFlowFitOptions;
  };
}

const DEFAULT_PADDING = 0.06;

interface EdgeView {
  id: string;
  d: string;
  d2: string | undefined;
  weight: 1 | 2 | 3;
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
  @tracked private viewport: Viewport = { x: 0, y: 0, zoom: 1 };
  @tracked private measuredNodes = new Map<string, InternalNodeBase>();
  @tracked private ready = false;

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
    return this.args.graph.nodes
      .filter((n): n is EvaFlowStackNode => n.type === 'stack')
      .map((spec) => {
        const size = spec.size ?? 'md';
        const g = GEOMETRY[size];
        const gutter = spec.gutterWidth ?? g.gutter;
        const cellW = spec.cellWidth ?? g.cell;
        const hot = spec.cells.filter((c) => c.state === 'breach').length;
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
            const breach = cell.state === 'breach';
            return {
              cell,
              index,
              breach,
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
    return this.args.graph.nodes
      .filter((n): n is EvaFlowListingNode => n.type === 'listing')
      .map((spec) => {
        const count = spec.lines ?? 64;
        const side = spec.sideWidth ?? 96;
        const breach = spec.state === 'breach';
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
          lines: makeListing(spec.seed ?? 11, count),
          ports: (spec.ports ?? []).map((p) => ({
            id: p.id,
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
      out.push({ id: l.id, d, d2, weight });
    }
    return out;
  }

  measure = modifier((root: HTMLDivElement, [graph, fit, fitView]: [EvaFlowGraph, EvaFlowFitOptions | undefined, boolean | undefined]) => {
    const elements = new Map(
      [...root.querySelectorAll<HTMLDivElement>('.react-flow__node[data-id]')].map((el) => [
        el.dataset['id']!,
        el,
      ]),
    );
    const svg = root.querySelector<SVGSVGElement>('.react-flow__edges');
    const measure = () => {
      const scale = svg?.getScreenCTM()?.a;
      if (!scale || !root.clientWidth || !root.clientHeight) return;

      const measuredNodes = new Map<string, InternalNodeBase>();
      const fitNodes = new Map<string, InternalNodeBase>();
      const ids = fit?.nodes?.length ? new Set(fit.nodes.map(({ id }) => id)) : undefined;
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
        if (!ids || ids.has(node.id)) fitNodes.set(node.id, measured);
      }

      this.measuredNodes = measuredNodes;
      this.viewport = (fitView ?? true) && fitNodes.size
        ? getViewportForBounds(
            getInternalNodesBounds(fitNodes),
            root.clientWidth,
            root.clientHeight,
            0.2,
            4,
            fit?.padding ?? DEFAULT_PADDING,
          )
        : { x: 0, y: 0, zoom: 1 };
      this.ready = true;
    };

    const sizes = new ResizeObserver(measure);
    sizes.observe(root);
    for (const el of elements.values()) sizes.observe(el);
    document.fonts.addEventListener('loadingdone', measure);
    const themes = new MutationObserver(measure);
    themes.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => {
      sizes.disconnect();
      themes.disconnect();
      document.fonts.removeEventListener('loadingdone', measure);
    };
  });

  <template>
    <div class="eu-flow" style={{this.frameStyle}} ...attributes {{this.measure @graph @fitViewOptions @fitView}}>
      <div
        class="react-flow__viewport"
        style={{this.viewportStyle}}
        data-ready={{if this.ready "true" "false"}}
      >
        <svg class="react-flow__edges" aria-hidden="true">
          {{#each this.edges key="id" as |e|}}
            <g class="react-flow__edge" data-id={{e.id}}>
              <path class="react-flow__edge-path eu-flow-edge" d={{e.d}} fill="none" data-weight={{e.weight}}></path>
              {{#if e.d2}}
                <path class="react-flow__edge-path eu-flow-edge" d={{e.d2}} fill="none" data-weight={{e.weight}}></path>
              {{/if}}
            </g>
          {{/each}}
        </svg>
        <div class="react-flow__nodes">
          {{#each this.nodes key="id" as |n|}}
            <div
              class="react-flow__node react-flow__node-{{if n.stack "evaStack" "evaListing"}}"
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
                              {{#each l.lines as |line|}}
                              <div class="eu-flow-line">{{line}}</div>
                            {{/each}}
                        </div>
                        {{#each l.ports key="id" as |p|}}
                          <span
                            class="eu-flow-port"
                            data-cell-id={{p.id}}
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
  </template>
}
