import { LinkTo } from '@ember/routing';
import type RouterService from '@ember/routing/router-service';
import { service } from '@ember/service';
import Component from '@glimmer/component';

const SECTIONS = [
  { route: 'docs.index', title: 'Index' },
  { route: 'docs.getting-started', title: 'Getting started' },
  { route: 'docs.class-names', title: 'Eva class names' },
] as const;

const eq = (a: string, b: string | null | undefined) => a === b;

/**
 * The ways into the docs, above the component list. The current page is filled
 * and barred, so it does not show by colour of text alone.
 */
export default class DocsSections extends Component {
  @service declare router: RouterService;

  <template>
    <nav aria-label="Documentation" class="mb-4">
      <ul class="menu w-full border border-(--eu-border)">
        {{#each SECTIONS as |section|}}
          <li><LinkTo
              @route={{section.route}}
              @activeClass="menu-active"
              class="border-s-4 border-transparent py-3 text-base aria-[current=page]:border-current"
              aria-current={{if
                (eq section.route this.router.currentRouteName)
                "page"
              }}
            >{{section.title}}</LinkTo></li>
        {{/each}}
      </ul>
    </nav>
  </template>
}
