// Writes the demo's elevation images: a grayscale heightmap and Terrarium DEM tiles.
// The terrain is synthetic (sums of hills computed below), not survey data, so there is
// no source or licence to carry. Run from the repo root: node scripts/make-dem-assets.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

/** An 8-bit RGB PNG with no colour profile, so a browser reads the bytes back unchanged. */
function png(width, height, pixel) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) raw.set(pixel(x, y), y * (1 + width * 3) + 1 + x * 3);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const hill = (x, y, cx, cy, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
const ripple = (x, y) => Math.sin(x * 17 + Math.sin(y * 9) * 2) * Math.cos(y * 13 - x * 5);

const out = 'demo-app/public/topo';
mkdirSync(out, { recursive: true });

// Heightmap: black is the low end of the surface's range, white the high end.
writeFileSync(
  `${out}/heightmap.png`,
  png(128, 128, (px, py) => {
    const x = px / 127;
    const y = py / 127;
    const h = 0.85 * hill(x, y, 0.32, 0.36, 0.22) + 0.6 * hill(x, y, 0.7, 0.68, 0.18) + 0.35 * hill(x, y, 0.75, 0.2, 0.14) + 0.04 * ripple(x, y) + 0.06;
    const v = Math.round(Math.max(0, Math.min(1, h)) * 255);
    return [v, v, v];
  }),
);

// Terrarium tiles, zoom 11, three columns by two rows. x and y below are in tile units,
// so neighbouring tiles meet without a step.
const SIZE = 64;
for (let tx = 1817; tx <= 1819; tx++) {
  mkdirSync(`${out}/dem/11/${tx}`, { recursive: true });
  for (let ty = 808; ty <= 809; ty++) {
    writeFileSync(
      `${out}/dem/11/${tx}/${ty}.png`,
      png(SIZE, SIZE, (px, py) => {
        const x = tx - 1817 + (px + 0.5) / SIZE;
        const y = ty - 808 + (py + 0.5) / SIZE;
        const metres = Math.round(180 + 1500 * hill(x, y, 1.45, 0.85, 0.55) - 500 * hill(x, y, 1.5, 0.9, 0.18) + 700 * hill(x, y, 2.45, 1.5, 0.45) + 450 * hill(x, y, 0.4, 0.45, 0.4) + 45 * ripple(x, y));
        const v = metres + 32768;
        return [Math.floor(v / 256), v % 256, 0];
      }),
    );
  }
}
