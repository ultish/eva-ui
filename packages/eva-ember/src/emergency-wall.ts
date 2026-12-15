/*
 * The takeover's wall: a flat-top honeycomb, level and straight on, and the
 * order its tiles ignite in. Columns sit one hexagon apart at 30 degrees, so
 * odd columns drop by half a row. The order comes from a seeded PRNG, so it is
 * the same alarm every time.
 */

/** How the wall fills: scattered clusters, or a sweep from a side or the centre. */
export type EmergencyFrom = 'scatter' | 'right' | 'left' | 'center';

export interface EmergencyTile {
  key: string;
  x: number;
  y: number;
  delay: number;
  hi: number;
  lit: boolean;
}

/** A tile's height over its width, a regular flat-top hexagon. */
const ASPECT = Math.sqrt(3) / 2;
/** Gutter between tiles, as a share of the tile width. */
const GAP = 0.05;
/** Ignition lands on a 40 ms grid. */
const FRAME_MS = 40;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function layoutWall(
  vw: number,
  vh: number,
  seed: number,
  from: EmergencyFrom,
  ignite: number,
): { size: number; tiles: EmergencyTile[] } {
  // about ten columns and six rows on 1600x900
  const size = Math.max(96, Math.min(vw / 8.2, 210));
  const height = size * ASPECT;
  const pitchY = height + size * GAP;
  const pitchX = (pitchY * Math.sqrt(3)) / 2;
  const cols = Math.ceil(vw / pitchX / 2) + 1;
  const rows = Math.ceil(vh / pitchY / 2) + 1;
  const rand = mulberry32(seed);
  const tiles: EmergencyTile[] = [];

  for (let c = -cols; c <= cols; c++) {
    const drop = ((c % 2) + 2) % 2 ? pitchY / 2 : 0;
    for (let r = -rows; r <= rows; r++) {
      const x = vw / 2 + c * pitchX - size / 2;
      const y = vh / 2 + r * pitchY + drop - height / 2;
      if (x + size < 0 || y + height < 0 || x > vw || y > vh) continue;
      tiles.push({
        key: `${c}:${r}`,
        x,
        y,
        delay: 0,
        hi: 0.95 + rand() * 0.05,
        lit: rand() < 0.3,
      });
    }
  }

  // Scatter: a handful of cluster seeds; a tile's turn comes from its distance
  // to the nearest. A sweep lights the tiles nearest its origin first.
  const seeds = Array.from({ length: 7 }, () => [rand(), rand()] as const);
  const scored = tiles.map((tile) => {
    const nx = (tile.x + size / 2) / vw;
    const ny = (tile.y + height / 2) / vh;
    if (from === 'scatter') {
      const d = Math.min(
        ...seeds.map(([sx, sy]) => Math.hypot(nx - sx, (ny - sy) * (vh / vw))),
      );
      return { tile, score: d * 2.4 + rand() * 0.35 };
    }
    const along =
      from === 'left'
        ? nx
        : from === 'center'
          ? Math.hypot(nx - 0.5, (ny - 0.5) * 0.7) * 1.6
          : 1 - nx;
    return { tile, score: along + ny * 0.12 + rand() * 0.22 };
  });
  // Delays bunch toward the end: a few plates alone on black, then a flood.
  scored.sort((a, b) => a.score - b.score);
  scored.forEach(({ tile }, rank) => {
    const t = scored.length > 1 ? rank / (scored.length - 1) : 0;
    tile.delay =
      Math.round((ignite * Math.pow(t, 0.62)) / FRAME_MS) * FRAME_MS;
  });

  return { size, tiles };
}
