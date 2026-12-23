import Component from '@glimmer/component';

interface Signature {
  Args: {
    /** Minutes, one character: a digit, "-" or " ". */
    mins: string;
    /** Seconds, two characters. */
    secs: string;
    /** Hundredths, two characters. */
    centis: string;
  };
  /** The SVG, an image named "M:SS.cc". */
  Element: SVGSVGElement;
}

/** Segments a to g as bits 0 to 6. */
const DIGITS: Record<string, number> = {
  '0': 0b0111111,
  '1': 0b0000110,
  '2': 0b1011011,
  '3': 0b1001111,
  '4': 0b1100110,
  '5': 0b1101101,
  '6': 0b1111101,
  '7': 0b0000111,
  '8': 0b1111111,
  '9': 0b1101111,
  '-': 0b1000000,
  ' ': 0b0000000,
};

const SEGMENTS = [
  '8,2 48,2 40,14 16,14',
  '51,5 54,10 54,46 47,49 41,42 42,16',
  '47,51 54,54 54,90 51,95 42,84 41,58',
  '16,86 40,86 48,98 8,98',
  '9,51 15,58 14,84 5,95 2,90 2,54',
  '5,5 14,16 15,42 9,49 2,46 2,10',
  '11,50 18,43 38,43 45,50 38,57 18,57',
];

const segments = (ch: string) =>
  SEGMENTS.map((points, i) => ({
    points,
    class: (DIGITS[ch] ?? 0) & (1 << i) ? 'eu-7seg-on' : 'eu-7seg-off',
  }));

const big = (x: number) => `translate(${x}, 0)`;
const small = (x: number) => `translate(${x}, 22) scale(0.78)`;

/** Beveled 7-segment MM:SS:cc numerals. */
export default class EvaCountdownDigits extends Component<Signature> {
  get label() {
    const { mins, secs, centis } = this.args;
    return `${mins}:${secs}.${centis}`;
  }

  get glyphs() {
    const { mins, secs, centis } = this.args;
    const digit = (transform: string, ch = '0') => ({
      transform,
      segments: segments(ch),
      colon: false,
    });
    const colon = (transform: string) => ({
      transform,
      segments: [],
      colon: true,
    });
    return [
      digit(big(6), mins[0]),
      colon(big(66)),
      digit(big(86), secs[0]),
      digit(big(150), secs[1]),
      colon(small(212)),
      digit(small(230), centis[0]),
      digit(small(280), centis[1]),
    ];
  }

  <template>
    <svg
      class="eu-cd-svg"
      data-bloom
      viewBox="0 0 338 104"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={{this.label}}
      ...attributes
    >
      <g transform="translate(8, 2) skewX(-5)">
        {{#each this.glyphs key="@index" as |glyph|}}
          <g transform={{glyph.transform}}>
            {{#if glyph.colon}}
              <circle cx="9" cy="31" r="5.2" class="eu-7seg-on" />
              <circle cx="9" cy="69" r="5.2" class="eu-7seg-on" />
            {{else}}
              {{#each glyph.segments key="points" as |segment|}}
                <polygon points={{segment.points}} class={{segment.class}} />
              {{/each}}
            {{/if}}
          </g>
        {{/each}}
      </g>
    </svg>
  </template>
}
