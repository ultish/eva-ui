import type { TOC } from '@ember/component/template-only';

/**
 * One component's section on a gallery page. @name is the component's slug on
 * the live Eva site, which is how scripts/screenshots.mjs finds it.
 */
export default <template>
  <section class="space-y-3" data-component={{@name}}>
    <h2
      class="text-sm uppercase tracking-widest text-base-content/60"
    >{{@title}}</h2>
    {{yield}}
  </section>
</template> satisfies TOC<{
  Args: { name: string; title: string };
  Blocks: { default: [] };
}>;
