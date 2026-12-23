import Component from '@glimmer/component';
import { modifier } from 'ember-modifier';
import type { TOC } from '@ember/component/template-only';
import { styleVars, type StyleVar } from '../style-vars.ts';

/** Which of the three alarm cards. */
export type AlertFlashVariant = 'emergency' | 'danger' | 'alert';

interface Signature {
  Args: {
    /**
     * Which alarm card: the hex-plate emergency, the red danger or the amber alert.
     * @default 'emergency'
     */
    variant?: AlertFlashVariant;
    /**
     * Shown or not; a change to true restarts the card.
     * @default true
     */
    open?: boolean;
    /**
     * The big word; defaults to the variant name in capitals.
     * @default 'EMERGENCY', 'DANGER' or 'ALERT', by variant
     */
    word?: string;
    /**
     * The kanji on the plates.
     * @default '非常事態', '危険' or '警報', by variant
     */
    jp?: string;
    /**
     * The danger corner tags and the alert caution bar.
     * @default 'EMERGENCY', 'ALERT' or 'CAUTION', by variant
     */
    tag?: string;
    /**
     * Word lengths scrolled per second; 0 holds the word still.
     * @default 0.55, 0.18 or 0.3, by variant
     */
    speed?: number;
    /**
     * One still word in the middle, or the word scrolling across the band.
     * @default 'marquee'
     */
    align?: 'marquee' | 'center';
    /**
     * Blinks per second, held between 0.2 and 3.
     * @default 2, 2 or 1, by variant
     */
    rate?: number;
    /** `onDone` is called after this many ms. 0 or omitted: the card stays. */
    duration?: number;
    /** Called when `@duration` ends, and on Escape when the card is full screen. Set `@open` to false in it. */
    onDone?: () => void;
    /**
     * Draw inside the parent box instead of over the whole screen.
     * @default false
     */
    contained?: boolean;
  };
  /** The card, `role="alert"`, named by the word and the kanji. */
  Element: HTMLDivElement;
}

const DEFAULTS = {
  emergency: { word: 'EMERGENCY', jp: '非常事態', tag: 'EMERGENCY', speed: 0.55, rate: 2 },
  danger: { word: 'DANGER', jp: '危険', tag: 'ALERT', speed: 0.18, rate: 2 },
  alert: { word: 'ALERT', jp: '警報', tag: 'CAUTION', speed: 0.3, rate: 1 },
} as const;

/** Photosensitivity guidance. */
const MAX_RATE = 3;

/**
 * The card's life while it is shown: the close timer and, full screen, a page
 * that holds still and can be dismissed with Escape.
 */
const lifecycle = modifier(
  (
    _element: Element,
    _positional: [],
    {
      duration,
      onDone,
      contained,
    }: { duration?: number; onDone?: () => void; contained?: boolean },
  ) => {
    const timer = duration
      ? window.setTimeout(() => onDone?.(), duration)
      : undefined;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDone?.();
    };
    if (!contained) {
      root.style.overflow = 'hidden';
      window.addEventListener('keydown', onKey);
    }
    return () => {
      window.clearTimeout(timer);
      if (!contained) {
        root.style.overflow = overflow;
        window.removeEventListener('keydown', onKey);
      }
    };
  },
);

/** The tempo variables, kept beside any style the caller gives the card. */
const vars = modifier((element: HTMLElement, [values]: [StyleVar[]]) => {
  const style = styleVars(element);
  style.set(values);
  return () => style.destroy();
});

