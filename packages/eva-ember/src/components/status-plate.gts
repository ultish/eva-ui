import Component from '@glimmer/component';

/** The state a plate shows. */
export type StatusTone = 'neutral' | 'ok' | 'warn' | 'alert';

const DEFAULT_LABEL: Record<StatusTone, string> = {
  neutral: 'STANDBY',
  ok: 'NOMINAL',
  warn: 'WARNING',
  alert: 'ALERT',
};

interface Signature {
  Args: {
    /**
     * Colour and default word.
     * @default 'neutral'
     */
    tone?: StatusTone;
    /**
     * Main text; defaults to a word for the tone. null hides it.
     * @default a word for the tone
     */
    label?: string | null;
    /** Secondary text after the label, e.g. "同期". */
    labelJp?: string;
    /**
     * role="status" with aria-live="polite"; false for a static badge.
     * @default true
     */
    live?: boolean;
  };
  /** The plate. */
  Element: HTMLDivElement;
}

export default class EvaStatusPlate extends Component<Signature> {
  get tone() {
    return this.args.tone ?? 'neutral';
  }

  get text() {
    const { label } = this.args;
    return label === undefined ? DEFAULT_LABEL[this.tone] : label;
  }

  get live() {
    return this.args.live ?? true;
  }

  <template>
    <div
      class="eu-sync-plate eu-sync-part"
      data-tone={{this.tone}}
      role={{if this.live "status"}}
      aria-live={{if this.live "polite"}}
      ...attributes
    >{{this.text}} {{#if @labelJp}}<i>{{@labelJp}}</i>{{/if}}</div>
  </template>
}
