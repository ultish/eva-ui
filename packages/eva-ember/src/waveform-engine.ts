import { canvasLoop, token } from './canvas.ts';

export interface WaveformSettings {
  phase: number;
  tolerance: number;
  reference: boolean;
  amplitude: number;
  speed: number;
  cycles: number;
  paused: boolean;
  axis: boolean;
  grid: boolean;
  rails: boolean;
  tickMin: number;
  tickMax: number;
  tickStep: number;
  tickFormat: (n: number) => string;
}

/** An app's --wf-* variable, or else the theme's --wf-skin-* token. */
function readSkin(root: Element) {
  const style = getComputedStyle(root);
  const v = (name: string) =>
    token(style, `--wf-${name}`) || token(style, `--wf-skin-${name}`);
  const num = (name: string) => Number.parseFloat(v(name)) || 0;
  const wide = token(style, '--eva-wide') || 'sans-serif';
  return {
    bg: v('bg'),
    cross: v('grid'),
    crossWidth: num('grid-width'),
    back: v('back'),
    signal: [v('main-1'), v('main-2'), v('main-3')] as const,
    ref: [v('ref-1'), v('ref-2')] as const,
    offset: [v('offset'), v('offset-alert')] as const,
    strand: num('strand'),
    rail: v('rail'),
    railHeight: num('rail-height'),
    scale: v('scale'),
    font: v('font').replace('{wide}', wide),
  };
}

/** Draws the wave into `canvas`, which fills `box`; tokens are read on `root`. */
export function waveformEngine(
  root: HTMLElement,
  box: HTMLElement,
  canvas: HTMLCanvasElement,
) {
  const ctx = canvas.getContext('2d')!;
  let settings: WaveformSettings | undefined;
  let skin: ReturnType<typeof readSkin> | undefined;
  let styledAt = 0;
  let w = 600;
  let h = 240;
  let dpr = 1;
  let elapsed = 0;
  let last = 0;

  const moving = () => !!settings && !settings.paused && settings.speed !== 0;

  const draw = (now: number) => {
    const p = settings;
    if (!p) return;
    const dt = last === 0 ? 0 : Math.max(0, Math.min(0.08, (now - last) / 1000));
    last = now;
    if (moving() && !loop.reducedMotion()) elapsed += dt * p.speed;
    const t = elapsed;
    // tokens can change from a stylesheet; re-read them about once a second
    if (!skin || now - styledAt > 1000) {
      skin = readSkin(root);
      styledAt = now;
    }
    const s = skin;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (s.bg !== "transparent") {
        ctx.fillStyle = s.bg;
        ctx.fillRect(0, 0, w, h);
      }

      const topY = p.rails ? 24 : 12;
      const botY = h - (p.axis ? 30 : p.rails ? 14 : 12);
      const midY = (topY + botY) * 0.5;
      const amp = (botY - topY) * Math.max(0, Math.min(0.5, p.amplitude));
      const drift = p.reference ? 0 : (p.phase / 50) * 1.15;
      const span = Math.PI * 2 * p.cycles;

      if (p.grid) {
        ctx.strokeStyle = s.cross;
        ctx.lineWidth = s.crossWidth;
        for (let c = 1; c <= 4; c++) {
          const cx = (w * c) / 5;
          for (const cy of [topY + 20, midY, botY - 20]) {
            ctx.beginPath();
            ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 6, cy);
            ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 6);
            ctx.stroke();
          }
        }
      }

      const tube = (off: number, colorFn: (f: number) => string, lw: number, strands: number, rings: number) => {
        const steps = 96;
        for (let k = 0; k < strands; k++) {
          const f = k / Math.max(1, strands - 1);
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const y = midY + Math.sin(u * span - t * 1.55 + off + f * 1.25) * amp;
            if (i === 0) ctx.moveTo(u * w, y);
            else ctx.lineTo(u * w, y);
          }
          ctx.strokeStyle = colorFn(f);
          ctx.lineWidth = lw * s.strand;
          ctx.stroke();
        }
        if (rings > 0) {
          ctx.lineWidth = 1;
          for (let i = 0; i <= steps; i += rings) {
            const u = i / steps;
            const th0 = u * span - t * 1.55 + off;
            const y0 = midY + Math.sin(th0) * amp;
            const y1 = midY + Math.sin(th0 + 1.25) * amp;
            ctx.strokeStyle = colorFn(0.5);
            ctx.beginPath();
            ctx.ellipse(u * w, (y0 + y1) * 0.5, 6, Math.max(3, Math.abs(y1 - y0) * 0.5), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      };

      tube(1.9 + drift * 0.7, () => s.back, 1.6, 5, 0);
      if (p.reference) {
        tube(0, (f) => (f < 0.5 ? s.ref[0] : s.ref[1]), 1.5, 10, 6);
      } else {
        tube(0, (f) => (f < 0.35 ? s.signal[0] : f < 0.7 ? s.signal[1] : s.signal[2]), 1.5, 11, 5);
        tube(drift + 0.35, () => (Math.abs(p.phase) > p.tolerance ? s.offset[1] : s.offset[0]), 1.3, 6, 0);
      }

      if (p.rails) {
        ctx.fillStyle = s.rail;
        ctx.fillRect(0, topY - 2, w, s.railHeight);
        ctx.fillRect(0, botY - 1, w, s.railHeight);
      }

      if (p.axis && p.tickStep > 0 && p.tickMax > p.tickMin) {
        ctx.fillStyle = s.scale;
        ctx.strokeStyle = s.scale;
        ctx.font = s.font;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        const count = Math.min(200, Math.floor((p.tickMax - p.tickMin) / p.tickStep + 1e-9));
        for (let k = 0; k <= count; k++) {
          const n = +(p.tickMin + k * p.tickStep).toFixed(6);
          const rx = w * (0.06 + ((n - p.tickMin) / (p.tickMax - p.tickMin)) * 0.88);
          const zero = n === 0;
          ctx.lineWidth = zero ? 2 : 1.2;
          ctx.beginPath();
          ctx.moveTo(rx, botY + 2);
          ctx.lineTo(rx, botY + (zero ? 10 : 6));
          ctx.stroke();
          ctx.fillText(p.tickFormat(n), rx, botY + 11);
        }
      }
      ctx.restore();
  };

  const loop = canvasLoop(box, {
    paint: draw,
    moving,
    restyle: () => (skin = undefined),
    resize: () => {
      w = Math.max(80, box.clientWidth);
      h = Math.max(60, box.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    },
  });

  return {
    update(next: WaveformSettings) {
      settings = next;
      // a new argument may carry new colours
      skin = undefined;
      loop.refresh();
    },
    destroy: () => loop.destroy(),
  };
}
