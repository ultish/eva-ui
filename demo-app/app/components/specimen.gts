import type { TOC } from '@ember/component/template-only';
import { LinkTo } from '@ember/routing';
// only the slugs: the rest of the docs loads with the docs area (docs/load.ts)
import specimens from '../docs/specimens.json';

/** The page that covers a gallery specimen. */
const docFor = (specimen: string) =>
  (specimens as Record<string, string>)[specimen];

/**
 * One component's section on a gallery page. @name is the component's slug on
 * the live Eva site, which is how scripts/screenshots.mjs finds it. A component
 * with a page in app/docs links to it.
 */
export default <template>
  <section class="space-y-3" data-component={{@name}}>
    <div class="flex flex-wrap items-baseline justify-between gap-3">
      <h2
        class="text-sm uppercase tracking-widest text-base-content/60"
      >{{@title}}</h2>
      {{#let (docFor @name) as |slug|}}
        {{#if slug}}
          <LinkTo
            @route="docs.component"
            @model={{slug}}
            class="text-xs uppercase tracking-widest underline text-primary touch-manipulation [-webkit-tap-highlight-color:transparent]"
            aria-label="How to use {{@title}}"
            data-doc-link
          >How to use</LinkTo>
        {{/if}}
      {{/let}}
    </div>
    {{yield}}
  </section>
</template> satisfies TOC<{
  Args: { name: string; title: string };
  Blocks: { default: [] };
}>;
