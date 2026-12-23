import { LinkTo } from '@ember/routing';
import { pageTitle } from 'ember-page-title';
import { asset } from '../../asset.ts';
import DocCode from '../../components/doc-code.gts';
import Prose from '../../components/doc-prose.gts';
import page from '../../docs/class-names.generated.json';

const headingClass = 'text-sm uppercase tracking-widest text-primary';
const listClass = 'divide-y divide-base-300 border-y border-base-300';
const nameClass = '[font-family:var(--eva-mono)] font-bold break-words';
const labelClass = 'text-base-content/60';
const codeClass = '[font-family:var(--eva-mono)] break-words';

<template>
  {{pageTitle page.title}}
  <article class="min-w-0 space-y-8 [&_p]:max-w-2xl" data-class-names>
    <header class="space-y-2">
      <h2
        class="text-xl font-bold uppercase tracking-widest"
      >{{page.title}}</h2>
      <p>{{page.summary}}</p>
      {{#each page.intro as |text|}}
        <p><Prose @text={{text}} /></p>
      {{/each}}
      <p><a class="link link-primary" href={{asset "docs/class-names.md"}}>This
          page as markdown</a></p>
    </header>

    <section class="min-w-0 space-y-3" data-class-group="aliases">
      <h3 class={{headingClass}}>Aliases of a daisyUI class</h3>
      <ul class={{listClass}}>
        {{#each page.aliases as |entry|}}
          <li class="space-y-1 py-2" data-class={{entry.name}}>
            <p><code class={{nameClass}}>{{entry.name}}</code>
              <span class={{labelClass}}>is</span>
              <code class={{codeClass}}>{{entry.daisy}}</code></p>
            <p><Prose @text={{entry.description}} /></p>
            <p><span class={{labelClass}}>Looks different in the Eva themes:</span>
              <Prose @text={{entry.differs}} /></p>
          </li>
        {{/each}}
      </ul>
    </section>

    <section class="min-w-0 space-y-3" data-class-group="variants">
      <h3 class={{headingClass}}>Extra variants of a daisyUI component</h3>
      <ul class={{listClass}}>
        {{#each page.variants as |entry|}}
          <li class="space-y-1 py-2" data-class={{entry.name}}>
            <p><code class={{nameClass}}>{{entry.name}}</code>
              <span class={{labelClass}}>on</span>
              <code class={{codeClass}}>{{entry.component}}</code></p>
            <p><Prose @text={{entry.description}} /></p>
            <p><span class={{labelClass}}>Nearest daisyUI:</span>
              <Prose @text={{entry.nearest}} /></p>
          </li>
        {{/each}}
      </ul>
    </section>

    <section class="min-w-0 space-y-3" data-port-css>
      <h3 class={{headingClass}}>CSS for the standard daisyUI themes</h3>
      <p><Prose @text={{page.port}} /></p>
      <DocCode @code={{page.block}} @label="CSS for standard daisyUI themes" />
    </section>

    <section class="min-w-0 space-y-5" data-class-group="parts">
      <h3 class={{headingClass}}>Eva-only parts</h3>
      {{#each page.parts as |part|}}
        <section class="min-w-0 space-y-2">
          <h4
            class="text-sm uppercase tracking-widest text-base-content/60"
          >{{part.component}}</h4>
          <p><LinkTo
              @route="docs.component"
              @model={{part.docs}}
              class="link link-primary"
            >{{part.component}} component page</LinkTo></p>
          <ul class={{listClass}}>
            {{#each part.classes as |entry|}}
              <li class="space-y-1 py-2" data-class={{entry.name}}>
                <p><code class={{nameClass}}>{{entry.name}}</code></p>
                <p><Prose @text={{entry.description}} /></p>
                <p><span class={{labelClass}}>Belongs on:</span>
                  <Prose @text={{entry.on}} /></p>
                <p><span class={{labelClass}}>Reads:</span>
                  {{#each entry.reads as |variable|}}
                    <code class={{codeClass}}>{{variable}}</code>
                  {{else}}
                    no Eva variables
                  {{/each}}</p>
              </li>
            {{/each}}
          </ul>
        </section>
      {{/each}}
    </section>

    <section class="min-w-0 space-y-2" data-port-variables>
      <h3 class={{headingClass}}>Variables a port needs to define</h3>
      <p><Prose @text={{page.variables}} /></p>
      {{#each page.needed as |group|}}
        <p><span class={{labelClass}}>{{group.title}}:</span>
          {{#each group.names as |variable|}}
            <code class={{codeClass}}>{{variable}}</code>
          {{/each}}</p>
      {{/each}}
    </section>

    <section class="min-w-0 space-y-2">
      <h3 class={{headingClass}}>Not listed</h3>
      <p><Prose @text={{page.internal}} /></p>
    </section>
  </article>
</template>
