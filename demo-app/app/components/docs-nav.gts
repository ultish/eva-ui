import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import type RouterService from '@ember/routing/router-service';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { modifier } from 'ember-modifier';
import { DOC_GROUPS } from '../docs/pages.ts';

const eq = (a: string, b: string | undefined) => a === b;

/** Opened on a component far down the list, the list starts where it is. */
const showCurrent = modifier((list: HTMLElement) => {
  const current = list.querySelector('[aria-current="page"]');
  if (!current) return;
  const { top, bottom } = current.getBoundingClientRect();
  const box = list.getBoundingClientRect();
  if (top < box.top || bottom > box.bottom) {
    list.scrollTop += top - box.top - box.height / 2;
  }
});

/**
 * The component list: a sidebar on a wide screen, and behind a picker button on
 * a narrow one. It stays in place from one component to the next, so the filter
 * and the list's scroll position are kept.
 */
export default class DocsNav extends Component {
  @service declare router: RouterService;
  @tracked filter = '';
  @tracked open = false;

  get current() {
    return this.router.currentRoute?.params?.['slug'] as string | undefined;
  }

  get currentTitle() {
    return DOC_GROUPS.flatMap((group) => group.pages).find(
      (page) => page.slug === this.current,
    )?.title;
  }

  get groups() {
    const wanted = this.filter.trim().toLowerCase();
    return DOC_GROUPS.map((group) => ({
      ...group,
      pages: group.pages.filter((page) =>
        page.title.toLowerCase().includes(wanted),
      ),
    })).filter((group) => group.pages.length);
  }

  get count() {
    return this.groups.reduce((sum, group) => sum + group.pages.length, 0);
  }

  toggle = () => (this.open = !this.open);
  close = () => (this.open = false);

  type = (event: Event) =>
    (this.filter = (event.target as HTMLInputElement).value);

  key = (event: Event) => {
    const { key } = event as KeyboardEvent;
    if (key === 'Escape') {
      event.preventDefault();
      this.filter = '';
    }
    const first = this.groups[0]?.pages[0];
    if (key === 'Enter' && first) {
      this.close();
      this.router.transitionTo('components.component', first.slug);
    }
  };

  <template>
    <div class="min-w-0 space-y-2 lg:sticky lg:top-4 lg:self-start">
      <button
        type="button"
        class="btn w-full lg:hidden"
        aria-expanded={{if this.open "true" "false"}}
        aria-controls="docs-nav"
        data-docs-picker
        {{on "click" this.toggle}}
      >{{if this.currentTitle this.currentTitle "Choose a component"}}
        <span aria-hidden="true">{{if this.open "▴" "▾"}}</span></button>
      <div
        id="docs-nav"
        class="space-y-2 {{unless this.open 'max-lg:hidden'}}"
        data-docs-nav
      >
        <input
          type="search"
          class="input w-full"
          placeholder="Filter components"
          aria-label="Filter components by name"
          value={{this.filter}}
          data-docs-filter
          {{on "input" this.type}}
          {{on "keydown" this.key}}
        />
        <p class="sr-only" role="status">{{this.count}} components listed</p>
        <nav
          aria-label="Components"
          class="lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto"
          data-docs-scroll
          {{showCurrent}}
        >
          {{#each this.groups key="title" as |group|}}
            <div data-docs-group={{group.title}}>
              <h2
                class="px-2 pt-3 pb-1 text-xs uppercase tracking-widest text-base-content/60"
              >{{group.title}}</h2>
              <ul class="menu w-full">
                {{#each group.pages key="slug" as |page|}}
                  <li><LinkTo
                      @route="components.component"
                      @model={{page.slug}}
                      @activeClass="menu-active"
                      aria-current={{if (eq page.slug this.current) "page"}}
                      {{on "click" this.close}}
                    >{{page.title}}</LinkTo></li>
                {{/each}}
              </ul>
            </div>
          {{else}}
            <p class="px-2 py-3">No component matches “{{this.filter}}”.</p>
          {{/each}}
        </nav>
      </div>
    </div>
  </template>
}
