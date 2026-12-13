import type { HexFieldCurve, HexFieldMode } from './components/hex-field.gts';
import { canvasLoop, token } from './canvas.ts';

export interface HexFieldSettings {
  mode: HexFieldMode;
  intensity: number;
  interactive: boolean;
  spreadDuration: number;
  spreadCurve: HexFieldCurve;
  spreadLoop: boolean;
  spreadProgress?: number;
}

// value noise for the spread front: hashed lattice, smoothstep blend
const hash2 = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, y: number) => 0.55 * vnoise(x, y) + 0.3 * vnoise(x * 2.1 + 7.3, y * 2.1 - 3.1) + 0.15 * vnoise(x * 4.3 - 1.7, y * 4.3 + 5.9);

const CURVES: Record<Exclude<HexFieldCurve, (t: number) => number>, (t: number) => number> = {
  linear: (t) => t,
  // slow start, then the front runs away
  exponential: (t) => (Math.pow(2, 6 * t) - 1) / 63,
  // slow, fast, slow: an S-curve normalised to hit 0 and 1
  logistic: (t) => {
    const f = (x: number) => 1 / (1 + Math.exp(-10 * (x - 0.5)));
    return (f(t) - f(0)) / (f(1) - f(0));
  },
  "ease-out": (t) => 1 - Math.pow(1 - t, 3),
};
const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
// how long a covered field holds before a looping spread starts again
const SPREAD_HOLD_S = 1.6;

/** Canvas colours and stroke weights, read from the --atf-* tokens. */
function readSkin(element: Element) {
  const style = getComputedStyle(element);
  const text = (name: string) => token(style, `--atf-${name}`);
  const num = (name: string) => Number.parseFloat(text(name)) || 0;
  const three = (name: string) =>
    [text(`${name}-1`), text(`${name}-2`), text(`${name}-3`)] as const;
  return {
    spreadBg: text('spread-bg'),
    spreadWire: text('spread-wire'),
    bg: three('bg'),
    wire: [...three('wire'), text('wire-4')] as const,
    wireWidth: num('wire-width'),
    wireAlpha: num('wire-alpha'),
    operation: three('operation'),
    breach: three('breach'),
    bloomOperation: [text('bloom-operation'), num('bloom-operation-alpha')] as const,
    bloomBreach: [text('bloom-breach'), num('bloom-breach-alpha')] as const,
    rulerWidth: num('ruler-width'),
    rulerAlpha: num('ruler-alpha'),
    grille: [num('grille-x'), num('grille-y')] as const,
  };
}
type Skin = ReturnType<typeof readSkin>;

interface Ripple {
  x: number;
  y: number;
  t: number;
}

