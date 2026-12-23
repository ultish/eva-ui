/**
 * Logic Flow data model, geometry and seeded listing.
 * Ported from reference/evangelion-react/flow.tsx; the rules and numbers are
 * the reference's.
 */

/** Whether a cell or listing is whole (`ok`, mint) or broken into (`breach`, red). */
export type EvaFlowCellState = "ok" | "breach";

/** One cell of a stack. */
export interface EvaFlowCell {
  /** Unique across the whole graph: it names the cell's handles and its breach state. */
  id: string;
  /** Mnemonic printed beside the cell. Edges leaving the right side start at the label's end. */
  label?: string;
  /** Fixed state. */
  state?: EvaFlowCellState;
}

/** A boxed address tag beside a stack. */
export interface EvaFlowTag {
  /** Cell index the boxed tag sits against. */
  at: number;
  /** Text, such as A-4. */
  label: string;
}

/** A column of cells. */
export interface EvaFlowStackNode {
  /** Unique among nodes. */
  id: string;
  /** Marks a stack. */
  type: "stack";
  /** Top left corner in graph units. */
  position: { x: number; y: number };
  /** Slab name under the stack ("SYNCsys"). */
  name?: string;
  /** Default `bottom`. */
  namePosition?: "top" | "bottom";
  /** "lg" is the big main stack: taller cells and a wider column. */
  size?: "md" | "lg";
  /** Boxed address tags in the gutter (A-4, B-4 …). */
  tags?: EvaFlowTag[];
  /** Top to bottom. */
  cells: EvaFlowCell[];
  /** A huge vertical word under the stack (MAIN) with a few lines of tiny text. */
  banner?: { text: string; sub?: string[] };
  /** Width of the tag column. */
  gutterWidth?: number;
  /** Width of the cells. */
  cellWidth?: number;
}

/** A label beside a listing. */
export interface EvaFlowListingSection {
  /** Line index the section label sits on. */
  at: number;
  /** Underlined label. */
  label: string;
  /** Short mnemonic rows under the label, one per line. */
  rows?: string[];
}

/** A box of generated assembly listing. */
export interface EvaFlowListingNode {
  /** Unique among nodes. */
  id: string;
  /** Marks a listing. */
  type: "listing";
  /** Top left corner in graph units. */
  position: { x: number; y: number };
  /** Text on the box. */
  title?: string;
  /** Number of listing lines. Default 64. */
  lines?: number;
  /** Seed for the generated listing. */
  seed?: number;
  /** Width of the box. Default 220. */
  width?: number;
  /** Underlined section labels and their rows, to the left of the box. */
  sections?: EvaFlowListingSection[];
  /** Width of the column to the left of the box. 0 hides it. Default 96. */
  sideWidth?: number;
  /** Connection points on the box's left edge, at a line index. Ids share the cell namespace. */
  ports?: { id: string; at: number }[];
  /** "breach" pins the whole listing red, like the second panel on the show's screen. */
  state?: EvaFlowCellState;
}

/** Any node. */
export type EvaFlowNodeSpec = EvaFlowStackNode | EvaFlowListingNode;

/** A line between two cells or ports. */
export interface EvaFlowLink {
  /** Unique among links. */
  id: string;
  /** "nodeId.cellId" */
  from: string;
  /** "nodeId.cellId" (or "nodeId.portId" for a listing) */
  to: string;
  /** Which side of the source cell the line leaves from. Default "right". */
  fromSide?: "left" | "right";
  /** Which side of the target cell it lands on. Default "left". */
  toSide?: "left" | "right";
  /** Two parallel lines. */
  double?: boolean;
  /** 1 hairline, 2 trace, 3 trunk. Default 1. */
  weight?: 1 | 2 | 3;
}

/** The whole graph. Pass a new object to reset what the user changed. */
export interface EvaFlowGraph {
  /** Stacks and listings. */
  nodes: EvaFlowNodeSpec[];
  /** Lines between them. */
  links: EvaFlowLink[];
}

// Geometry (identical in every theme)

export const GEOMETRY = {
  md: { pitch: 16, gap: 3, gutter: 34, cell: 70 },
  lg: { pitch: 19, gap: 3.5, gutter: 36, cell: 82 },
} as const;

export const LISTING_LINE = 10;


