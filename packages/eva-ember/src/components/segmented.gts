import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import Component from '@glimmer/component';
import { focusSibling, rovingIndex } from '../roving.ts';

export interface SegmentOption {
  value: string;
  label: string;
  tone?: 'mint' | 'alert';
}

interface Signature {
  Args: {
    /** Names the radio group. */
    label: string;
    options: SegmentOption[];
    value: string;
    onChange: (value: string) => void;
  };
  Element: HTMLDivElement;
}

/** One choice of a few: a radio group that is one Tab stop, arrows select. */
export default class EvaSegmented extends Component<Signature> {
  get items() {
    const { options, value } = this.args;
    const tabStop = Math.max(
      0,
      options.findIndex((option) => option.value === value),
    );
    return options.map((option, index) => ({
      ...option,
      checked: option.value === value ? 'true' : 'false',
      tabindex: index === tabStop ? '0' : '-1',
    }));
  }

  keydown = (index: number, event: KeyboardEvent) => {
    const next = rovingIndex(event.key, index, this.args.options.length);
    if (next === undefined) return;
    event.preventDefault();
    focusSibling(event.currentTarget, next);
    this.args.onChange(this.args.options[next]!.value);
  };

  <template>
    <div class="eva-seg" role="radiogroup" aria-label={{@label}} ...attributes>
      {{#each this.items key="value" as |item index|}}
        <button
          type="button"
          role="radio"
          class="eva-seg-item"
          aria-checked={{item.checked}}
          tabindex={{item.tabindex}}
          data-tone={{item.tone}}
          {{on "click" (fn @onChange item.value)}}
          {{on "keydown" (fn this.keydown index)}}
        >{{item.label}}</button>
      {{/each}}
    </div>
  </template>
}
