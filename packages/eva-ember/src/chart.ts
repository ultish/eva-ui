// Geometry and types shared by the area, bar and line charts.
import { htmlSafe } from '@ember/template';
import { modifier } from 'ember-modifier';

/** A series colour, resolved by the theme. */
export type ChartTone = 'amber' | 'red' | 'blue' | 'mint' | 'grey';
/** How points are joined: smooth (never overshoots), straight or stepped. */
export type ChartCurve = 'natural' | 'linear' | 'step';

/** Series colours come from tones, so each theme keeps to its own palette. */
export interface ChartSeries {
  /** The field of each row that holds this series’ values. */
  key: string;
  /** Name in the legend and tooltip. */
  label: string;
  /**
   * Colour of the series or readout value.
   * @default the next of the chart’s own tones
   */
  tone?: ChartTone;
}

/** One row: the x field and a number per series key. A missing or non-numeric value draws as 0. */
export type ChartDatum = Record<string, number | string>;

/** A button that narrows the chart to the newest rows: `@ranges` of `EvaAreaChart` and `EvaBarChart`. `EvaLineChart` takes none. */
export interface ChartRange {
  /** Text on the button. */
  label: string;
  /** How many rows from the end to keep. */
  points: number;
}

/** A readout in the card head. */
export interface ChartStatus {
  /** What is read, e.g. "SOURCE". */
  label: string;
  /** Its value, already formatted. */
  value: string;
  /**
   * Colour of the series or readout value.
   * @default 'amber'
   */
  tone?: 'amber' | 'red' | 'mint';
}

export type Point = [number, number];

export const toneOf = (
  series: ChartSeries,
  index: number,
  tones: ChartTone[],
): ChartTone => series.tone ?? tones[index % tones.length]!;

export const valuesOf = (rows: ChartDatum[], series: ChartSeries[]) =>
  rows.map((row) => series.map((s) => Number(row[s.key]) || 0));

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export const px = (value: number) => `${value}px`;

/** A style attribute from numbers we computed ourselves. */
export const style = (declarations: string) => htmlSafe(declarations);

const fixed = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;

// monotone cubic (Fritsch-Carlson): smooth, never overshoots the data
function monotonePath(p: Point[]): string {
  const n = p.length;
  if (n < 2) return '';
  if (n === 2) return `M${p[0]![0]},${p[0]![1]}L${p[1]![0]},${p[1]![1]}`;
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(p[i + 1]![0] - p[i]![0]);
    m.push((p[i + 1]![1] - p[i]![1]) / (dx[i] || 1));
  }
  const t: number[] = [m[0]!];
  for (let i = 1; i < n - 1; i++) {
    t.push(m[i - 1]! * m[i]! <= 0 ? 0 : (m[i - 1]! + m[i]!) / 2);
  }
  t.push(m[n - 2]!);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i]! / m[i]!;
    const b = t[i + 1]! / m[i]!;
    const h = a * a + b * b;
    if (h > 9) {
      const k = 3 / Math.sqrt(h);
      t[i] = k * a * m[i]!;
      t[i + 1] = k * b * m[i]!;
    }
  }
  let d = `M${fixed(p[0]!)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i]! / 3;
    const [from, to] = [p[i]!, p[i + 1]!];
    d += `C${fixed([from[0] + h, from[1] + t[i]! * h])} ${fixed([to[0] - h, to[1] - t[i + 1]! * h])} ${fixed(to)}`;
  }
  return d;
}

export function linePath(p: Point[], curve: ChartCurve): string {
  if (!p.length) return '';
  if (curve === 'natural') return monotonePath(p);
  if (curve === 'step') {
    let d = `M${fixed(p[0]!)}`;
    for (let i = 1; i < p.length; i++) {
      const mx = (p[i - 1]![0] + p[i]![0]) / 2;
      d += `H${mx.toFixed(1)}V${p[i]![1].toFixed(1)}`;
    }
    return d + `H${p[p.length - 1]![0].toFixed(1)}`;
  }
  return p.map((q, i) => `${i ? 'L' : 'M'}${fixed(q)}`).join('');
}

/** The area between an upper line and a lower line, both left to right. */
export function bandPath(
  top: Point[],
  base: Point[],
  curve: ChartCurve,
): string {
  const back = linePath([...base].reverse(), curve).replace(/^M/, 'L');
  return `${linePath(top, curve)}${back}Z`;
}

export const niceMax = (v: number) => {
  if (v <= 0) return 1;
  const e = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
};

export const nearest = (xs: number[], x: number) =>
  xs.reduce(
    (best, gx, i) => (Math.abs(gx - x) < Math.abs(xs[best]! - x) ? i : best),
    0,
  );

/** The pointer's x in the SVG's own pixels, also inside a scaled page. */
export const pointerX = (event: PointerEvent) => {
  const svg = event.currentTarget as SVGSVGElement;
  const box = svg.getBoundingClientRect();
  return ((event.clientX - box.left) * svg.width.baseVal.value) / box.width;
};

/** Reports the plot's width, so the SVG is drawn at its real size. */
export const plotWidth = modifier(
  (element: Element, [report]: [(width: number) => void]) => {
    const observer = new ResizeObserver(([entry]) =>
      report(Math.max(240, Math.round(entry!.contentRect.width))),
    );
    observer.observe(element);
    return () => observer.disconnect();
  },
);
