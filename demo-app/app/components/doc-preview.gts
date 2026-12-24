import { array, concat } from '@ember/helper';
import { guidFor } from '@ember/object/internals';
import type { ComponentLike } from '@glint/template';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import DocCode from './doc-code.gts';
import Prose from './doc-prose.gts';
import DocTabs, { tabId } from './doc-tabs.gts';

interface Example {
  file: string;
  title: string;
  text: string;
  component: ComponentLike;
  source: string;
}

const not = (value: boolean) => !value;

/**
 * One live example at a time, with a switcher when there are several, and its
 * source behind the Code tab. The example stays mounted behind Code, so what
 * the reader did to it is still there.
 */
export default class DocPreview extends Component<{
  Args: { examples: Example[] };
}> {
  id = guidFor(this);
  @tracked file = this.args.examples[0]!.file;
  @tracked view = 'preview';

  get example() {
    return this.args.examples.find((example) => example.file === this.file)!;
  }

  get several() {
    return this.args.examples.length > 1;
  }

  get exampleTabs() {
    return this.args.examples.map((example) => ({
      id: example.file,
      label: example.title,
      panel: `${this.id}-example`,
    }));
  }

  get viewTabs() {
    return [
      { id: 'preview', label: 'Preview', panel: `${this.id}-preview` },
      { id: 'code', label: 'Code', panel: `${this.id}-code` },
    ];
  }

  get showsCode() {
    return this.view === 'code';
  }

  selectExample = (file: string) => (this.file = file);
  selectView = (view: string) => (this.view = view);

  <template>
    {{#if this.several}}
      <DocTabs
        @name="examples"
        @label="Examples"
        @tabs={{this.exampleTabs}}
        @selected={{this.file}}
        @onSelect={{this.selectExample}}
      />
    {{/if}}
    <div
      id="{{this.id}}-example"
      class="min-w-0 space-y-3"
      role={{if this.several "tabpanel"}}
      aria-labelledby={{if
        this.several
        (tabId (concat this.id "-example") this.file)
      }}
      data-example={{this.example.file}}
    >
      <div class="flex flex-wrap items-end justify-between gap-3">
        <p class="min-w-0"><strong>{{this.example.title}}.</strong>
          <Prose @text={{this.example.text}} /></p>
        <div class="ml-auto">
          <DocTabs
            @name="view"
            @label="Preview or code"
            @tabs={{this.viewTabs}}
            @selected={{this.view}}
            @onSelect={{this.selectView}}
          />
        </div>
      </div>
      {{#each (array this.example) key="file" as |example|}}
        <div
          id="{{this.id}}-preview"
          class="min-w-0 border border-(--eu-border) p-4"
          role="tabpanel"
          aria-labelledby={{tabId (concat this.id "-preview") "preview"}}
          hidden={{this.showsCode}}
          data-example-preview
        >
          <example.component />
        </div>
        <div
          id="{{this.id}}-code"
          role="tabpanel"
          aria-labelledby={{tabId (concat this.id "-code") "code"}}
          hidden={{not this.showsCode}}
        >
          <DocCode
            @code={{example.source}}
            @label="source of {{example.title}}"
          />
        </div>
      {{/each}}
    </div>
  </template>
}
