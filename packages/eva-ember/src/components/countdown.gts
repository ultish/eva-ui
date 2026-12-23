import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { modifier } from 'ember-modifier';
import EvaCountdownDigits from './countdown-digits.gts';

/** Internal power drains the clock; external recharges it. */
export type CountdownPower = 'internal' | 'external';

/** A drain lamp: how many seconds pass per second (0, 0.45, 1, 1.4 and 2.8). */
export type CountdownTempo = 'stop' | 'slow' | 'normal' | 'racing' | 'danger';

/** Seconds drained per second of wall clock. */
const TEMPOS: Record<CountdownTempo, number> = {
  stop: 0,
  slow: 0.45,
  normal: 1,
  racing: 1.4,
  danger: 2.8,
};

interface Signature {
  Args: {
    /**
     * Where the clock starts, in seconds. Read once.
     * @default 294.08
     */
    seconds?: number;
    /**
     * Which drain lamp starts selected. Read once.
     * @default 'racing'
     */
    tempo?: CountdownTempo;
    /**
     * Which supply starts on: internal drains, external recharges. Read once.
     * @default 'internal'
     */
    power?: CountdownPower;
  };
  /** The chassis around the digits, lamps and switches. */
  Element: HTMLDivElement;
}

// The clock counts in tenths of a millisecond, so every step is a whole number.
const SECOND = 10_000;
const TICK_MS = 50;
const TICK = (SECOND * TICK_MS) / 1000;
const RECHARGE = 0.35 * SECOND;
const FULL = 340 * SECOND;
const RESTART = 299.99 * SECOND;

const ARROWS: Record<string, -1 | 1> = {
  ArrowLeft: -1,
  ArrowUp: -1,
  ArrowRight: 1,
  ArrowDown: 1,
};

const clock = modifier((_element: Element, [tick]: [() => void]) => {
  const id = window.setInterval(tick, TICK_MS);
  return () => window.clearInterval(id);
});

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The Active Time Remaining chassis: the digits, the five tempo lamps and the
 * power supply switches. Internal power drains; external power recharges.
 */
export default class EvaCountdown extends Component<Signature> {
  @tracked private left = Math.round((this.args.seconds ?? 294.08) * SECOND);
  @tracked private tempo: CountdownTempo = this.args.tempo ?? 'racing';
  @tracked private power: CountdownPower = this.args.power ?? 'internal';

  get time() {
    const centis = Math.floor(this.left / 100);
    return {
      mins: String(Math.floor(centis / 6000)),
      secs: pad(Math.floor(centis / 100) % 60),
      centis: pad(centis % 100),
    };
  }

  get lamps() {
    return (Object.keys(TEMPOS) as CountdownTempo[]).map((tempo) => ({
      tempo,
      label: tempo.toUpperCase(),
      checked: tempo === this.tempo,
      tabindex: tempo === this.tempo ? '0' : '-1',
    }));
  }

  get internal() {
    return this.power === 'internal';
  }

  tick = () => {
    if (!this.internal) {
      this.left = Math.min(FULL, this.left + RECHARGE);
      return;
    }
    const next = this.left - TICK * TEMPOS[this.tempo];
    this.left = next <= 0 ? RESTART : Math.round(next);
  };

  setTempo = (tempo: CountdownTempo) => (this.tempo = tempo);

  /** Arrows move the selection and the focus, wrapping, as in a radio group. */
  onLampKey = (event: KeyboardEvent) => {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const tempos = Object.keys(TEMPOS) as CountdownTempo[];
    const next =
      (tempos.indexOf(this.tempo) + step + tempos.length) % tempos.length;
    this.tempo = tempos[next]!;
    const group = (event.currentTarget as HTMLElement).parentElement!;
    (group.children[next] as HTMLElement).focus();
  };

  setPower = (power: CountdownPower) => (this.power = power);

  <template>
    <div
      class="eu-countdown-chassis"
      data-power={{this.power}}
      {{clock this.tick}}
      ...attributes
    >
      <div class="eu-cd-beam-top" aria-hidden="true"></div>
      <div class="eu-cd-grid">
        <div class="eu-cd-left">
          <div class="eu-cd-head">
            <span class="eu-cd-jp">活動限界まで</span>
            <span class="eu-cd-en">ACTIVE TIME REMAINING</span>
          </div>
          <EvaCountdownDigits
            @mins={{this.time.mins}}
            @secs={{this.time.secs}}
            @centis={{this.time.centis}}
          />
          <div
            class="eu-cd-lamps"
            role="radiogroup"
            aria-label="Countdown drain tempo"
          >
            {{#each this.lamps key="tempo" as |lamp|}}
              <button
                type="button"
                class="eu-cd-lamp"
                role="radio"
                aria-checked={{if lamp.checked "true" "false"}}
                tabindex={{lamp.tabindex}}
                {{on "keydown" this.onLampKey}}
                {{on "click" (fn this.setTempo lamp.tempo)}}
              >
                <span>{{lamp.label}}</span>
                <i class="eu-cd-lamp-bar" aria-hidden="true"></i>
              </button>
            {{/each}}
          </div>
        </div>
        <div class="eu-cd-right">
          <button
            type="button"
            class="eu-cd-power-box"
            data-lit={{if this.internal "true" "false"}}
            aria-pressed={{if this.internal "true" "false"}}
            {{on "click" (fn this.setPower "internal")}}
          >
            <span><strong>内部</strong><small>INTERNAL</small></span>
            <i class="eu-cd-stripes" aria-hidden="true"></i>
          </button>
          <div class="eu-cd-mid-plate">
            <strong>主電源供給システム</strong>
            <small>MAIN ENERGY SUPPLY SYSTEM</small>
          </div>
          <button
            type="button"
            class="eu-cd-power-box"
            data-lit={{if this.internal "false" "true"}}
            aria-pressed={{if this.internal "false" "true"}}
            {{on "click" (fn this.setPower "external")}}
          >
            <span><strong>外部</strong><small>EXTERNAL</small></span>
            <i class="eu-cd-stripes" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </div>
  </template>
}
