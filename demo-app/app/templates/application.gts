import { LinkTo } from '@ember/routing';
import { pageTitle } from 'ember-page-title';
import type { TOC } from '@ember/component/template-only';
import ThemeSwitcher from '../components/theme-switcher.gts';
import type ApplicationController from '../controllers/application.ts';
import documentTheme from '../modifiers/document-theme.ts';
import { PAGES } from '../pages.ts';

export default <template>
  {{pageTitle "Eva"}}
  <div
    class="mx-auto max-w-5xl space-y-8 p-6"
    {{documentTheme @controller.activeTheme}}
  >
    <header class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-2xl font-bold uppercase tracking-widest text-primary">Eva
        · daisyUI</h1>
      <ThemeSwitcher
        @active={{@controller.activeTheme}}
        @onSelect={{@controller.selectTheme}}
      />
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
      </ul>
    </nav>

    <main class="space-y-8">
      {{outlet}}
    </main>
  </div>
</template> satisfies TOC<{ Args: { controller: ApplicationController } }>;
