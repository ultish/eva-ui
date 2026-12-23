import Component from '@glimmer/component';
import { cached, tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { htmlSafe } from '@ember/template';
import { modifier } from 'ember-modifier';
import {
  FLICKER_STEPS,
  PACKET_STEPS,
  REDUCE_QUERY,
  STATUS_WORD,
  SYSTEM_MAP_STEP_MS,
  VERDICT_EN,
  VERDICT_JP,
  barPoints,
  computeLayout,
  exitPoint,
  f1,
  fit,
  hash,
  lerp,
  nameOf,
  slabPoints,
  type EvaSystemMapData,
  type Layout,
  type Placed,
  type Seg,
  type SystemMapLayout,
  type SystemMapLink,
  type SystemMapNode,
  type SystemMapPlate,
  type SystemMapStatus,
  type SystemMapVerdict,
} from '../system-map-model.ts';

export interface EvaSystemMapSignature {
  /** The frame around the map. */
  Element: HTMLDivElement;
  Args: {
    /** The nodes. */
    nodes: SystemMapNode[];
    /** Bars between nodes. */
    links?: SystemMapLink[];
    /** Named clusters, for the `clusters` layout. */
    groups?: EvaSystemMapData['groups'];
    /** id of the node drawn as the centre plate */
    center?: string;
    /** Corner texts: code, lines, title and result. */
    plate?: SystemMapPlate;
    /** `auto` (default), `triad`, `clusters` or `ring`. */
    layout?: SystemMapLayout;
    /** controlled selected node id */
    selected?: string | null;
    /** Initially selected node id when `@selected` is not given. */
    defaultSelected?: string | null;
    /** Called with the node selected, or null when the selection is cleared. */
    onSelect?: (node: SystemMapNode | null) => void;
    /** shorter frame and file block, for a dashboard card */
    compact?: boolean;
    /** packets on the live bars and the status flicker (default true) */
    animate?: boolean;
    /** below this many CSS px per drawing unit the map scrolls sideways instead of shrinking (default 0.62) */
    minScale?: number;
    /** Accessible name of the map. */
    ariaLabel?: string;
  };
}

type BarState = 'ok' | 'warn' | 'severed' | 'offline';
type Bar = {
  key: string;
  link: SystemMapLink;
  state: BarState;
  hw: number;
  full: Seg;
  vis: Seg;
  phase: number;
};

type BarShape = {
  key: string;
  trace: boolean;
  severed: boolean;
  state?: BarState;
  points?: string;
  near?: string;
  far?: string;
  x1?: string;
  y1?: string;
  x2?: string;
  y2?: string;
};

type Slab = {
  id: string;
  node: SystemMapNode;
  selected: boolean;
  status: SystemMapStatus;
  kind: string | undefined;
  aria: string;
  core: boolean;
  tx: string;
  ty: string;
  text: string;
  style: ReturnType<typeof htmlSafe>;
  rx?: string;
  ry?: string;
  rw?: string;
  rh?: string;
  points?: string;
  blocks: { x: string; y: string; w: string; h: string }[];
  value?: { y: string; text: string; style: ReturnType<typeof htmlSafe> };
  plate?: {
    verdict: SystemMapVerdict;
    x: string;
    y: string;
    w: string;
    h: string;
    cx: string;
    y1: string;
    y2: string;
    a: string | undefined;
    b: string | undefined;
    style: ReturnType<typeof htmlSafe>;
  };
  mark?: {
    verdict: SystemMapVerdict;
    x: string;
    y: string;
    text: string;
    style: ReturnType<typeof htmlSafe>;
  };
};

const css = (vars: Record<string, number>) =>
  htmlSafe(
    Object.entries(vars)
      .map(([k, v]) => `${k}: ${v}`)
      .join('; '),
  );

const hex = (n: number) => String(f1(n));

export default class EvaSystemMap extends Component<EvaSystemMapSignature> {
  @tracked private internalSel: string | null =
    this.args.defaultSelected ?? null;
  @tracked private clock = 0;
  @tracked private reduced =
    typeof window === 'undefined' ||
    window.matchMedia(REDUCE_QUERY).matches;
  /** plain state, filled while the slabs are computed: nothing tracked is written during render */
  private flicker: Record<string, { from: SystemMapStatus; at: number }> = {};
  private clockNow = 0;
  private prevStatus: Record<string, SystemMapStatus> | null = null;

  get compact() {
    return this.args.compact ?? false;
  }
  get live() {
    return (this.args.animate ?? true) && !this.reduced;
  }
  get sel() {
    return this.args.selected !== undefined
      ? this.args.selected
      : this.internalSel;
  }

  @cached get L(): Layout {
    const { nodes, links, groups, center, layout } = this.args;
    return computeLayout({ nodes, links, groups, center, layout }, this.compact);
  }

  /** a motion preference change, the stepped clock, and the status flicker */
  motion = modifier((element: Element, [live]: [boolean]) => {
    const mq = window.matchMedia(REDUCE_QUERY);
    const onChange = () => (this.reduced = mq.matches);
    mq.addEventListener('change', onChange);
    let stop = () => {};
    if (live) {
      let raf = 0;
      let onScreen = false;
      let last = -1;
      const schedule = () => {
        if (!raf && onScreen && document.visibilityState === 'visible')
          raf = requestAnimationFrame(tick);
      };
      const tick = () => {
        raf = 0;
        const step = Math.floor(performance.now() / SYSTEM_MAP_STEP_MS);
        if (step !== last) {
          last = step;
          this.clockNow = step;
          this.clock = step;
        }
        schedule();
      };
      const halt = () => {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      };
      const io = new IntersectionObserver((entries) => {
        onScreen = entries.at(-1)?.isIntersecting ?? false;
        if (onScreen) schedule();
        else halt();
      });
      io.observe(element);
      const onVis = () =>
        document.visibilityState === 'visible' ? schedule() : halt();
      document.addEventListener('visibilitychange', onVis);
      stop = () => {
        halt();
        io.disconnect();
        document.removeEventListener('visibilitychange', onVis);
      };
    }
    return () => {
      mq.removeEventListener('change', onChange);
      stop();
    };
  });

  /** status changes flicker between the old and the new fill for a few steps */
  private watchStatus() {
    const next: Record<string, SystemMapStatus> = {};
    for (const n of this.args.nodes) {
      const s = n.status ?? 'ok';
      next[n.id] = s;
      const was = this.prevStatus?.[n.id];
      if (was && was !== s) this.flicker[n.id] = { from: was, at: this.clockNow };
    }
    this.prevStatus = next;
  }

  choose = (n: SystemMapNode) => {
    const next = this.sel === n.id ? null : n.id;
    if (this.args.selected === undefined) this.internalSel = next;
    this.args.onSelect?.(next ? n : null);
  };

  onKey = (n: SystemMapNode, e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.choose(n);
    }
  };

  @cached private get byId() {
    return new Map(this.L.placed.map((p) => [p.node.id, p]));
  }

  @cached get bars(): Bar[] {
    const out: Bar[] = [];
    (this.args.links ?? []).forEach((link, i) => {
      const A = this.byId.get(link.from);
      const B = this.byId.get(link.to);
      if (!A || !B) return;
      const ends = [A.status, B.status];
      const state: BarState =
        link.status === 'fail' || ends.includes('fail')
          ? 'severed'
          : link.status === 'offline' || ends.includes('offline')
            ? 'offline'
            : link.status === 'warn'
              ? 'warn'
              : 'ok';
      out.push({
        key: `${link.from}>${link.to}#${i}`,
        link,
        state,
        hw: this.L.bar * (link.weight ?? (A.core || B.core ? 3 : 2)),
        full: { a: { x: A.x, y: A.y }, b: { x: B.x, y: B.y } },
        vis: { a: exitPoint(A, B), b: exitPoint(B, A) },
        phase: hash(`${link.from}>${link.to}`) % (PACKET_STEPS + 4),
      });
    });
    return out;
  }

  get frames() {
    return this.L.frames.map((f) => {
      const c = 10;
      const pts = [
        [f.x, f.y],
        [f.x + f.w - c, f.y],
        [f.x + f.w, f.y + c],
        [f.x + f.w, f.y + f.h],
        [f.x + c, f.y + f.h],
        [f.x, f.y + f.h - c],
      ]
        .map(([x, y]) => `${hex(x!)},${hex(y!)}`)
        .join(' ');
      return {
        id: f.id,
        points: pts,
        label: f.label,
        lx: hex(f.right ? f.x + f.w - 2 : f.x + 2),
        ly: hex(f.y - 5),
        anchor: f.right ? 'end' : 'start',
      };
    });
  }

  get barShapes(): BarShape[] {
    const L = this.L;
    return this.bars.map((bar) => {
      const { vis, full, hw } = bar;
      if (bar.state === 'offline')
        return {
          key: bar.key,
          trace: true,
          severed: false,
          x1: hex(vis.a.x),
          y1: hex(vis.a.y),
          x2: hex(vis.b.x),
          y2: hex(vis.b.y),
        };
      if (bar.state === 'severed') {
        const len = Math.hypot(vis.b.x - vis.a.x, vis.b.y - vis.a.y);
        const gap =
          Math.min(
            Math.max(18, len * (L.kind === 'triad' ? 0.46 : 0.3)),
            Math.max(6, len - 10),
          ) / Math.max(len, 1);
        const g0 = lerp(vis, 0.5 - gap / 2);
        const g1 = lerp(vis, 0.5 + gap / 2);
        // the far stub drops off its line a little: snapped, not just recoloured
        const dx = vis.b.x - vis.a.x;
        const dy = vis.b.y - vis.a.y;
        const off = Math.min(3, hw * 0.5) / Math.max(len, 1);
        const shift = { x: -dy * off, y: dx * off };
        const s = hw * 1.4;
        return {
          key: bar.key,
          trace: false,
          severed: true,
          near: barPoints(full.a, g0, hw, 0, s),
          far: barPoints(
            { x: g1.x + shift.x, y: g1.y + shift.y },
            { x: full.b.x + shift.x, y: full.b.y + shift.y },
            hw,
            s,
            0,
          ),
        };
      }
      return {
        key: bar.key,
        trace: false,
        severed: false,
        state: bar.state,
        points: barPoints(full.a, full.b, hw),
      };
    });
  }

  /** a stepped scan along each live bar, from → to */
  get packets() {
    if (!this.live) return [];
    const out: {
      key: string;
      state: BarState;
      x: string;
      y: string;
      size: string;
    }[] = [];
    for (const bar of this.bars) {
      if (bar.state !== 'ok' && bar.state !== 'warn') continue;
      const cycle = PACKET_STEPS + 4;
      const step = Math.floor(this.clock / 2) + bar.phase;
      const pos = step % cycle;
      if (pos >= PACKET_STEPS) continue;
      if (bar.state === 'warn' && Math.floor(step / cycle) % 2 === 1) continue;
      const p = lerp(bar.vis, (pos + 1) / (PACKET_STEPS + 1));
      const s = bar.hw * 1.1;
      out.push({
        key: `p-${bar.key}`,
        state: bar.state,
        x: hex(p.x - s / 2),
        y: hex(p.y - s / 2),
        size: hex(s),
      });
    }
    return out;
  }

  get linkLabels() {
    return this.bars
      .filter((b) => b.link.label)
      .map((bar) => {
        const m = lerp(bar.vis, 0.5);
        const fs = 9;
        const text = bar.link.label!;
        const w = text.length * fs * 0.62 + 8;
        return {
          key: `l-${bar.key}`,
          state: bar.state,
          text,
          rx: hex(m.x - w / 2),
          ry: hex(m.y - 7),
          rw: hex(w),
          tx: hex(m.x),
          ty: hex(m.y + 3.2),
          style: css({ '--fs': fs }),
        };
      });
  }

  get slabs(): Slab[] {
    const L = this.L;
    this.watchStatus();
    const clock = this.clock;
    const compact = this.compact;
    return L.placed.map((p: Placed) => {
      const n = p.node;
      const fl = this.flicker[n.id];
      const age = fl ? clock - fl.at : Infinity;
      const flickering =
        this.live && fl && age >= 0 && age < FLICKER_STEPS && age % 2 === 0;
      const shown: SystemMapStatus = flickering ? fl.from : p.status;
      const name = nameOf(n);
      const base = {
        id: n.id,
        node: n,
        selected: this.sel === n.id,
        status: shown,
        kind: n.kind,
        aria: `${name}, ${STATUS_WORD[p.status].toLowerCase()}${
          n.verdict ? `, ${VERDICT_EN[n.verdict].toLowerCase()}` : ''
        }${n.value ? `, ${n.value}` : ''}`,
      };
      if (p.core) {
        return {
          ...base,
          core: true,
          blocks: [],
          rx: hex(p.x - p.w / 2),
          ry: hex(p.y - p.h / 2),
          rw: hex(p.w),
          rh: hex(p.h),
          tx: hex(p.x),
          ty: hex(p.y + p.fs * 0.36),
          text: fit(name, p.w - 14, p.fs, 0.56),
          style: css({ '--fs': p.fs }),
        };
      }
      const big = L.kind === 'triad';
      const hasValue = !!n.value && p.h >= p.fs * 2.3;
      const ly = hasValue ? p.y - p.fs * 0.12 : p.y + p.fs * 0.36;
      const vfs = big ? 12 : Math.max(8.5, p.fs * 0.74);
      // the label sits off any cut corner so it reads centred in the solid part
      const lift =
        big && p.cuts.length === 1
          ? p.cuts[0]!.startsWith('t')
            ? p.h * 0.1
            : -p.h * 0.1
          : 0;
      const blocks =
        p.status === 'fail' && big
          ? Array.from({ length: 9 }, (_, i) => {
              const h = hash(`${n.id}/${i}`);
              const bw = 9 + (h % 4) * 6;
              return {
                x: hex(p.x - p.w / 2 + (((h >>> 3) % 1000) / 1000) * (p.w - bw)),
                // in the bands above and below the label, never across it
                y: hex(
                  i % 2 === 0
                    ? p.y - p.h / 2 + 6 + (((h >>> 13) % 1000) / 1000) * (p.h * 0.22)
                    : p.y + p.h * 0.24 + (((h >>> 13) % 1000) / 1000) * (p.h * 0.2),
                ),
                w: hex(bw),
                h: '7',
              };
            })
          : [];
      const plateW = compact ? 26 : 30;
      const plateH = compact ? 50 : 66;
      const plateFs = compact ? 16 : 20;
      const plateX =
        p.verdictSide === 'right'
          ? p.x + p.w / 2 + 8
          : p.x - p.w / 2 - 8 - plateW;
      const plateY = p.y - p.h / 2;
      const [ja, jb] = n.verdict ? Array.from(VERDICT_JP[n.verdict]) : [];
      return {
        ...base,
        core: false,
        points: slabPoints(p),
        blocks,
        tx: hex(p.x),
        ty: hex(ly + lift),
        text: fit(name, p.w - 12, p.fs),
        style: css({ '--fs': p.fs }),
        value: hasValue
          ? {
              y: hex(ly + lift + vfs * 1.35),
              text: fit(n.value ?? '', p.w - 12, vfs, 0.55),
              style: css({ '--fs': vfs }),
            }
          : undefined,
        plate:
          n.verdict && big && p.verdictSide
            ? {
                verdict: n.verdict as SystemMapVerdict,
                x: hex(plateX),
                y: hex(plateY),
                w: String(plateW),
                h: String(plateH),
                cx: hex(plateX + plateW / 2),
                y1: hex(plateY + plateH * 0.42),
                y2: hex(plateY + plateH * 0.42 + plateFs * 1.08),
                a: ja,
                b: jb,
                style: css({ '--fs': plateFs }),
              }
            : undefined,
        mark:
          n.verdict && !big
            ? {
                verdict: n.verdict as SystemMapVerdict,
                x: hex(p.x + p.w / 2 - 3),
                y: hex(p.y - p.h / 2 - 3),
                text: VERDICT_JP[n.verdict],
                style: css({ '--fs': 10 }),
              }
            : undefined,
      };
    });
  }

  get selNode() {
    const sel = this.sel;
    return sel ? this.args.nodes.find((n) => n.id === sel) : undefined;
  }

  get fileLines() {
    const L = this.L;
    const sel = this.selNode;
    const plate = this.args.plate;
    const lines: { k: string; text: string; strong?: boolean }[] = [];
    if (sel) {
      lines.push({ k: 'n', text: `NODE : ${nameOf(sel)}`, strong: true });
      if (sel.kind) lines.push({ k: 'k', text: `KIND : ${sel.kind.toUpperCase()}` });
      lines.push({ k: 's', text: `STATUS : ${STATUS_WORD[sel.status ?? 'ok']}` });
      if (sel.verdict)
        lines.push({ k: 'v', text: `VERDICT : ${VERDICT_EN[sel.verdict]}` });
      if (sel.value) lines.push({ k: 'val', text: `VALUE : ${sel.value}` });
      (sel.meta ?? []).forEach((m, i) => lines.push({ k: `m${i}`, text: m }));
    } else {
      if (plate?.code)
        lines.push({ k: 'c', text: `CODE : ${plate.code}`, strong: true });
      (plate?.lines ?? []).forEach((m, i) => lines.push({ k: `l${i}`, text: m }));
    }
    return lines.slice(0, L.file.max + 1).map((l, i) => {
      const fs = i === 0 ? L.file.fs * 1.45 : L.file.fs;
      return {
        k: l.k,
        strong: l.strong ?? false,
        x: hex(L.file.x),
        y: hex(L.file.y + (i === 0 ? 0 : L.file.fs * 0.5 + i * L.file.fs * 1.22)),
        text: fit(l.text, L.file.width, fs, 0.55),
        style: css({ '--fs': fs }),
      };
    });
  }

  get title() {
    const plate = this.args.plate;
    if (!plate?.title) return undefined;
    const t = this.L.title;
    const compact = this.compact;
    const result = plate.result;
    let chip;
    if (result) {
      const fs = compact ? 12 : 13;
      const w = Math.max(56, result.label.length * fs * 0.78 + 16);
      const h = fs * 1.9;
      const y = t.y + (compact ? 12 : 16);
      chip = {
        tone: result.tone ?? 'ok',
        x: hex(t.x - w),
        y: hex(y),
        w: hex(w),
        h: hex(h),
        tx: hex(t.x - w / 2),
        ty: hex(y + h * 0.68),
        text: result.label,
        style: css({ '--fs': fs }),
      };
    }
    return {
      x: hex(t.x),
      y: hex(t.y),
      text: plate.title,
      style: css({ '--fs': t.fs }),
      chip,
    };
  }

  get viewBox() {
    const { x, y, w, h } = this.L.vb;
    return `${f1(x)} ${f1(y)} ${f1(w)} ${f1(h)}`;
  }

  get svgStyle() {
    return htmlSafe(
      `min-width: ${Math.round(this.L.vb.w * (this.args.minScale ?? 0.62))}px`,
    );
  }

  get label() {
    return (
      this.args.ariaLabel ??
      (this.args.plate?.title
        ? `System map ${this.args.plate.title}`
        : `System map, ${this.args.nodes.length} nodes`)
    );
  }

  <template>
    <div
      class="eu-sysmap"
      data-layout={{this.L.kind}}
      data-compact={{if this.compact ""}}
      {{this.motion this.live}}
      ...attributes
    >
      <svg
        class="eu-sysmap-svg"
        viewBox={{this.viewBox}}
        role="group"
        aria-label={{this.label}}
        style={{this.svgStyle}}
      >
        {{#each this.frames as |f|}}
          <g class="eu-sm-group">
            <polygon class="eu-sm-group-frame" points={{f.points}} />
            <text
              class="eu-sm-group-label"
              x={{f.lx}}
              y={{f.ly}}
              text-anchor={{f.anchor}}
            >{{f.label}}</text>
          </g>
        {{/each}}

        {{#each this.barShapes as |b|}}
          {{#if b.trace}}
            <line
              class="eu-sm-trace"
              x1={{b.x1}}
              y1={{b.y1}}
              x2={{b.x2}}
              y2={{b.y2}}
            />
          {{else if b.severed}}
            <g class="eu-sm-bar" data-state="severed">
              <polygon points={{b.near}} />
              <polygon points={{b.far}} />
            </g>
          {{else}}
            <polygon
              class="eu-sm-bar"
              data-state={{b.state}}
              points={{b.points}}
            />
          {{/if}}
        {{/each}}

        {{#each this.packets as |p|}}
          <rect
            class="eu-sm-packet"
            data-state={{p.state}}
            x={{p.x}}
            y={{p.y}}
            width={{p.size}}
            height={{p.size}}
          />
        {{/each}}

        {{#each this.linkLabels as |l|}}
          <g class="eu-sm-link-label" data-state={{l.state}}>
            <rect x={{l.rx}} y={{l.ry}} width={{l.rw}} height="14" />
            <text
              x={{l.tx}}
              y={{l.ty}}
              text-anchor="middle"
              style={{l.style}}
            >{{l.text}}</text>
          </g>
        {{/each}}

        {{#each this.slabs key="id" as |s|}}
          {{#if s.core}}
            {{! template-lint-disable no-invalid-interactive }}
            <g
              class="eu-sm-core"
              data-status={{s.status}}
              data-selected={{if s.selected ""}}
              role="button"
              tabindex="0"
              aria-pressed={{if s.selected "true" "false"}}
              aria-label={{s.aria}}
              {{on "click" (fn this.choose s.node)}}
              {{on "keydown" (fn this.onKey s.node)}}
            >
              <rect
                class="eu-sm-core-shape"
                x={{s.rx}}
                y={{s.ry}}
                width={{s.rw}}
                height={{s.rh}}
              />
              <text
                class="eu-sm-core-label"
                x={{s.tx}}
                y={{s.ty}}
                text-anchor="middle"
                style={{s.style}}
              >{{s.text}}</text>
            </g>
          {{else}}
            <g
              class="eu-sm-slab"
              data-status={{s.status}}
              data-kind={{s.kind}}
              data-selected={{if s.selected ""}}
              role="button"
              tabindex="0"
              aria-pressed={{if s.selected "true" "false"}}
              aria-label={{s.aria}}
              {{on "click" (fn this.choose s.node)}}
              {{on "keydown" (fn this.onKey s.node)}}
            >
              <polygon class="eu-sm-slab-shape" points={{s.points}} />
              {{#if s.blocks.length}}
                <g class="eu-sm-breach" aria-hidden="true">
                  {{#each s.blocks as |b|}}
                    <rect x={{b.x}} y={{b.y}} width={{b.w}} height={{b.h}} />
                  {{/each}}
                </g>
              {{/if}}
              <text
                class="eu-sm-slab-label"
                x={{s.tx}}
                y={{s.ty}}
                text-anchor="middle"
                style={{s.style}}
              >{{s.text}}</text>
              {{#if s.value}}
                <text
                  class="eu-sm-slab-value"
                  x={{s.tx}}
                  y={{s.value.y}}
                  text-anchor="middle"
                  style={{s.value.style}}
                >{{s.value.text}}</text>
              {{/if}}
              {{#if s.plate}}
                <g
                  class="eu-sm-verdict"
                  data-verdict={{s.plate.verdict}}
                  aria-hidden="true"
                >
                  <rect
                    x={{s.plate.x}}
                    y={{s.plate.y}}
                    width={{s.plate.w}}
                    height={{s.plate.h}}
                  />
                  <text
                    x={{s.plate.cx}}
                    y={{s.plate.y1}}
                    text-anchor="middle"
                    style={{s.plate.style}}
                  >{{s.plate.a}}</text>
                  <text
                    x={{s.plate.cx}}
                    y={{s.plate.y2}}
                    text-anchor="middle"
                    style={{s.plate.style}}
                  >{{s.plate.b}}</text>
                </g>
              {{/if}}
              {{#if s.mark}}
                <text
                  class="eu-sm-verdict-mark"
                  data-verdict={{s.mark.verdict}}
                  x={{s.mark.x}}
                  y={{s.mark.y}}
                  text-anchor="end"
                  style={{s.mark.style}}
                >{{s.mark.text}}</text>
              {{/if}}
            </g>
          {{/if}}
        {{/each}}

        <g class="eu-sm-file" data-selected={{if this.selNode ""}}>
          {{#each this.fileLines key="k" as |l|}}
            <text
              x={{l.x}}
              y={{l.y}}
              data-strong={{if l.strong ""}}
              style={{l.style}}
            >{{l.text}}</text>
          {{/each}}
        </g>

        {{#if this.title}}
          <g class="eu-sm-title">
            <text
              class="eu-sm-title-jp"
              x={{this.title.x}}
              y={{this.title.y}}
              text-anchor="end"
              style={{this.title.style}}
            >{{this.title.text}}</text>
            {{#if this.title.chip}}
              <g class="eu-sm-result" data-tone={{this.title.chip.tone}}>
                <rect
                  x={{this.title.chip.x}}
                  y={{this.title.chip.y}}
                  width={{this.title.chip.w}}
                  height={{this.title.chip.h}}
                />
                <text
                  x={{this.title.chip.tx}}
                  y={{this.title.chip.ty}}
                  text-anchor="middle"
                  style={{this.title.chip.style}}
                >{{this.title.chip.text}}</text>
              </g>
            {{/if}}
          </g>
        {{/if}}
      </svg>
    </div>
  </template>
}