/** mulberry32: small, fast, deterministic. */
function evaFlowRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


const OPS = [
  "mov.l", "mov.w", "ldq", "stq", "add", "sub", "cmp/eq", "cmp/hs", "bf", "bt", "jsr", "rts", "lds",
  "sts.l", "shll2", "and", "or", "xor", "tst", "nop", "bra", "mova", "extu.b", "dt", "trapa",
];
const REGS = ["r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r12", "r14", "r15", "pr", "gbr", "mach"];
const SYMS = [
  "kq_vect", "dmactl", "sync_tab", "rdbuf", "irq_mask", "kst_hdr", "lp_cnt", "vbr_base", "frm_ofs",
  "kio_req", "sem_wait", "blk_tbl", "trc_ptr", "cfg_word", "page_lo",
];

function listingLine(rng: () => number): string {
  const r = rng();
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rng() * xs.length)]!;
  if (r < 0.08) return "";
  if (r < 0.16) return `${pick(SYMS)}:`;
  if (r < 0.26) return `  .data.l ${pick(SYMS)}, ${Math.floor(rng() * 0xffff).toString(16).padStart(4, "0")}`;
  if (r < 0.34) return `  ; ${pick(SYMS)} ${pick(["chk", "save", "init", "wait", "flush"])} ${Math.floor(rng() * 99)}`;
  const op = pick(OPS);
  const a = rng() < 0.3 ? `#${Math.floor(rng() * 64)}` : rng() < 0.5 ? `@(${Math.floor(rng() * 32) * 4},${pick(REGS)})` : pick(REGS);
  const b = rng() < 0.15 ? `${pick(SYMS)}` : pick(REGS);
  const tail = rng() < 0.22 ? `   ${pick(SYMS)}` : "";
  return `  ${op.padEnd(7, " ")}${a},${b}${tail}`;
}

export function makeListing(seed: number, count: number): string[] {
  const rng = evaFlowRng(seed);
  return Array.from({ length: count }, () => listingLine(rng));
}


export function splitRef(ref: string): [string, string] {
  const i = ref.indexOf(".");
  return i < 0 ? [ref, ref] : [ref.slice(0, i), ref.slice(i + 1)];
}


function column(prefix: string, labels: string[]): EvaFlowCell[] {
  return labels.map((label, i) => ({ id: `${prefix}${i}`, label: label || undefined }));
}

