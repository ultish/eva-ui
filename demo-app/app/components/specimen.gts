import type { TOC } from '@ember/component/template-only';
import { LinkTo } from '@ember/routing';
import { hasDoc } from '../docs/pages.ts';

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
      {{#if (hasDoc @name)}}
        <LinkTo
          @route="component"
          @model={{@name}}
          class="text-xs uppercase tracking-widest underline text-primary touch-manipulation [-webkit-tap-highlight-color:transparent]"
          aria-label="How to use {{@title}}"
          data-doc-link
        >How to use</LinkTo>
      {{/if}}
    </div>
    {{yield}}
  </section>
</template> satisfies TOC<{
  Args: { name: string; title: string };
  Blocks: { default: [] };
}>;
