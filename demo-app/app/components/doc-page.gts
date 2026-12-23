import { concat, fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import type { TOC } from '@ember/component/template-only';
import type { DocPage, Member } from '../docs/pages.ts';
import { asset } from '../asset.ts';
import docTitle from '../modifiers/doc-title.ts';
import DocCode from './doc-code.gts';
import DocPreview from './doc-preview.gts';
import Prose from './doc-prose.gts';

const AT = '@';

const SECTIONS = {
  purpose: 'When to use it',
  install: 'Install and setup',
  import: 'Import',
  usage: 'Basic usage',
  api: 'API',
  accessibility: 'Accessibility and keyboard',
  themes: 'Themes',
  related: 'Related',
} as const;

const TOC_LINKS = Object.entries(SECTIONS).map(([id, title]) => ({
  id,
  title,
}));

const titleOf = (id: keyof typeof SECTIONS) => SECTIONS[id];

/**
 * Goes to a section and puts its address in the URL, without adding a history
 * entry: Back leaves the page, and lands where the reader came from.
 */
function goTo(id: string, event: Event) {
  const { button, metaKey, ctrlKey, shiftKey } = event as MouseEvent;
  if (button || metaKey || ctrlKey || shiftKey) return;
  event.preventDefault();
  const { pathname, search } = window.location;
  history.replaceState(history.state, '', `${pathname}${search}#${id}`);
  const section = document.getElementById(id)!;
  section.focus({ preventScroll: true });
  section.scrollIntoView();
}

/** One section of the how-to-use part, reachable as #id. */
const Section = <template>
  <section
    id={{@id}}
    tabindex="-1"
    class="min-w-0 scroll-mt-4 space-y-4"
    data-doc-section={{@id}}
  >
    <h4 class="text-sm uppercase tracking-widest text-base-content/60">{{titleOf
        @id
      }}</h4>
    {{yield}}
  </section>
</template> satisfies TOC<{
  Args: { id: keyof typeof SECTIONS };
  Blocks: { default: [] };
}>;

const Part = <template>
  <h3
    class="text-lg font-bold uppercase tracking-widest text-primary"
  >{{yield}}</h3>
</template> satisfies TOC<{ Blocks: { default: [] } }>;

const first = <T,>(items: T[]) => items[0]!;

const Bullets = <template>
  <ul class="list-disc space-y-1 pl-5">
    {{#each @items as |item|}}<li><Prose @text={{item}} /></li>{{/each}}
  </ul>
</template> satisfies TOC<{ Args: { items: string[] } }>;

const head = 'text-left align-top';
const cell = 'align-top @max-2xl:block @max-2xl:!border-0 @max-2xl:!py-1';

/**
 * Names with their types and descriptions: a table where the column is wide
 * enough, and one block per name where it is not.
 */
const Entries = <template>
  <div class="min-w-0 @container">
    <table class="table w-full @max-2xl:block">
      <thead class="border-b @max-2xl:hidden">
        <tr>
          <th scope="col" class={{head}}>Name</th>
          {{#if @typed}}<th scope="col" class={{head}}>Type</th>{{/if}}
          {{#if @flags}}<th scope="col" class={{head}}>Default</th>{{/if}}
          <th scope="col" class={{head}}>Description</th>
        </tr>
      </thead>
      <tbody class="w-full @max-2xl:block">
        {{#each @items as |item|}}
          <tr
            class="align-top @max-2xl:block @max-2xl:py-1"
            data-api="{{@prefix}}{{item.name}}"
          >
            <th scope="row" class="{{cell}} text-left"><code
                class="font-bold break-words [font-family:var(--eva-mono)] text-primary"
              >{{@prefix}}{{item.name}}</code></th>
            {{#if @typed}}
              <td class={{cell}}><code
                  class="break-words [font-family:var(--eva-mono)]"
                >{{item.type}}</code></td>
            {{/if}}
            {{#if @flags}}
              <td class="{{cell}} text-base-content/60">
                {{if item.required "required" "optional"}}
                {{#if item.default}}
                  · default
                  {{item.default}}
                {{/if}}
              </td>
            {{/if}}
            <td class="{{cell}} break-words"><Prose
                @text={{item.description}}
              /></td>
          </tr>
        {{/each}}
      </tbody>
    </table>
  </div>
</template> satisfies TOC<{
  Args: {
    items: (Partial<Member> & { name: string; description: string })[];
    prefix?: string;
    typed?: boolean;
    flags?: boolean;
  };
}>;

const Name = <template>
  <h5 class="font-bold break-words">{{yield}}</h5>
</template> satisfies TOC<{ Blocks: { default: [] } }>;

export default <template>
  <article class="min-w-0 space-y-8" data-doc={{@page.slug}}>
    <header class="space-y-1">
      <h2
        class="text-xl font-bold uppercase tracking-widest"
        tabindex="-1"
        {{docTitle @page.slug}}
      >{{@page.title}}</h2>
      <p><Prose @text={{@page.summary}} />
        Package:
        <code
          class="[font-family:var(--eva-mono)]"
        >{{@page.package}}</code>.</p>
      <p class="flex flex-wrap gap-x-4">
        <a
          class="link link-primary"
          href="#purpose"
          {{on "click" (fn goTo "purpose")}}
        >How to use</a>
        <a
          class="link link-primary"
          href={{asset (concat "docs/" @page.slug ".md")}}
        >This page as markdown</a>
      </p>
    </header>

    <section class="space-y-3" data-doc-part="preview">
      <Part>Preview</Part>
      <DocPreview @examples={{@page.examples}} />
    </section>

    <div
      class="space-y-4 border-t-2 border-base-300 pt-6"
      data-doc-part="usage"
    >
      <Part>How to use</Part>
      <div class="grid gap-8 xl:grid-cols-[minmax(0,1fr)_12rem]">
        <nav
          aria-label="On this page"
          class="text-xs uppercase tracking-widest xl:sticky xl:top-4 xl:order-last xl:self-start"
        >
          <ul class="flex flex-wrap gap-x-4 gap-y-2 xl:flex-col">
            {{#each TOC_LINKS as |link|}}
              <li><a
                  class="link link-primary touch-manipulation [-webkit-tap-highlight-color:transparent]"
                  href="#{{link.id}}"
                  {{on "click" (fn goTo link.id)}}
                >{{link.title}}</a></li>
            {{/each}}
          </ul>
        </nav>

        <div class="min-w-0 space-y-8">
          <Section @id="purpose">
            {{#each @page.purpose as |text|}}<p><Prose
                  @text={{text}}
                /></p>{{/each}}
          </Section>

          <Section @id="install">
            {{#each @page.install as |step|}}
              <p><Prose @text={{step.text}} /></p>
              <DocCode @code={{step.code}} @label="setup code" />
            {{/each}}
          </Section>

          <Section @id="import">
            {{#if @page.imports}}
              <DocCode @code={{@page.imports}} @label="import statements" />
            {{else}}
              <p>Nothing to import: it is plain markup, styled by the stylesheet
                from Install and setup.</p>
            {{/if}}
          </Section>

          <Section @id="usage">
            {{#let (first @page.examples) as |example|}}
              <p>The source of the “{{example.title}}” example.
                <Prose @text={{example.text}} /></p>
              <DocCode @code={{example.source}} @label="basic usage code" />
            {{/let}}
          </Section>

          <Section @id="api">
            {{#if @page.css}}
              {{#if @page.css.classes.length}}
                <Name>Classes</Name>
                <Entries @items={{@page.css.classes}} />
              {{/if}}
              {{#if @page.css.markup.length}}
                <Name>Required markup</Name>
                <Bullets @items={{@page.css.markup}} />
              {{/if}}
              {{#if @page.css.attributes.length}}
                <Name>Data and ARIA attributes</Name>
                <Entries @items={{@page.css.attributes}} />
              {{/if}}
              {{#if @page.css.variables.length}}
                <Name>CSS variables</Name>
                <Entries @items={{@page.css.variables}} />
              {{/if}}
            {{/if}}
            {{#each @page.api.components as |entry|}}
              <Name>&lt;{{entry.name}}&gt; arguments</Name>
              {{#if entry.args.length}}
                <Entries
                  @items={{entry.args}}
                  @prefix={{AT}}
                  @typed={{true}}
                  @flags={{true}}
                />
              {{else}}
                <p>None.</p>
              {{/if}}
              {{#if entry.blocks.length}}
                <Name>Blocks</Name>
                <Entries @items={{entry.blocks}} @typed={{true}} />
              {{else}}
                <p>Blocks: none.</p>
              {{/if}}
              {{#if entry.element}}
                <p>
                  <code
                    class="[font-family:var(--eva-mono)]"
                  >...attributes</code>
                  goes to an
                  <code
                    class="break-words [font-family:var(--eva-mono)]"
                  >{{entry.element.type}}</code>:
                  <Prose @text={{entry.element.description}} />
                </p>
              {{/if}}
            {{/each}}
            {{#each @page.api.services as |service|}}
              <Name>{{service.key}} service ({{service.name}})</Name>
              <p><Prose @text={{service.description}} /></p>
              <Entries @items={{service.members}} @typed={{true}} />
            {{/each}}
            {{#each @page.api.classes as |entry|}}
              <Name>Class {{entry.name}}</Name>
              <p><Prose @text={{entry.description}} /></p>
              <p><code
                  class="text-xs break-words [font-family:var(--eva-mono)]"
                >{{entry.signature}}</code></p>
              <Entries @items={{entry.members}} @typed={{true}} />
            {{/each}}
            {{#each @page.api.types as |type|}}
              <Name>Type {{type.name}}</Name>
              <p><Prose @text={{type.description}} /></p>
              {{#if type.definition}}
                <p><code
                    class="text-xs break-words [font-family:var(--eva-mono)]"
                  >{{type.definition}}</code></p>
              {{else}}
                <Entries
                  @items={{type.members}}
                  @typed={{true}}
                  @flags={{true}}
                />
              {{/if}}
            {{/each}}
            {{#each @page.api.functions as |fn|}}
              <Name>Helper {{fn.name}}</Name>
              <p><code
                  class="text-xs break-words [font-family:var(--eva-mono)]"
                >{{fn.signature}}</code></p>
              <p><Prose @text={{fn.description}} /></p>
            {{/each}}
          </Section>

          <Section @id="accessibility">
            <Bullets @items={{@page.accessibility}} />
          </Section>

          <Section @id="themes">
            <Bullets @items={{@page.themes}} />
          </Section>

          <Section @id="related">
            <ul class="list-disc space-y-1 pl-5">
              {{#each @page.related as |related|}}
                <li>
                  {{#if related.linked}}
                    <LinkTo
                      @route="docs.component"
                      @model={{related.slug}}
                      class="link link-primary"
                    >{{related.name}}</LinkTo>:
                  {{else}}
                    {{related.name}}:
                  {{/if}}
                  <Prose @text={{related.note}} />
                </li>
              {{/each}}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  </article>
</template> satisfies TOC<{ Args: { page: DocPage } }>;
