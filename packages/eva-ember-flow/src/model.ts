/**
 * Logic Flow data model, geometry and seeded listing.
 * Ported from reference/evangelion-react/flow.tsx; the rules and numbers are
 * the reference's.
 */

export type EvaFlowCellState = "ok" | "breach";

export interface EvaFlowCell {
  /** Unique across the whole graph: it names the cell's handles and its breach state. */
  id: string;
  /** Mnemonic printed beside the cell. Edges leaving the right side start at the label's end. */
  label?: string;
  /** Fixed state. */
  state?: EvaFlowCellState;
}

export interface EvaFlowTag {
  /** Cell index the boxed tag sits against. */
  at: number;
  label: string;
}

export interface EvaFlowStackNode {
  id: string;
  type: "stack";
  position: { x: number; y: number };
  /** Slab name under the stack ("SYNCsys"). */
  name?: string;
  namePosition?: "top" | "bottom";
  /** "lg" is the big main stack: taller cells and a wider column. */
  size?: "md" | "lg";
  /** Boxed address tags in the gutter (A-4, B-4 …). */
  tags?: EvaFlowTag[];
  cells: EvaFlowCell[];
  /** A huge vertical word under the stack (MAIN) with a few lines of tiny text. */
  banner?: { text: string; sub?: string[] };
  gutterWidth?: number;
  cellWidth?: number;
}

export interface EvaFlowListingSection {
  /** Line index the section label sits on. */
  at: number;
  label: string;
  /** Short mnemonic rows under the label, one per line. */
  rows?: string[];
}

export interface EvaFlowListingNode {
  id: string;
  type: "listing";
  position: { x: number; y: number };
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

export type EvaFlowNodeSpec = EvaFlowStackNode | EvaFlowListingNode;

export interface EvaFlowLink {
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

export interface EvaFlowGraph {
  nodes: EvaFlowNodeSpec[];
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
