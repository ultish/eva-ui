import { LinkTo } from '@ember/routing';
import type { TOC } from '@ember/component/template-only';
import type { DocPage, Member } from '../docs/pages.ts';
import DocCode from './doc-code.gts';

const AT = '@';

/**
 * `code` spans and [links](https://…) in the hand-written prose, which is
 * markdown in the .md files.
 */
const spans = (text: string) =>
  text.split('`').flatMap((part, i) =>
    i % 2 === 1
      ? [{ part, code: true, href: '' }]
      : part.split(/(\[[^\]]+\]\([^)]+\))/).map((piece) => {
          const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(piece);
          return {
            part: link?.[1] ?? piece,
            code: false,
            href: link?.[2] ?? '',
          };
        }),
  );

const Prose = <template>
  {{#each (spans @text) as |span|~}}
    {{~#if span.code~}}
      <code
        class="[font-family:var(--eva-mono)] break-words"
      >{{span.part}}</code>
    {{~else if span.href~}}
      <a class="link link-primary" href={{span.href}}>{{span.part}}</a>
    {{~else~}}
      {{span.part}}
    {{~/if~}}
  {{~/each}}
</template> satisfies TOC<{ Args: { text: string } }>;

const Heading = <template>
  <h3
    class="text-sm uppercase tracking-widest text-base-content/60"
  >{{yield}}</h3>
</template> satisfies TOC<{ Blocks: { default: [] } }>;

const Bullets = <template>
  <ul class="list-disc space-y-1 pl-5">
    {{#each @items as |item|}}<li><Prose @text={{item}} /></li>{{/each}}
  </ul>
</template> satisfies TOC<{ Args: { items: string[] } }>;

/** Names with their types and descriptions, stacked so they fit a phone. */
const Entries = <template>
  <dl class="space-y-3">
    {{#each @items as |item|}}
      <div data-api="{{@prefix}}{{item.name}}">
        <dt class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <code
            class="font-bold break-words [font-family:var(--eva-mono)] text-primary"
          >{{@prefix}}{{item.name}}</code>
          {{#if item.type}}
            <code
              class="min-w-0 text-xs break-words [font-family:var(--eva-mono)]"
            >{{item.type}}</code>
            {{#if @flags}}
              <span class="text-xs text-base-content/60">
                {{if item.required "required" "optional"}}
                {{#if item.default}}
                  · default
                  {{item.default}}
                {{/if}}
              </span>
            {{/if}}
          {{/if}}
        </dt>
        <dd><Prose @text={{item.description}} /></dd>
      </div>
    {{/each}}
  </dl>
</template> satisfies TOC<{
  Args: {
    items: (Partial<Member> & { name: string; description: string })[];
    prefix?: string;
    flags?: boolean;
  };
}>;

const Name = <template>
  <h4 class="font-bold break-words">{{yield}}</h4>
</template> satisfies TOC<{ Blocks: { default: [] } }>;

export default <template>
  <article class="min-w-0 space-y-8" data-doc={{@page.slug}}>
    <header class="space-y-1">
      <h2
        class="text-xl font-bold uppercase tracking-widest"
      >{{@page.title}}</h2>
      <p><Prose @text={{@page.summary}} />
        Package:
        <code
          class="[font-family:var(--eva-mono)]"
        >{{@page.package}}</code>.</p>
      <p><a class="link link-primary" href="/docs/{{@page.slug}}.md">This page
          as markdown</a></p>
    </header>

    <section class="space-y-3" data-doc-section="purpose">
      <Heading>When to use it</Heading>
      {{#each @page.purpose as |text|}}<p><Prose @text={{text}} /></p>{{/each}}
    </section>

    <section class="space-y-3" data-doc-section="install">
      <Heading>Install and setup</Heading>
      {{#each @page.install as |step|}}
        <p><Prose @text={{step.text}} /></p>
        <DocCode @code={{step.code}} @label="setup code" />
      {{/each}}
    </section>

    <section class="space-y-6" data-doc-section="examples">
      <Heading>Examples</Heading>
      {{#each @page.examples as |example|}}
        <div class="space-y-3" data-example={{example.file}}>
          <Name>{{example.title}}</Name>
          <p><Prose @text={{example.text}} /></p>
          <div class="grid gap-4 lg:grid-cols-2">
            <div class="min-w-0" data-example-preview>
              <example.component />
            </div>
            <DocCode
              @code={{example.source}}
              @label="source of {{example.title}}"
            />
          </div>
        </div>
      {{/each}}
    </section>

    <section class="space-y-4" data-doc-section="api">
      <Heading>API</Heading>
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
          <Entries @items={{entry.args}} @prefix={{AT}} @flags={{true}} />
        {{else}}
          <p>None.</p>
        {{/if}}
        {{#if entry.blocks.length}}
          <Name>Blocks</Name>
          <Entries @items={{entry.blocks}} />
        {{else}}
          <p>Blocks: none.</p>
        {{/if}}
        {{#if entry.element}}
          <p>
            <code class="[font-family:var(--eva-mono)]">...attributes</code>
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
        <Entries @items={{service.members}} />
      {{/each}}
      {{#each @page.api.classes as |entry|}}
        <Name>Class {{entry.name}}</Name>
        <p><Prose @text={{entry.description}} /></p>
        <p><code
            class="text-xs break-words [font-family:var(--eva-mono)]"
          >{{entry.signature}}</code></p>
        <Entries @items={{entry.members}} />
      {{/each}}
      {{#each @page.api.types as |type|}}
        <Name>Type {{type.name}}</Name>
        <p><Prose @text={{type.description}} /></p>
        {{#if type.definition}}
          <p><code
              class="text-xs break-words [font-family:var(--eva-mono)]"
            >{{type.definition}}</code></p>
        {{else}}
          <Entries @items={{type.members}} @flags={{true}} />
        {{/if}}
      {{/each}}
      {{#each @page.api.functions as |fn|}}
        <Name>Helper {{fn.name}}</Name>
        <p><code
            class="text-xs break-words [font-family:var(--eva-mono)]"
          >{{fn.signature}}</code></p>
        <p><Prose @text={{fn.description}} /></p>
      {{/each}}
    </section>

    <section class="space-y-3" data-doc-section="accessibility">
      <Heading>Accessibility and keyboard</Heading>
      <Bullets @items={{@page.accessibility}} />
    </section>

    <section class="space-y-3" data-doc-section="themes">
      <Heading>Themes</Heading>
      <Bullets @items={{@page.themes}} />
    </section>

    <section class="space-y-3" data-doc-section="related">
      <Heading>Related</Heading>
      <ul class="list-disc space-y-1 pl-5">
        {{#each @page.related as |related|}}
          <li>
            {{#if related.linked}}
              <LinkTo
                @route="component"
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
    </section>
  </article>
</template> satisfies TOC<{ Args: { page: DocPage } }>;
