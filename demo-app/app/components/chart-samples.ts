// Sample data of the live chart pages, seeded so every run draws the same.
import type { ChartDatum } from 'eva-ember';

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const two = (n: number) => String(n).padStart(2, '0');

export const AREA_MONTHS: ChartDatum[] = [
  { month: 'JAN', sync: 186, field: 80, load: 42 },
  { month: 'FEB', sync: 305, field: 200, load: 66 },
  { month: 'MAR', sync: 237, field: 120, load: 51 },
  { month: 'APR', sync: 73, field: 190, load: 88 },
  { month: 'MAY', sync: 209, field: 130, load: 57 },
  { month: 'JUN', sync: 214, field: 140, load: 73 },
];

export function areaDays(n = 90, seed = 7): ChartDatum[] {
  const rnd = seeded(seed);
  let internal = 220;
  let external = 160;
  return Array.from({ length: n }, (_, d) => {
    internal = Math.max(
      60,
      internal + (rnd() - 0.48) * 90 + Math.sin(d / 6) * 25,
    );
    external = Math.max(
      40,
      external + (rnd() - 0.5) * 70 + Math.cos(d / 9) * 18,
    );
    return {
      day: `D-${two(n - d)}`,
      internal: Math.round(internal),
      external: Math.round(external),
    };
  });
}

/** Hourly output across a shift, two stacked sources. */
export const BAR_SHIFT: ChartDatum[] = (
  [
    [62, 18],
    [70, 22],
    [58, 30],
    [84, 24],
    [96, 20],
    [74, 26],
    [66, 34],
    [104, 28],
    [88, 30],
    [78, 22],
    [112, 26],
    [98, 34],
    [82, 28],
    [120, 24],
  ] as const
).map(([core, aux], hour) => ({ hour: two(hour), core, aux }));

/** A link trace that climbs, holds high and unsteady, then falls in steps. */
export function lineTrace(n = 64, seed = 4): ChartDatum[] {
  const rnd = seeded(seed);
  return Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1);
    let v: number;
    if (u < 0.28) v = 0.3 + 10.5 * Math.pow(u / 0.28, 2.2);
    else if (u < 0.5) v = 9.2 + rnd() * 2.6;
    else if (u < 0.62) v = 10.6;
    else if (u < 0.72) v = 6.4;
    else if (u < 0.78) v = 6.1;
    else v = 0.6 + rnd() * 1.8 * (u < 0.92 ? 1 : 0.4);
    const ref = 4 + Math.sin(u * 9) * 1.4 + u * 1.5;
    return { t: `T+${two(i)}`, link: +v.toFixed(2), ref: +ref.toFixed(2) };
  });
}

export const LINE_MONTHS: ChartDatum[] = [
  { month: 'JAN', sync: 41, field: 28 },
  { month: 'FEB', sync: 52, field: 34 },
  { month: 'MAR', sync: 47, field: 39 },
  { month: 'APR', sync: 63, field: 36 },
  { month: 'MAY', sync: 58, field: 44 },
  { month: 'JUN', sync: 71, field: 49 },
];
