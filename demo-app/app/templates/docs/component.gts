import { array } from '@ember/helper';
import type { TOC } from '@ember/component/template-only';
import { pageTitle } from 'ember-page-title';
import DocPage from '../../components/doc-page.gts';
import { docs } from '../../docs/load.ts';

const findDoc = (slug: string) => docs().findDoc(slug);

export default <template>
  {{#let (findDoc @model) as |page|}}
    {{#if page}}
      {{pageTitle page.title}}
      {{! a new component starts afresh: first example, Preview, nothing copied }}
      {{#each (array page) key="slug" as |current|}}
        <DocPage @page={{current}} />
      {{/each}}
    {{else}}
      <p>No documentation for "{{@model}}".</p>
    {{/if}}
  {{/let}}
</template> satisfies TOC<{ Args: { model: string } }>;