const Card: TOC<{ Args: { card: EvaAlertFlash }; Element: HTMLDivElement }> = <template>
  <div
    class="eu-af"
    role="alert"
    aria-label="{{@card.word}} {{@card.jp}}"
    data-variant={{@card.variant}}
    data-contained={{if @card.args.contained ""}}
    data-bloom-cover={{unless @card.args.contained ""}}
    data-still={{if @card.still ""}}
    data-align={{if @card.centered "center"}}
    {{vars @card.vars}}
    {{lifecycle
      duration=@card.args.duration
      onDone=@card.args.onDone
      contained=@card.args.contained
    }}
    ...attributes
  >
    {{#if @card.isEmergency}}
      <div class="eu-af-row">
        <div class="eu-af-chev eu-af-blinker" data-dir="up"></div>
        <div class="eu-af-plates">
          {{#each @card.plates key="@index" as |jp|}}
            <span class="eu-af-plate" data-bloom="text">{{jp}}</span>
          {{/each}}
        </div>
      </div>
      <div class="eu-af-band" data-bloom>
        <div class="eu-af-track">
          {{#each @card.words key="@index" as |word|}}
            <span class="eu-af-word" data-bloom="text">{{word}}</span>
          {{/each}}
        </div>
      </div>
      <div class="eu-af-row">
        <div class="eu-af-chev eu-af-blinker" data-dir="down"></div>
        <div class="eu-af-plates">
          {{#each @card.plates key="@index" as |jp|}}
            <span class="eu-af-plate" data-bloom="text">{{jp}}</span>
          {{/each}}
        </div>
      </div>
    {{else if @card.isDanger}}
      <span class="eu-af-tag eu-af-blinker" data-corner="tl">{{@card.tag}}</span>
      <div class="eu-af-plates eu-af-plates-solo" data-side="top">
        <span class="eu-af-plate" data-bloom="text">{{@card.jp}}</span>
      </div>
      <div class="eu-af-band" data-bloom>
        {{! the word blinks while its track scrolls: two elements, so neither
            animation overrides the other }}
        <div class="eu-af-blinker">
          <div class="eu-af-track">
            {{#each @card.words key="@index" as |word|}}
              <span class="eu-af-word" data-bloom="text">{{word}}</span>
            {{/each}}
          </div>
        </div>
      </div>
      <div class="eu-af-plates eu-af-plates-solo" data-side="bottom">
        <span class="eu-af-plate" data-bloom="text">{{@card.jp}}</span>
      </div>
      <span class="eu-af-tag eu-af-blinker" data-corner="br">{{@card.tag}}</span>
    {{else}}
      <div class="eu-af-tape" data-bloom>
        <span class="eu-af-diamond" data-bloom></span>
      </div>
      <div class="eu-af-band" data-bloom>
        <div class="eu-af-fader">
          <div class="eu-af-track">
            {{#each @card.words key="@index" as |word|}}
              <span class="eu-af-word" data-bloom="text">{{word}}</span>
            {{/each}}
          </div>
        </div>
        <div class="eu-af-caution" aria-hidden="true">
          <span class="eu-af-caution-bar" data-bloom></span>
          <span class="eu-af-caution-tag" data-bloom="text">{{@card.tag}}</span>
        </div>
      </div>
      <div class="eu-af-tape" data-bloom>
        <span class="eu-af-diamond" data-bloom></span>
      </div>
    {{/if}}
  </div>
</template>;

export default class EvaAlertFlash extends Component<Signature> {
  body = document.body;

  get open() {
    return this.args.open ?? true;
  }

  get variant() {
    return this.args.variant ?? 'emergency';
  }

  get defaults() {
    return DEFAULTS[this.variant];
  }

  get word() {
    return this.args.word ?? this.defaults.word;
  }

  get jp() {
    return this.args.jp ?? this.defaults.jp;
  }

  get tag() {
    return this.args.tag ?? this.defaults.tag;
  }

  get speed() {
    return Math.max(0, this.args.speed ?? this.defaults.speed);
  }

  get centered() {
    return this.args.align === 'center';
  }

  get still() {
    return this.speed === 0 || this.centered;
  }

  get words() {
    return new Array<string>(this.centered ? 1 : 6).fill(this.word);
  }

  get plates() {
    return new Array<string>(8).fill(this.jp);
  }

  get isEmergency() {
    return this.variant === 'emergency';
  }

  get isDanger() {
    return this.variant === 'danger';
  }

  get vars(): StyleVar[] {
    const hz = Math.min(
      MAX_RATE,
      Math.max(0.2, this.args.rate ?? this.defaults.rate),
    );
    const scroll = this.speed > 0 ? `${(1 / this.speed).toFixed(3)}s` : '0s';
    return [
      ['--af-blink', `${(1 / hz).toFixed(3)}s`],
      ['--af-scroll', scroll],
    ];
  }

  <template>
    {{#if this.open}}
      {{#if @contained}}
        <Card @card={{this}} ...attributes />
      {{else}}
        {{#in-element this.body insertBefore=null}}
          <Card @card={{this}} ...attributes />
        {{/in-element}}
      {{/if}}
    {{/if}}
  </template>
}
