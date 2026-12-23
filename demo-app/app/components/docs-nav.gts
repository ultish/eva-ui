import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import type RouterService from '@ember/routing/router-service';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { modifier } from 'ember-modifier';
import { docs } from '../docs/load.ts';
import { focusDocTitle } from '../modifiers/doc-title.ts';

const eq = (a: string, b: string | undefined) => a === b;

/**
 * Opened on a component far down the list, the list starts where it can be seen.
 * At the top of the page the foot of the sticky list is below the screen, so the
 * list is measured against the screen and padded by the part that is cut off,
 * which lets its last entries scroll up into view.
 */
const showCurrent = modifier((list: HTMLElement) => {
  // a frame later: a link from far down a gallery has not scrolled to the top yet
  const frame = requestAnimationFrame(() => {
    const current = list.querySelector('[aria-current="page"]');
    if (!current) return;
    const { top, bottom } = current.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    const edge = Math.min(box.bottom, window.innerHeight);
    if (top < box.top || bottom > edge) {
      list.style.paddingBottom = `${box.bottom - edge}px`;
      list.scrollTop += top - (box.top + edge) / 2;
    }
  });
  return () => cancelAnimationFrame(frame);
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
    return docs()
      .DOC_GROUPS.flatMap((group) => group.pages)
      .find((page) => page.slug === this.current)?.title;
  }

  get groups() {
    const wanted = this.filter.trim().toLowerCase();
    return docs()
      .DOC_GROUPS.map((group) => ({
        ...group,
        pages: group.pages.filter((page) =>
          page.title.toLowerCase().includes(wanted),
        ),
      }))
      .filter((group) => group.pages.length);
  }

  get count() {
    return this.groups.reduce((sum, group) => sum + group.pages.length, 0);
  }

  toggle = () => (this.open = !this.open);

  /**
   * A choice made in the narrow screen's picker closes it, which would drop
   * focus to the body: it goes to the chosen page's title instead. A modified
   * click opens another tab, so focus stays.
   */
  choose = (slug: string, event: Event) => {
    if (!this.open) return;
    this.open = false;
    const { metaKey, ctrlKey, shiftKey } = event as MouseEvent;
    const elsewhere =
      event.type === 'click' && (metaKey || ctrlKey || shiftKey);
    if (!elsewhere) focusDocTitle(slug);
  };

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
      this.choose(first.slug, event);
      this.router.transitionTo('docs.component', first.slug);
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
                      @route="docs.component"
                      @model={{page.slug}}
                      @activeClass="menu-active"
                      aria-current={{if (eq page.slug this.current) "page"}}
                      {{on "click" (fn this.choose page.slug)}}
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