/** The graph from the show, ready to pass as `@graph`. */
export const EVA_FLOW_SAMPLE: EvaFlowGraph = {
  nodes: [
    {
      id: "main",
      type: "stack",
      size: "lg",
      position: { x: -60, y: -40 },
      tags: [
        { at: 0, label: "A-4" },
        { at: 6, label: "B-4" },
        { at: 15, label: "C-4" },
        { at: 17, label: "D-4" },
        { at: 19, label: "E-4" },
      ],
      cells: column("m", [
        "pushq", "pushq 2", "", "clrw 0", "rdblk", "", "", "", "",
        "fetch 1", "pushq", "mskint", "lpcnt 3", "", "", "",
        "shfl", "trap 2", "", "", "ptr, q", "movq", "kbrk",
      ]),
      banner: { text: "MAIN", sub: ["kmain", "rv 4", "op 1.3", "k4 sys"] },
    },
    {
      id: "dma",
      type: "stack",
      position: { x: 236, y: -34 },
      name: "DMAsys",
      namePosition: "top",
      tags: [
        { at: 0, label: "A-2" },
        { at: 3, label: "B-2" },
        { at: 13, label: "D-2" },
        { at: 15, label: "E-2" },
      ],
      cells: column("d", [
        "ldwrd", "bkslot", "", "rdwr word", "bkslot", "dmaxfr", "hndler", "data", "close", "",
        "", "stbyte", "header", "", "xchg word", "dmapr",
      ]),
    },
    {
      id: "sync",
      type: "stack",
      position: { x: 172, y: 300 },
      name: "SYNCsys",
      gutterWidth: 40,
      cellWidth: 60,
      tags: [
        { at: 0, label: "A-3" },
        { at: 6, label: "B-3" },
        { at: 9, label: "C-3" },
      ],
      cells: column("s", [
        "popq", "popl", "popdq", "", "wrblk", "flags", "wrt-xchg", "ofs write", "wrtfl", "",
        "", "flags", "end of blk", "", "", "pushq", "write", "jcnt_2", "popcs", "",
        "", "jzerr09", "rts", "wrt close", "flags", "close", "",
      ]),
    },
    {
      id: "kr",
      type: "stack",
      position: { x: 448, y: 150 },
      name: "KRsys",
      tags: [
        { at: 0, label: "A-1" },
        { at: 6, label: "B-1" },
        { at: 7, label: "C-1" },
        { at: 10, label: "D-1" },
        { at: 12, label: "E-1" },
      ],
      cells: column("k", [
        "cmpwrd", "", "", "movl ofs", "fetch time", "", "", "", "", "loadq",
        "movxa", "ldxw", "movkey", "movbmp", "int2b", "close 1", "close 2", "movkey", "movb 1",
        "int2b", "close 1", "cmpwrd", "restore", "divq 2",
      ]),
    },
    {
      id: "qprog",
      type: "listing",
      position: { x: 650, y: 40 },
      title: "Q-prog",
      lines: 70,
      seed: 23,
      width: 222,
      sideWidth: 120,
      sections: [
        { at: 0, label: "regbl_0a", rows: ["jzpara_k_c", "rmbal. 'c'", "jzpara_wsp", "", "jzerr_11", "lochl. 1:", "rmbal. 'q'"] },
        { at: 10, label: "intsrv_ii", rows: ["rmbal. 'p'", "jzpara_rs", "lochl", "rmbal. 'f'", "", "", "lochl", "rmbal. 's'"] },
        { at: 20, label: "dmatx_pts", rows: ["lochl", "lochl", "rmbal. 'k'", "jzpara_rs", "lochl", "", "", "jzpara_rs", "rmbal. 't'", "jzpara_1", "'n'", "w_s"] },
        { at: 39, label: "vectr_1", rows: ["rmbal. 'r'", "jzpara_i", "", "jzpara_tag", "", "", "jzerr_01", "callrd_spare", "callget_ntw"] },
      ],
      ports: [
        { id: "q0", at: 9 },
        { id: "q1", at: 10 },
        { id: "q2", at: 37 },
      ],
    },
    {
      id: "trace",
      type: "listing",
      position: { x: 990, y: -60 },
      lines: 96,
      seed: 91,
      width: 250,
      sideWidth: 0,
      state: "breach",
    },
  ],
  links: [
    { id: "main-dma-a", from: "main.m2", to: "dma.d1", weight: 1 },
    { id: "main-dma-b", from: "main.m1", to: "dma.d14", weight: 1 },
    { id: "main-sync", from: "main.m20", to: "sync.s0", weight: 1 },
    { id: "dma-kr", from: "dma.d8", to: "kr.k1", weight: 1 },
    { id: "sync-kr", from: "sync.s2", to: "kr.k10", weight: 1 },
    { id: "kr-q-a", from: "kr.k0", to: "qprog.q0", double: true, weight: 2 },
    { id: "kr-q-b", from: "kr.k4", to: "qprog.q2", weight: 3 },
  ],
};

/** Frames the sample like the camera: MAIN and the trace panel are cropped at the edges. */
export const EVA_FLOW_SAMPLE_FIT = {
  padding: 0.03,
  nodes: [{ id: "dma" }, { id: "sync" }, { id: "kr" }, { id: "qprog" }],
};

/** How a spread runs. */
export interface EvaFlowIntrusionOptions {
  /** Seed for the spread. Same seed + graph = same sequence. Default 4. */
  seed?: number;
  /** Where it starts: a node id (the whole stack floods first) or a cell id. */
  origin?: string;
  /** Node ids the spread never enters (the main stack holds in the clip). */
  protect?: string[];
  /** Milliseconds between flips inside an infected node (a cascade outward
   *  from each entry point). Default 66, two frames at 30 fps. */
  interval?: number;
  /** Fraction of reachable cells that fall before it stops. Default 0.9. */
  extent?: number;
}

/** How long a packet takes to cross a link, 150 to 250 ms, fixed per link.
 *  The plan and the edge both use it, so a cell flips as its packet lands. */
