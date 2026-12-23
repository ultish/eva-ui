/**
 * The shared model behind the sync parts, ported from
 * reference/evangelion-react/sync/model.ts.
 *
 * A SyncModel eases every channel's phase offset between scenarios (or follows
 * controlled offsets), steps each channel's state with a little hysteresis, and
 * keeps a short offset history. Parts read it two ways:
 *
 * - `model.reading`: tracked, refreshed a few times a second and at once when
 *   any stepped state changes. Text readouts and state attributes use it.
 * - `model.subscribe(fn)`: every frame, for the parts that draw paths. They
 *   write SVG attributes directly.
 *
 * The clock runs on requestAnimationFrame only while something observed is on
 * screen and the tab is visible. With reduced motion or `paused` the clock does
 * not loop: a frame is drawn only when something changes. With reduced motion a
 * scenario change jumps to its end. `paused` does not: the change draws one
 * frame, near the old offsets. The transition is timed from the change and
 * shows when unpaused.
 */
import { tracked } from '@glimmer/tracking';

/** Where the channels head: in phase, apart, or slipping away. */
export type SyncScenario = 'locked' | 'drifting' | 'lost';
/** A preset level for `syncPreset`. */
export type SyncAlert = 'standby' | 'contact' | 'critical' | 'berserk';
/** A channel: within half the limit, past half of it, or past it. */
export type SyncState = 'lock' | 'drift' | 'out';

/** One line measured against the reference. */
export interface SyncChannel {
  /** Unique key; `offsets` and `reading` use it. */
  id: string;
  /** shown at the left of its row, e.g. "LINK 03" */
  label: string;
  /**
   * Hz. Only changes the trace shape and the ms conversion.
   * @default the reference frequency
   */
  frequency?: number;
  /**
   * 0 to 1 of the scope's half height.
   * @default 1
   */
  amplitude?: number;
  /**
   * Fixed offset from the reference in every scenario.
   * @default 0
   */
  phase?: number;
  /**
   * Jitter on the offset, degrees.
   * @default 1.2
   */
  noise?: number;
  /**
   * Offset the channel eases to when drifting or lost.
   * @default 0
   */
  target?: number;
  /**
   * Slip once lost, degrees per second.
   * @default 0
   */
  drift?: number;
}

/** The numbers behind the readouts and state colours. */
export interface SyncReading {
  /** 0 to 100: the mean of max(0, cos offset) over the channels. */
  ratio: number;
  /** The channel furthest from the reference: id, label, offset in degrees and in ms. */
  worst: { id: string; label: string; offset: number; ms: number };
  /** The fastest offset change over the last second, degrees per second. */
  drift: number;
  /** The channel that change belongs to. */
  fastest: { id: string; label: string };
  /** Ids of the channels past the limit. */
  out: string[];
  /** The worst channel state. */
  state: SyncState;
  /** State by channel id. */
  states: Record<string, SyncState>;
  /** Offset by channel id, degrees in -180 to 180. */
  offsets: Record<string, number>;
}

/** How a model behaves. Angles are in degrees. */
export interface SyncModelOptions {
  /**
   * Where the channels are heading: `locked`, `drifting` or `lost`. A change
   * starts a transition.
   * @default 'locked'
   */
  scenario?: SyncScenario;
  /**
   * How long a scenario change takes, ms.
   * @default 6000
   */
  duration?: number;
  /** Exact offsets by channel id, degrees. Overrides scenario and noise. */
  offsets?: Record<string, number>;
  /**
   * Past it a channel is out; past half of it, drifting. Fixed when the model is made.
   * @default 30
   */
  threshold?: number;
  /**
   * The offset scales run from -range to +range. Fixed when the model is made.
   * @default 90
   */
  range?: number;
  /**
   * Reference frequency, Hz. Fixed when the model is made.
   * @default 1
   */
  frequency?: number;
  /**
   * Seconds of offset history kept. Fixed when the model is made.
   * @default 12
   */
  history?: number;
  /**
   * Freeze on the current frame.
   * @default false
   */
  paused?: boolean;
  /**
   * Scales how far the channels fan apart.
   * @default 1
   */
  spread?: number;
  /** Called when any channel state, or the worst one, changes. */
  onStateChange?: (reading: SyncReading) => void;
}

/** A channel with every default filled in, as `model.channels` holds it. */
export type ResolvedSyncChannel = Required<SyncChannel>;