/** Draws the live lattice into `canvas`, which fills `stage`. */
export function hexFieldEngine(stage: HTMLElement, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  let settings: HexFieldSettings | undefined;
  let skin: Skin | undefined;
  let styledAt = 0;
  let w = 320;
  let h = 280;
  let ripples: Ripple[] = [];
  const pointer = { x: 0.5, y: 0.45, active: false };
  // the spread clock: time along the front (0..1) and a hold once it is covered
  let clock = { t: 0, hold: 0, last: 0 };
  let spreadTable: { key: string; sorted: Float32Array } | null = null;

    const drawHexPath = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        // Pointy-top hexagon: vertices at -90deg, -30deg, 30deg, 90deg, 150deg, 210deg
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const px = cx + r * Math.cos(angle);
        const py = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // The battlefield: a dense neutral mesh and contamination that grows from a
    // seed. `reach` (0..1) only moves forward, so the front never falls back.
    const drawSpread = (w: number, h: number, age: number, reach01: number, skin: Skin) => {
      ctx.fillStyle = skin.spreadBg;
      ctx.fillRect(0, 0, w, h);
      const cols = Math.max(26, Math.min(64, Math.round(w / 10)));
      const dx = w / cols;
      const r = dx / Math.sqrt(3);
      const dy = r * 1.5;
      const rows = Math.ceil(h / dy) + 2;
      const seedX = 0.62, seedY = 0.34;
      // Each cell is taken once the reach passes its threshold: its distance
      // from the seed, roughened by fixed noise. Sorting the on-screen
      // thresholds turns reach01 straight into the share of cells covered, so
      // linear takes the field at an even rate of cells per second, the end
      // doesn't crawl through the far corners, and spreadProgress={0.4} means
      // 40% of the field.
      const key = `${w}x${h}`;
      if (!spreadTable || spreadTable.key !== key) {
        const th: number[] = [];
        for (let row = 0; row * dy <= h; row++) {
          const xOff = row % 2 === 0 ? 0 : dx * 0.5;
          for (let col = 0; col * dx + xOff <= w; col++) {
            const nx = (col * dx + xOff) / w, ny = (row * dy) / h;
            th.push(Math.hypot((nx - seedX) * 1.2, (ny - seedY) * 0.9) * 1.35 - (fbm(nx * 5, ny * 4) - 0.5) * 0.9);
          }
        }
        spreadTable = { key, sorted: Float32Array.from(th).sort() };
      }
      const sorted = spreadTable.sorted;
      // a small cluster is lit at 0; at 1 the whole body deepens to full heat
      const cover = 0.006 + 0.994 * reach01;
      const reach = sorted[Math.min(sorted.length - 1, Math.floor(cover * (sorted.length - 1)))]! + 1e-4 + 0.3 * reach01 ** 4;
      ctx.lineWidth = 1;
      for (let row = -1; row <= rows; row++) {
        const y = row * dy;
        const xOff = row % 2 === 0 ? 0 : dx * 0.5;
        for (let col = -1; col <= cols + 1; col++) {
          const x = col * dx + xOff;
          const nx = x / w, ny = y / h;
          const dist = Math.hypot((nx - seedX) * 1.2, (ny - seedY) * 0.9);
          // the edge is ragged but fixed, so a cell that is lit stays lit
          const n = fbm(nx * 5, ny * 4);
          const e = reach - dist * 1.35 + (n - 0.5) * 0.9;
          if (e > 0) {
            drawHexPath(x, y, r * 0.9);
            // cells flicker by their own hash so the body boils without the whole field blinking
            const k = hash2(col + 99, row + 7);
            const boil = Math.floor(age * 9 + k * 5) % 7 === 0;
            ctx.fillStyle = e > 0.22 && !boil ? skin.breach[0] : e > 0.08 ? skin.breach[1] : skin.breach[2];
            ctx.fill();
          }
        }
      }
      // mesh on top
      ctx.strokeStyle = skin.spreadWire;
      ctx.beginPath();
      for (let row = -1; row <= rows; row++) {
        const y = row * dy;
        const xOff = row % 2 === 0 ? 0 : dx * 0.5;
        for (let col = -1; col <= cols + 1; col++) {
          const x = col * dx + xOff;
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i - Math.PI / 2;
            const px = x + r * Math.cos(a), py = y + r * Math.sin(a);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        }
      }
      ctx.stroke();
      ctx.fillStyle = `rgba(0, 0, 0, ${skin.grille[1]})`;
      for (let yy = 0; yy < h; yy += 3) ctx.fillRect(0, yy, w, 1);
    };

  const draw = (now: number) => {
    const p = settings;
    if (!p) return;
    // tokens can change from a stylesheet; re-read them about once a second
    if (!skin || now - styledAt > 1000) {
      skin = readSkin(canvas);
      styledAt = now;
    }
    // no Eva theme on the page: there is nothing to draw with
    if (!skin.bg[0]) {
      skin = undefined;
      return;
    }
    const reducedMotion = loop.reducedMotion();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const t = reducedMotion ? 0 : now * 0.001;
    const curMode = p.mode;
    const strength = Math.max(0.15, Math.min(1, p.intensity / 100));

    if (curMode === 'spread') {
      const dt = clock.last ? Math.max(0, Math.min(0.1, (now - clock.last) * 0.001)) : 0;
      clock.last = now;
      let reach: number;
      if (p.spreadProgress !== undefined) {
        reach = clamp01(p.spreadProgress);
      } else if (reducedMotion) {
        reach = 1;
      } else {
        if (clock.t < 1) {
          clock.t = Math.min(1, clock.t + dt / Math.max(0.1, p.spreadDuration));
        } else if (p.spreadLoop) {
          clock.hold += dt;
          if (clock.hold >= SPREAD_HOLD_S) {
            clock.t = 0;
            clock.hold = 0;
          }
        }
        const curve =
          typeof p.spreadCurve === 'function'
            ? p.spreadCurve
            : (CURVES[p.spreadCurve] ?? CURVES.linear);
        reach = clamp01(curve(clock.t));
      }
      drawSpread(w, h, t, reach, skin);
      return;
    }

      // 1. Measured deep cobalt -> dark teal -> dark emerald void background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, skin.bg[0]);
      bgGrad.addColorStop(0.42, skin.bg[1]);
      bgGrad.addColorStop(1, skin.bg[2]);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Pointy-top hex lattice (~22 columns across width, matching measured 447px frame)
      const cols = Math.max(14, Math.min(24, Math.round(w / 20)));
      const dx = w / cols;
      const r = dx / Math.sqrt(3);
      const dy = r * 1.5;
      const rows = Math.ceil(h / dy) + 2;

      // Vertical phosphor wireframe gradient (#2c35a8 -> #1c7c88 -> #26b842)
      const wireGrad = ctx.createLinearGradient(0, 0, 0, h);
      wireGrad.addColorStop(0, skin.wire[0]);
      wireGrad.addColorStop(0.32, skin.wire[1]);
      wireGrad.addColorStop(0.68, skin.wire[2]);
      wireGrad.addColorStop(1, skin.wire[3]);

      // Prune expired ripples
      ripples = ripples.filter((rp) => now - rp.t < 1100);

      // Evaluate energy per hex cell and fill hot cells first
      for (let row = -1; row <= rows; row++) {
        const y = row * dy + r * 0.4;
        const xOff = row % 2 === 0 ? 0 : dx * 0.5;
        for (let col = -1; col <= cols + 1; col++) {
          const x = col * dx + xOff;
          const nx = x / w;
          const ny = y / h;

          let e = 0;

          if (curMode === "operation") {
            // Tight centered orange-ember cluster (Image 1)
            const dist = Math.hypot((nx - 0.5) * 1.05, (ny - 0.43) * 1.05);
            const pulse = 0.012 * Math.sin(t * 2.6 + nx * 6 + ny * 5);
            const radius = 0.08 + strength * 0.065 + pulse;
            e = Math.max(0, 1 - dist / radius);
          } else {
            // Asymmetric crimson spatial breach + satellite cluster (Image 2)
            const swayX = 0.018 * Math.sin(t * 1.4);
            const swayY = 0.015 * Math.cos(t * 1.1);
            // Primary multi-lobe body
            const d1 = Math.hypot((nx - (0.43 + swayX)) * 1.15, (ny - (0.48 + swayY)) * 0.92);
            const d2 = Math.hypot((nx - (0.37 - swayX * 0.6)) * 1.35, (ny - 0.30) * 1.15);
            const d3 = Math.hypot((nx - (0.55 + swayX * 0.5)) * 1.15, (ny - 0.56) * 1.2);
            // Secondary lower-right satellite cluster
            const dSat = Math.hypot((nx - 0.77) * 1.25, (ny - 0.73) * 1.25);
            // Faint left scatter
            const dScat = Math.hypot((nx - 0.16) * 1.5, (ny - 0.36) * 1.1);

            const warp =
              0.032 * Math.sin(nx * 14 + t * 1.8) * Math.cos(ny * 12 - t * 1.3);
            const s = 0.68 + strength * 0.56;

            const eMain = Math.max(
              1 - (d1 + warp) / (0.29 * s),
              1 - (d2 + warp) / (0.22 * s),
              1 - (d3 + warp) / (0.22 * s),
            );
            const eSat = (1 - dSat / (0.125 * s)) * 0.94;
            const eScat = (1 - dScat / (0.12 * s)) * 0.38;

            e = Math.max(0, eMain, eSat, eScat);
          }

          // Interactive pointer distortion
          if (pointer.active) {
            const dp = Math.hypot(nx - pointer.x, ny - pointer.y);
            if (dp < 0.15) {
              e = Math.max(e, (1 - dp / 0.15) * (curMode === "breach" ? 0.95 : 0.72));
            }
          }

          // Click impact ripples
          for (const rp of ripples) {
            const age = (now - rp.t) / 1100;
            const ringR = age * 0.42;
            const dist = Math.hypot(nx - rp.x, ny - rp.y);
            const band = Math.max(0, 1 - Math.abs(dist - ringR) / 0.065) * (1 - age);
            e = Math.max(e, band * 0.92);
          }

          if (e > 0.08) {
            drawHexPath(x, y, r * 0.92);
            if (curMode === "operation") {
              if (e > 0.68) {
                ctx.fillStyle = skin.operation[0];
              } else if (e > 0.36) {
                ctx.fillStyle = skin.operation[1];
              } else {
                ctx.fillStyle = skin.operation[2];
              }
            } else {
              if (e > 0.52) {
                ctx.fillStyle = skin.breach[0];
              } else if (e > 0.28) {
                ctx.fillStyle = skin.breach[1];
              } else {
                ctx.fillStyle = skin.breach[2];
              }
            }
            ctx.fill();
          }
        }
      }

      // 3. Soft additive phosphor bloom over the focal breach / operation center
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (curMode === "operation") {
        const g = ctx.createRadialGradient(w * 0.5, h * 0.43, 4, w * 0.5, h * 0.43, w * 0.24);
        g.addColorStop(0, `rgba(${skin.bloomOperation[0]}, ${skin.bloomOperation[1]})`);
        g.addColorStop(1, `rgba(${skin.bloomOperation[0]}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else {
        const g = ctx.createRadialGradient(w * 0.44, h * 0.49, 8, w * 0.44, h * 0.49, w * 0.38);
        g.addColorStop(0, `rgba(${skin.bloomBreach[0]}, ${skin.bloomBreach[1]})`);
        g.addColorStop(1, `rgba(${skin.bloomBreach[0]}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();

      // 4. Stroke crisp pointy-top hex wireframe grid over the fills
      ctx.strokeStyle = wireGrad;
      ctx.lineWidth = skin.wireWidth;
      ctx.globalAlpha = skin.wireAlpha;
      ctx.beginPath();
      for (let row = -1; row <= rows; row++) {
        const y = row * dy + r * 0.4;
        const xOff = row % 2 === 0 ? 0 : dx * 0.5;
        for (let col = -1; col <= cols + 1; col++) {
          const x = col * dx + xOff;
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i - Math.PI / 2;
            const px = x + r * Math.cos(a);
            const py = y + r * Math.sin(a);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        }
      }
      ctx.stroke();

      // 5. Left & right vertical calibrated tick rulers (2.6% inset)
      const leftX = Math.round(w * 0.026) + 0.5;
      const rightX = Math.round(w * 0.974) - 0.5;
      ctx.globalAlpha = skin.rulerAlpha;
      ctx.lineWidth = skin.rulerWidth;
      ctx.beginPath();
      ctx.moveTo(leftX, 0);
      ctx.lineTo(leftX, h);
      ctx.moveTo(rightX, 0);
      ctx.lineTo(rightX, h);
      const tickStep = 9;
      let idx = 0;
      for (let y = 6; y < h - 4; y += tickStep) {
        const len = idx % 5 === 0 ? 9 : 4.5;
        ctx.moveTo(leftX, y);
        ctx.lineTo(leftX + len, y);
        ctx.moveTo(rightX, y);
        ctx.lineTo(rightX - len, y);
        idx++;
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      // 6. Subtle 1995 CRT vertical phosphor grille & scanline modulation
      ctx.fillStyle = `rgba(0, 0, 0, ${skin.grille[0]})`;
      for (let x = 0; x < w; x += 3) {
        ctx.fillRect(x, 0, 1, h);
      }
      ctx.fillStyle = `rgba(0, 0, 0, ${skin.grille[1]})`;
      for (let y = 0; y < h; y += 3) {
        ctx.fillRect(0, y, w, 1);
      }
  };

  const loop = canvasLoop(stage, {
    paint: draw,
    moving: () => true,
    restyle: () => (skin = undefined),
    resize: () => {
      w = Math.max(200, Math.floor(canvas.clientWidth || 320));
      h = Math.max(180, Math.floor(canvas.clientHeight || 220));
    },
  });

  const at = (event: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  };
  const move = (event: PointerEvent) => {
    if (settings?.interactive) Object.assign(pointer, at(event), { active: true });
  };
  const leave = () => (pointer.active = false);
  const click = (event: MouseEvent) => {
    if (settings?.interactive) ripples.push({ ...at(event), t: performance.now() });
  };
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerleave', leave);
  stage.addEventListener('click', click);

  return {
    update(next: HexFieldSettings) {
      if (next.mode === 'spread' && settings && settings.mode !== 'spread') {
        clock = { t: 0, hold: 0, last: 0 };
      }
      settings = next;
      loop.refresh();
    },
    destroy() {
      loop.destroy();
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', leave);
      stage.removeEventListener('click', click);
    },
  };
}
