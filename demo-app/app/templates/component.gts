import type { TOC } from '@ember/component/template-only';
import { pageTitle } from 'ember-page-title';
import DocPage from '../components/doc-page.gts';
import { findDoc } from '../docs/pages.ts';

export default <template>
  {{#let (findDoc @model) as |page|}}
    {{#if page}}
      {{pageTitle page.title}}
      <DocPage @page={{page}} />
    {{else}}
      <p>No documentation for "{{@model}}".</p>
    {{/if}}
  {{/let}}
</template> satisfies TOC<{ Args: { model: string } }>;
