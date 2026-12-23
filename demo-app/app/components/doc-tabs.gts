import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import Component from '@glimmer/component';

export interface DocTab {
  id: string;
  label: string;
  /** The id of the panel this tab shows. */
  panel: string;
}

export const tabId = (panel: string, id: string) => `${panel}-tab-${id}`;

const eq = (a: string, b: string) => a === b;

/**
 * Eva's tabs with the keyboard of the ARIA tabs pattern: one tab stop, and the
 * arrow, Home and End keys move and select.
 */
export default class DocTabs extends Component<{
  Args: {
    name: string;
    label: string;
    tabs: DocTab[];
    selected: string;
    onSelect: (id: string) => void;
  };
}> {
  key = (index: number, event: Event) => {
    const { tabs, onSelect } = this.args;
    const { key } = event as KeyboardEvent;
    const to = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: tabs.length - 1,
    }[key];
    if (to === undefined) return;
    event.preventDefault();
    const next = (to + tabs.length) % tabs.length;
    onSelect(tabs[next]!.id);
    const list = (event.target as HTMLElement).parentElement!;
    (list.children[next] as HTMLElement).focus();
  };

  <template>
    <div
      class="tabs tabs-box w-fit max-w-full"
      role="tablist"
      aria-label={{@label}}
      data-doc-tabs={{@name}}
    >
      {{#each @tabs key="id" as |tab index|}}
        <button
          type="button"
          role="tab"
          class="tab touch-manipulation [-webkit-tap-highlight-color:transparent]"
          id={{tabId tab.panel tab.id}}
          aria-controls={{tab.panel}}
          aria-selected={{if (eq tab.id @selected) "true" "false"}}
          tabindex={{if (eq tab.id @selected) "0" "-1"}}
          {{on "click" (fn @onSelect tab.id)}}
          {{on "keydown" (fn this.key index)}}
        >{{tab.label}}</button>
      {{/each}}
    </div>
  </template>
}
