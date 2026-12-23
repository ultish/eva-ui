import { LinkTo } from '@ember/routing';
import type RouterService from '@ember/routing/router-service';
import { pageTitle } from 'ember-page-title';
import { EvaPostLayer } from 'eva-ember-post';
import type { ThemeService } from 'eva-ember';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import PostSwitch from '../components/post-switch.gts';
import ThemeSwitcher from '../components/theme-switcher.gts';
import { PAGES } from '../pages.ts';

export default class Application extends Component {
  @service declare theme: ThemeService;
  @service declare router: RouterService;

  /** The docs area has a sidebar, so it is wider than the gallery. */
  get width() {
    return this.router.currentRouteName?.startsWith('components')
      ? 'max-w-7xl'
      : 'max-w-5xl';
  }

  <template>
    {{pageTitle "Eva"}}
    <div class="mx-auto {{this.width}} space-y-8 p-6">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <h1
          class="text-2xl font-bold uppercase tracking-widest text-primary"
        >Eva · daisyUI</h1>
        {{! min-w-0: lets the switcher scroll where it is wider than the page }}
        <div class="flex min-w-0 flex-wrap items-center gap-4">
          <ThemeSwitcher />
          <PostSwitch @theme={{this.theme.current}} />
        </div>
      </header>

      <nav aria-label="Component groups">
        <ul class="menu menu-horizontal bg-base-200">
          <li><LinkTo
              @route="index"
              @activeClass="menu-active"
            >Overview</LinkTo></li>
          {{#each PAGES as |page|}}
            <li><LinkTo
                @route={{page.route}}
                @activeClass="menu-active"
              >{{page.title}}</LinkTo></li>
          {{/each}}
          <li><LinkTo
              @route="components"
              @activeClass="menu-active"
            >Docs</LinkTo></li>
        </ul>
      </nav>

      <main class="space-y-8">
        {{outlet}}
      </main>
    </div>
    <EvaPostLayer @theme={{this.theme.current}} />
  </template>
}
