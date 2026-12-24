import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import type RouterService from '@ember/routing/router-service';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { docs } from '../docs/load.ts';

/** Every component, searchable by title, export or gallery name. */
export default class DocsIndex extends Component {
  @service declare router: RouterService;
  @tracked search = '';

  get found() {
    const wanted = this.search.trim().toLowerCase();
    return docs()
      .DOC_INDEX.filter((page) =>
        page.words.some((word) => word.includes(wanted)),
      )
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  type = (event: Event) =>
    (this.search = (event.target as HTMLInputElement).value);

  key = (event: Event) => {
    const { key } = event as KeyboardEvent;
    if (key === 'Escape') {
      event.preventDefault();
      this.search = '';
    }
    const first = this.found[0];
    if (key === 'Enter' && first) {
      this.router.transitionTo('docs.component', first.slug);
    }
  };

  <template>
    <input
      type="search"
      class="input w-full"
      placeholder="Search all components"
      aria-label="Search all components by name"
      value={{this.search}}
      data-index-search
      {{on "input" this.type}}
      {{on "keydown" this.key}}
    />
    <p role="status">{{this.found.length}} components</p>
    <ul class="columns-2xs gap-8 space-y-2" data-index>
      {{#each this.found key="slug" as |page|}}
        <li class="break-inside-avoid">
          <LinkTo
            @route="docs.component"
            @model={{page.slug}}
            class="link link-primary"
          >{{page.title}}</LinkTo>
          <span class="text-xs break-words text-base-content/60">{{page.group}}
            {{#each page.names as |name|}} · {{name}}{{/each}}</span>
        </li>
      {{else}}
        <li>No component matches “{{this.search}}”.</li>
      {{/each}}
    </ul>
  </template>
}
