import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { focusSibling, rovingIndex } from '../roving.ts';

export interface ToggleOption {
  value: string;
  label: string;
}

interface Signature {
  Args: {
    /** Names the group. */
    label: string;
    options: ToggleOption[];
    /** The pressed values. */
    value: string[];
    onChange: (value: string[]) => void;
  };
  Element: HTMLDivElement;
}

/**
 * Buttons that are each pressed or not. One Tab stop, as in Eva: arrows, Home
 * and End move between them, Space or Enter presses.
 */
export default class EvaToggleGroup extends Component<Signature> {
  @tracked tabStop = 0;

  get items() {
    return this.args.options.map((option, index) => ({
      ...option,
      pressed: this.args.value.includes(option.value) ? 'true' : 'false',
      tabindex: index === this.tabStop ? '0' : '-1',
    }));
  }

  toggle = (value: string) => {
    const pressed = this.args.value;
    this.args.onChange(
      pressed.includes(value)
        ? pressed.filter((other) => other !== value)
        : [...pressed, value],
    );
  };

  focused = (index: number) => (this.tabStop = index);

  keydown = (index: number, event: KeyboardEvent) => {
    const { length } = this.args.options;
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? length - 1
          : rovingIndex(event.key, index, length);
    if (next === undefined) return;
    event.preventDefault();
    focusSibling(event.currentTarget, next);
  };

  <template>
    <div
      class="flex flex-wrap gap-1.5"
      role="group"
      aria-label={{@label}}
      ...attributes
    >
      {{#each this.items key="value" as |item index|}}
        <button
          type="button"
          class="btn"
          aria-pressed={{item.pressed}}
          tabindex={{item.tabindex}}
          {{on "click" (fn this.toggle item.value)}}
          {{on "focus" (fn this.focused index)}}
          {{on "keydown" (fn this.keydown index)}}
        >{{item.label}}</button>
      {{/each}}
    </div>
  </template>
}