/** one frame of the clock, handed to subscribers */
export interface SyncFrame {
  /** seconds */
  t: number;
  /** offsets by channel index, degrees in -180..180 */
  offsets: number[];
  /** State by channel index. */
  states: SyncState[];
  /** 0..1: how far into the "lost" scenario the channels are (tangles the scope) */
  loss: number;
  /** true when the offsets are controlled (no noise) */
  controlled: boolean;
  /** per channel, oldest to newest, one sample every SYNC_STEP seconds */
  history: Float32Array[];
}

/* ---- presets ---------------------------------------------------------------- */
const LINKS = [1, 2, 3, 4, 5, 6].map((n) => `LINK 0${n}`);
const PRESETS: Record<
  SyncAlert,
  { target: number[]; drift: number[]; noise: number; scenario: SyncScenario }
> = {
  standby: {
    target: [6, -9, 14, -7, 11, 8],
    drift: [6, -9, 14, -5, 11, -8],
    noise: 0.9,
    scenario: 'locked',
  },
  contact: {
    target: [5, -9, 21, -12, 17, 7],
    drift: [6, -9, 14, -5, 11, -8],
    noise: 1.2,
    scenario: 'drifting',
  },
  critical: {
    target: [9, -17, 47, -24, 36, 13],
    drift: [8, -12, 18, -7, 15, -10],
    noise: 1.6,
    scenario: 'drifting',
  },
  berserk: {
    target: [58, -84, 126, -42, 104, -146],
    drift: [14, -22, 31, -9, 26, -18],
    noise: 3,
    scenario: 'lost',
  },
};
const AMPS = [1, 0.94, 0.97, 0.9, 0.96, 0.92];
const FREQ_SKEW = [0, 0.01, -0.015, 0.02, -0.01, 0.015];

/** Channels, scenario and limit for an alert level, from all locked to all lost. */
export function syncPreset(alert: SyncAlert): {
  channels: SyncChannel[];
  scenario: SyncScenario;
  threshold: number;
  duration: number;
} {
  const row = PRESETS[alert];
  return {
    channels: LINKS.map(
      (label, i): SyncChannel => ({
        id: `l${i + 1}`,
        label,
        frequency: 1 + FREQ_SKEW[i]!,
        amplitude: AMPS[i]!,
        noise: row.noise,
        target: row.target[i]!,
        drift: row.drift[i]!,
      }),
    ),
    scenario: row.scenario,
    threshold: 30,
    duration: alert === 'berserk' ? 3000 : 6000,
  };
}

/* ---- maths ------------------------------------------------------------------ */
/** The history sample period, in seconds. */
export const SYNC_STEP = 0.05;
const TEXT_EVERY = 0.12; // readings update rate, s

export const clamp = (v: number, a: number, b: number) =>
  v < a ? a : v > b ? b : v;
const wrapDeg = (d: number) => {
  const r = ((((d + 180) % 360) + 360) % 360) - 180;
  return r === -180 ? 180 : r;
};
const ease = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** integral of ease from 0 to u */
const easeInt = (u: number) => {
  const x = clamp(u, 0, 1);
  return x * x * x - (x * x * x * x) / 2;
};
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** smooth value noise in -1..1 */
export const vnoise = (t: number, seed: number) => {
  const i = Math.floor(t);
  const f = t - i;
  const a = hash(i + seed * 57.3);
  const b = hash(i + 1 + seed * 57.3);
  return (a + (b - a) * f * f * (3 - 2 * f)) * 2 - 1;
};

/** "+1.2", "−3.4", "0.0" (true minus sign) */
export const signed = (v: number, digits = 1) => {
  const r = v.toFixed(digits);
  if (Number(r) === 0) return (0).toFixed(digits);
  return v > 0 ? `+${r}` : r.replace('-', '−');
};
/** "±0", "+30", "−30" */
export const tickLabel = (v: number) =>
  v === 0 ? '±0' : v > 0 ? `+${v}` : `−${-v}`;

/* ---- simulation ------------------------------------------------------------- */
const LEVEL: Record<SyncScenario, { s: number; l: number }> = {
  locked: { s: 0, l: 0 },
  drifting: { s: 1, l: 0 },
  lost: { s: 1, l: 1 },
};

/** A transition: from levels (s0, l0) to (s1, l1) over T seconds, carrying slip w0. */
interface Segment {
  t0: number;
  T: number;
  s0: number;
  s1: number;
  l0: number;
  l1: number;
  w0: number[];
}

