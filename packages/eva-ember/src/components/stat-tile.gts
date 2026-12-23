import Component from '@glimmer/component';

/** The colour of the value. */
export type StatTone = 'default' | 'ok' | 'warn' | 'alert';

interface Signature {
  Args: {
    /** Key line, e.g. "SYNC RATIO". */
    label?: string;
    /** Secondary key text, smaller and muted. */
    labelJp?: string;
    /** The value, already formatted. */
    value?: string | number;
    /** Small text after the value, e.g. "%". */
    unit?: string;
    /** Small line under the value; "" keeps its height. */
    caption?: string;
    /**
     * Colours the value.
     * @default 'default'
     */
    tone?: StatTone;
  };
  /** The tile. */
  Element: HTMLDivElement;
}

const given = (v: unknown) => v !== undefined && v !== null;
const either = (a: unknown, b: unknown) => given(a) || given(b);

/** One labelled readout: a key line, a large value with unit, a caption. */
export default class EvaStatTile extends Component<Signature> {
  <template>
  <div
    class="eu-sync-ro eu-sync-part"
    data-tone={{if @tone @tone "default"}}
    ...attributes
  >
    {{#if (either @label @labelJp)}}
      <span class="eu-sync-ro-k">{{@label}}
        {{#if (given @labelJp)}}<i>{{@labelJp}}</i>{{/if}}</span>
    {{/if}}
    {{#if (either @value @unit)}}
      <span class="eu-sync-ro-v" data-bloom="text">
        {{#if (given @value)}}<b>{{@value}}</b>{{/if}}
        {{#if (given @unit)}}<small>{{@unit}}</small>{{/if}}
      </span>
    {{/if}}
    {{#if (given @caption)}}
      <span class="eu-sync-ro-sub">{{@caption}}</span>
    {{/if}}
  </div>
</template>
}
