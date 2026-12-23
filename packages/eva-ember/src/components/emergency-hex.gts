import Component from '@glimmer/component';
import { guidFor } from '@ember/object/internals';
import { htmlSafe } from '@ember/template';

interface Signature {
  Args: {
    /**
     * The word across the middle; also the tile's accessible name.
     * @default 'EMERGENCY'
     */
    word?: string;
    /**
     * Width in px; the height follows.
     * @default 200
     */
    size?: number;
    /**
     * Plate colour in Original; Modern and Mono draw every tone alike.
     * @default 'red'
     */
    tone?: 'red' | 'amber' | 'grey';
    /**
     * Modern and Mono fill a lit tile instead of drawing it in outline.
     * @default false
     */
    lit?: boolean;
    /**
     * Flash hot once on mount and settle.
     * @default false
     */
    ignite?: boolean;
    /**
     * Film grain: true, false, or an amount from 0 to 1.
     * @default true (0.26)
     */
    grain?: boolean | number;
    /**
     * Hide from assistive technology (one tile of a wall).
     * @default false
     */
    decorative?: boolean;
  };
  /** The tile, an image named by the word unless `@decorative`. */
  Element: SVGSVGElement;
}

/** viewBox: a regular flat-top hexagon 200 wide, sqrt(3) * 100 tall. */
const HEX_W = 200;
const HEX_H = 100 * Math.sqrt(3);
const r1 = (n: number) => Math.round(n * 10) / 10;
const points = (list: [number, number][]) =>
  list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');

const HEX = points([
  [50, 0],
  [150, 0],
  [200, HEX_H / 2],
  [150, HEX_H],
  [50, HEX_H],
  [0, HEX_H / 2],
]);
// ▲ from 10% to 38% of the height, ▼ from 62% to 90%, both 30% of the width
const UP = points([
  [100, HEX_H * 0.1],
  [130, HEX_H * 0.38],
  [70, HEX_H * 0.38],
]);
const DOWN = points([
  [70, HEX_H * 0.62],
  [130, HEX_H * 0.62],
  [100, HEX_H * 0.9],
]);

/** 160 px of grey fractal noise, a data URI shared by every tile. */
const GRAIN =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n" x="0" y="0"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1"/><feComponentTransfer><feFuncR type="linear" slope="2.4" intercept="-0.7"/><feFuncG type="linear" slope="2.4" intercept="-0.7"/><feFuncB type="linear" slope="2.4" intercept="-0.7"/></feComponentTransfer></filter><rect width="160" height="160" filter="url(#n)"/></svg>`,
  );

export default class EvaEmergencyHex extends Component<Signature> {
  id = `${guidFor(this)}-grain`;

  get word() {
    return this.args.word ?? 'EMERGENCY';
  }

  get size() {
    return this.args.size ?? 200;
  }

  get height() {
    return r1((this.size * HEX_H) / HEX_W);
  }

  get amount() {
    const grain = this.args.grain ?? true;
    if (typeof grain === 'boolean') return grain ? 0.26 : 0;
    return Math.max(0, Math.min(1, grain));
  }

  get grainStyle() {
    return htmlSafe(`--hex-grain: ${this.amount}`);
  }

  get fill() {
    return `url(#${this.id})`;
  }

  <template>
    <svg
      class="eu-hex"
      data-tone={{if @tone @tone "red"}}
      data-lit={{if @lit ""}}
      data-ignite={{if @ignite ""}}
      data-bloom="text"
      width={{this.size}}
      height={{this.height}}
      viewBox="0 0 200 173.2"
      role={{unless @decorative "img"}}
      aria-label={{unless @decorative this.word}}
      aria-hidden={{if @decorative "true"}}
      ...attributes
    >
      {{#if this.amount}}
        <defs>
          <pattern
            id={{this.id}}
            patternUnits="userSpaceOnUse"
            width="90"
            height="90"
          >
            <image
              href={{GRAIN}}
              width="90"
              height="90"
              preserveAspectRatio="none"
            />
          </pattern>
        </defs>
      {{/if}}
      <polygon class="eu-hex-plate" points={{HEX}} />
      <polygon class="eu-hex-mark" points={{UP}} />
      <polygon class="eu-hex-mark" points={{DOWN}} />
      <text
        class="eu-hex-word"
        x="100"
        y="86.6"
        text-anchor="middle"
        dominant-baseline="central"
        textLength="164"
        lengthAdjust="spacingAndGlyphs"
      >{{this.word}}</text>
      {{#if this.amount}}
        <polygon
          class="eu-hex-grain"
          points={{HEX}}
          fill={{this.fill}}
          style={{this.grainStyle}}
        />
      {{/if}}
    </svg>
  </template>
}