const levels = (seg: Segment, t: number) => {
  const e = seg.T > 0 ? ease((t - seg.t0) / seg.T) : t >= seg.t0 ? 1 : 0;
  return {
    s: seg.s0 + (seg.s1 - seg.s0) * e,
    l: seg.l0 + (seg.l1 - seg.l0) * e,
    e,
  };
};
const lossInt = (seg: Segment, t: number) => {
  const d = Math.max(0, t - seg.t0);
  const tail =
    seg.T > 0 ? seg.T * easeInt(d / seg.T) + Math.max(0, d - seg.T) : d;
  return seg.l0 * d + (seg.l1 - seg.l0) * tail;
};
/** accumulated slip of channel k (unwrapped degrees) */
const slipAt = (
  seg: Segment,
  ch: ResolvedSyncChannel,
  k: number,
  t: number,
  e: number,
) =>
  seg.l1 > 0
    ? (seg.w0[k] ?? 0) + ch.drift * lossInt(seg, t)
    : (seg.w0[k] ?? 0) * (1 - e);

const resolve = (
  list: SyncChannel[],
  frequency: number,
): ResolvedSyncChannel[] =>
  list.map((c) => ({
    id: c.id,
    label: c.label,
    frequency: c.frequency ?? frequency,
    amplitude: c.amplitude ?? 1,
    phase: c.phase ?? 0,
    noise: c.noise ?? 1.2,
    target: c.target ?? 0,
    drift: c.drift ?? 0,
  }));

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Eases channel offsets between scenarios, or follows offsets you give it.
 * Pass one to several instruments as `@model` and they run on one clock.
 */
export class SyncModel {
  /** live readings, refreshed a few times a second and on every state change */
  @tracked declare reading: SyncReading;

  /** The channels with every default filled in. */
  readonly channels: ResolvedSyncChannel[];
  /** The limit, degrees. */
  readonly threshold: number;
  /** The offset scale, plus and minus, degrees. */
  readonly range: number;
  /** Reference frequency, Hz. */
  readonly frequency: number;
  /** seconds of history */
  readonly history: number;

  #options: SyncModelOptions;
  #now: () => number;
  #seg: Segment;
  #hist: Float32Array[];
  #lastT: number;
  #states: SyncState[];
  #aggregate: SyncState = 'lock';
  #lastText = -1;
  #last?: SyncFrame;
  #listeners = new Set<(f: SyncFrame) => void>();
  #observed = new Map<Element, number>();
  #shown = new Set<Element>();
  #io?: IntersectionObserver;
  #mq?: MediaQueryList;
  #raf = 0;
  /** a change is waiting to be drawn, even if the loop may not run */
  #dirty = false;
  #refreshLatest = false;

