import { on } from '@ember/modifier';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';

/** Copies with the Clipboard API, which a page served over plain http lacks. */
async function copy(text: string) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  const area = document.createElement('textarea');
  area.value = text;
  document.body.append(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  if (!copied) throw new Error('copy refused');
}

/** A block of source with its copy button. */
export default class DocCode extends Component<{
  Args: { code: string; label: string };
}> {
  @tracked status = '';

  copy = async () => {
    try {
      await copy(this.args.code);
      this.status = 'Copied';
    } catch {
      this.status = 'Copy failed: select the text instead';
    }
  };

  <template>
    <div class="min-w-0 space-y-2" data-source>
      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          class="btn"
          aria-label="Copy {{@label}}"
          data-copy
          {{on "click" this.copy}}
        >Copy</button>
        <span
          class="text-xs text-base-content/60"
          role="status"
          data-copy-status
        >{{this.status}}</span>
      </div>
      {{! scrolls sideways by itself, so keyboard users must be able to focus it }}
      {{! template-lint-disable no-nested-interactive }}
      <pre
        class="max-w-full overflow-x-auto border border-(--eu-border) bg-base-300 p-3 text-xs [font-family:var(--eva-mono)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-base-content"
        role="region"
        aria-label={{@label}}
        tabindex="0"
      ><code>{{@code}}</code></pre>
    </div>
  </template>
}