export function evaFlowLinkTravel(from: string, to: string) {
  let h = 2166136261;
  for (const ch of `${from}>${to}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return 150 + ((h >>> 0) % 101);
}

/** The plan: an ordered list of flips (several cells may flip on one tick),
 *  the wait before each, and each tick's time from the start. A node falls
 *  in a cascade outward from wherever it was hit; a fallen cell launches a
 *  packet down each of its links, and the cell at the other end falls when
 *  the packet lands. */
export function planEvaFlowIntrusion(graph: EvaFlowGraph, opts: EvaFlowIntrusionOptions = {}) {
  const rng = evaFlowRng(opts.seed ?? 4);
  const interval = opts.interval ?? 66;
  const protect = new Set(opts.protect ?? []);
  const owner = new Map<string, string>();
  const order = new Map<string, string[]>(); // node -> its cells, top to bottom
  for (const n of graph.nodes) {
    if (protect.has(n.id)) continue;
    const ids =
      n.type === "stack" ? n.cells.map((c) => c.id) : [...(n.ports ?? [])].sort((p, q) => p.at - q.at).map((p) => p.id);
    ids.forEach((c) => owner.set(c, n.id));
    order.set(n.id, ids);
  }
  const links = new Map<string, { to: string; travel: number }[]>();
  for (const l of graph.links) {
    const a = splitRef(l.from)[1];
    const b = splitRef(l.to)[1];
    const travel = evaFlowLinkTravel(a, b);
    links.set(a, [...(links.get(a) ?? []), { to: b, travel }]);
    links.set(b, [...(links.get(b) ?? []), { to: a, travel }]);
  }
  const all = [...owner.keys()];
  const originNode = opts.origin && !owner.has(opts.origin) ? opts.origin : undefined;
  const start =
    opts.origin && owner.has(opts.origin)
      ? opts.origin
      : (() => {
          const cells = all.filter((c) => owner.get(c) === (originNode ?? owner.get(all[0]!)));
          return cells[Math.floor(rng() * cells.length)] ?? all[0]!;
        })();
  const target = Math.max(1, Math.round(all.length * (opts.extent ?? 0.9)));

  // a small event queue: [time, cell]
  const due = new Map<string, number>();
  const hitAt = new Map<string, number>();
  const cascading = new Set<string>();
  const queue: [number, string][] = [];
  const push = (t: number, c: string) => {
    if (!owner.has(c) || hitAt.has(c)) return;
    if ((due.get(c) ?? Infinity) <= t) return;
    due.set(c, t);
    queue.push([t, c]);
  };
  const lead = Math.round(interval * 0.5);
  push(lead, start);
  while (queue.length && hitAt.size < target) {
    queue.sort((p, q) => p[0] - q[0] || (p[1] < q[1] ? -1 : 1));
    const [t, c] = queue.shift()!;
    if (hitAt.has(c) || due.get(c) !== t) continue;
    hitAt.set(c, t);
    for (const l of links.get(c) ?? []) push(t + l.travel, l.to);
    // the cascade: each tick the node's fallen run grows by two or three cells at each end
    const node = owner.get(c)!;
    if (!cascading.has(node)) {
      cascading.add(node);
      const ids = order.get(node)!;
      let tick = t;
      let lo = ids.indexOf(c);
      let hi = lo;
      while (lo > 0 || hi < ids.length - 1) {
        tick += Math.round(interval * (0.85 + rng() * 0.4));
        const nlo = Math.max(0, lo - 2 - (rng() < 0.5 ? 1 : 0));
        const nhi = Math.min(ids.length - 1, hi + 2 + (rng() < 0.5 ? 1 : 0));
        for (let j = nlo; j < lo; j++) push(tick, ids[j]!);
        for (let j = hi + 1; j <= nhi; j++) push(tick, ids[j]!);
        lo = nlo;
        hi = nhi;
      }
    }
  }
  // group flips that land within the same 16 ms into one tick
  const flips = [...hitAt].sort((p, q) => p[1] - q[1]);
  const steps: string[][] = [];
  const times: number[] = [];
  for (const [c, t] of flips) {
    if (times.length && t - times[times.length - 1]! < 16) steps[steps.length - 1]!.push(c);
    else {
      steps.push([c]);
      times.push(t);
    }
  }
  const delays = times.map((t, i) => t - (i ? times[i - 1]! : 0));
  return { steps, delays, times };
}