  constructor(
    channels: SyncChannel[],
    options: SyncModelOptions = {},
    now: () => number = () => performance.now() / 1000,
  ) {
    this.#options = options;
    this.#now = now;
    this.threshold = options.threshold ?? 30;
    this.range = options.range ?? 90;
    this.frequency = options.frequency ?? 1;
    this.history = options.history ?? 12;
    this.channels = resolve(channels, this.frequency);

    const t = now();
    const level = LEVEL[options.scenario ?? 'locked'];
    this.#seg = {
      t0: t,
      T: 0,
      s0: level.s,
      s1: level.s,
      l0: level.l,
      l1: level.l,
      w0: this.channels.map(() => 0),
    };
    const size = Math.max(8, Math.round(this.history / SYNC_STEP));
    const lastT = Math.floor(t / SYNC_STEP) * SYNC_STEP;
    this.#lastT = lastT;
    this.#hist = this.channels.map((_, k) => {
      const samples = new Float32Array(size);
      for (let j = 0; j < size; j++) {
        samples[j] = this.#offsetAt(k, lastT - (size - 1 - j) * SYNC_STEP);
      }
      return samples;
    });
    this.#states = this.channels.map(() => 'lock');
    // written once, before anything can have read it
    this.reading = this.#read(this.#step(t).frame.offsets);
  }

  /** New options: a scenario change starts a transition from where the channels are now. */
  update(options: SyncModelOptions) {
    const before = this.#options;
    this.#options = options;
    const scenario = options.scenario ?? 'locked';
    const changedScenario = scenario !== (before.scenario ?? 'locked');
    this.#refreshLatest ||=
      changedScenario ||
      options.offsets !== before.offsets ||
      options.spread !== before.spread;
    if (changedScenario) {
      const t = this.#now();
      const { s, l, e } = levels(this.#seg, t);
      const level = LEVEL[scenario];
      this.#seg = {
        t0: t,
        T: reducedMotion().matches
          ? 0
          : Math.max(0, options.duration ?? 6000) / 1000,
        s0: s,
        s1: level.s,
        l0: l,
        l1: level.l,
        w0: this.channels.map((c, k) => slipAt(this.#seg, c, k, t, e)),
      };
    }
    if (this.#refreshLatest || options.paused !== before.paused) {
      this.#dirty = true;
      this.#start();
    }
  }

  /** Advances to the clock's time, draws one frame and refreshes the readings. */
  frame(force = false) {
    const t = this.#now();
    this.#advance(t);
    const { frame, changed } = this.#step(t);
    if (this.#refreshLatest) {
      this.#refreshLatest = false;
      this.#hist.forEach((samples, k) => {
        samples[samples.length - 1] = frame.offsets[k]!;
      });
    }
    this.#last = frame;
    for (const fn of this.#listeners) fn(frame);
    if (
      force ||
      changed ||
      t - this.#lastText >= TEXT_EVERY ||
      t < this.#lastText
    ) {
      const reading = this.#read(frame.offsets);
      this.#lastText = t;
      this.reading = reading;
      if (changed) this.#options.onStateChange?.(reading);
    }
  }

  /** every frame; called at once with the latest frame if there is one */
  subscribe = (fn: (frame: SyncFrame) => void): (() => void) => {
    this.#listeners.add(fn);
    if (this.#last) fn(this.#last);
    return () => {
      this.#listeners.delete(fn);
    };
  };

  /** run the clock only while at least one observed element is on screen */
  observe = (el: Element): (() => void) => {
    if (!this.#observed.size) this.#attach();
    this.#observed.set(el, (this.#observed.get(el) ?? 0) + 1);
    this.#io!.observe(el);
    this.#dirty ||= !this.#last;
    this.#start();
    return () => {
      const count = this.#observed.get(el)! - 1;
      if (count) {
        this.#observed.set(el, count);
        return;
      }
      this.#observed.delete(el);
      this.#shown.delete(el);
      this.#io?.unobserve(el);
      if (!this.#observed.size) this.#detach();
    };
  };

  #attach() {
    this.#io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) this.#shown.add(e.target);
          else this.#shown.delete(e.target);
        }
        this.#start();
      },
      { threshold: 0.01 },
    );
    this.#mq = reducedMotion();
    this.#mq.addEventListener('change', this.#start);
    document.addEventListener('visibilitychange', this.#start);
  }

  #detach() {
    cancelAnimationFrame(this.#raf);
    this.#raf = 0;
    this.#io?.disconnect();
    this.#mq?.removeEventListener('change', this.#start);
    document.removeEventListener('visibilitychange', this.#start);
  }

  /** Frames are drawn from requestAnimationFrame only, never during a render. */
  #start = () => {
    if (this.#raf || !this.#observed.size) return;
    this.#raf = requestAnimationFrame(this.#tick);
  };

  #tick = () => {
    this.#raf = 0;
    const running =
      this.#shown.size > 0 &&
      !document.hidden &&
      !this.#mq?.matches &&
      !this.#options.paused;
    if (!running && !this.#dirty) return;
    const force = this.#dirty;
    this.#dirty = false;
    this.frame(force);
    if (running) this.#start();
  };

  #offsetAt(k: number, t: number) {
    const ch = this.channels[k]!;
    const { offsets, spread = 1 } = this.#options;
    if (offsets) return wrapDeg(offsets[ch.id] ?? 0);
    const { s, l, e } = levels(this.#seg, t);
    const jitter =
      ch.noise *
      (1 + 3 * l) *
      (0.65 * vnoise(t * 0.7, k + 1) + 0.35 * vnoise(t * 5, k + 11));
    return wrapDeg(
      ch.phase +
        spread * (s * ch.target + slipAt(this.#seg, ch, k, t, e)) +
        jitter,
    );
  }

  #advance(t: number) {
    const target = Math.floor(t / SYNC_STEP) * SYNC_STEP;
    const steps = Math.round((target - this.#lastT) / SYNC_STEP);
    if (steps <= 0) return;
    this.#hist.forEach((h, k) => {
      const n = Math.min(steps, h.length);
      h.copyWithin(0, n);
      for (let s = 0; s < n; s++) {
        h[h.length - n + s] = this.#offsetAt(
          k,
          target - (n - 1 - s) * SYNC_STEP,
        );
      }
    });
    this.#lastT = target;
  }

  /** The frame at time t, with the states stepped (with hysteresis). */
  #step(t: number) {
    const lim = this.threshold;
    const warn = lim / 2;
    const hyst = Math.max(1, lim * 0.06);
    const offsets = this.channels.map((_, k) => this.#offsetAt(k, t));
    let changed = false;
    offsets.forEach((o, k) => {
      const a = Math.abs(o);
      const p = this.#states[k]!;
      const next: SyncState =
        p === 'out'
          ? a > lim - hyst
            ? 'out'
            : a > warn
              ? 'drift'
              : 'lock'
          : p === 'drift'
            ? a > lim
              ? 'out'
              : a < warn - hyst
                ? 'lock'
                : 'drift'
            : a > lim
              ? 'out'
              : a > warn
                ? 'drift'
                : 'lock';
      if (next !== p) {
        this.#states[k] = next;
        changed = true;
      }
    });
    const aggregate: SyncState = this.#states.includes('out')
      ? 'out'
      : this.#states.includes('drift')
        ? 'drift'
        : 'lock';
    if (aggregate !== this.#aggregate) {
      this.#aggregate = aggregate;
      changed = true;
    }
    const controlled = !!this.#options.offsets;
    const frame: SyncFrame = {
      t,
      offsets,
      states: this.#states.slice(),
      loss: controlled ? 0 : levels(this.#seg, t).l,
      controlled,
      history: this.#hist,
    };
    return { frame, changed };
  }

  #read(off: number[]): SyncReading {
    const ch = this.channels;
    let worst = 0;
    let sum = 0;
    off.forEach((o, k) => {
      sum += Math.max(0, Math.cos((o * Math.PI) / 180));
      if (Math.abs(o) > Math.abs(off[worst]!)) worst = k;
    });
    const back = Math.round(1 / SYNC_STEP);
    let fast = 0;
    let rate = 0;
    this.#hist.forEach((h, k) => {
      const b = Math.min(h.length - 1, back);
      const r =
        wrapDeg(h[h.length - 1]! - h[h.length - 1 - b]!) / (b * SYNC_STEP);
      if (Math.abs(r) > Math.abs(rate)) {
        rate = r;
        fast = k;
      }
    });
    const wc = ch[worst];
    return {
      ratio: ch.length ? (sum / ch.length) * 100 : 100,
      worst: {
        id: wc?.id ?? '',
        label: wc?.label ?? '',
        offset: off[worst] ?? 0,
        ms: wc ? ((off[worst] ?? 0) / 360 / wc.frequency) * 1000 : 0,
      },
      drift: rate,
      fastest: { id: ch[fast]?.id ?? '', label: ch[fast]?.label ?? '' },
      out: ch.filter((_, k) => this.#states[k] === 'out').map((c) => c.id),
      state: this.#aggregate,
      states: Object.fromEntries(ch.map((c, k) => [c.id, this.#states[k]!])),
      offsets: Object.fromEntries(ch.map((c, k) => [c.id, off[k]!])),
    };
  }
}

/** What a part takes: a shared model, or channels and model options to run its own. */
export interface SyncSourceArgs extends SyncModelOptions {
  /** A shared model. With it, the channels and the model options are ignored. */
  model?: SyncModel;
  /** The channels of the part's own model, when no `model` is given. */
  channels?: SyncChannel[];
}

/**
 * A component's own model: rebuilt when the channels or the scale change, fed
 * the other options on every render. A part handed `@model` uses that instead.
 */
export function syncSource() {
  let key = '';
  let own: SyncModel | undefined;
  return (args: SyncSourceArgs): SyncModel => {
    if (args.model) return args.model;
    const options: SyncModelOptions = {
      scenario: args.scenario,
      duration: args.duration,
      offsets: args.offsets,
      threshold: args.threshold,
      range: args.range,
      frequency: args.frequency,
      history: args.history,
      paused: args.paused,
      spread: args.spread,
      onStateChange: args.onStateChange,
    };
    const next = JSON.stringify([
      args.channels,
      args.threshold,
      args.range,
      args.frequency,
      args.history,
    ]);
    if (!own || next !== key) {
      key = next;
      own = new SyncModel(args.channels ?? [], options);
    } else {
      own.update(options);
    }
    return own;
  };
}
