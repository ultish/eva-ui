import { registerDestructor } from '@ember/destroyable';
import type Owner from '@ember/owner';
import type RouterService from '@ember/routing/router-service';
import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { parseTheme, type Theme } from '../theme.ts';

const STORAGE_KEY = 'eva-theme';

/** Holds the active theme and writes it to `<html data-theme>`. */
export default class ThemeService extends Service {
  @service private declare router: RouterService;

  @tracked private remembered: Theme =
    parseTheme(localStorage.getItem(STORAGE_KEY)) ?? 'eva-original';

  constructor(owner?: Owner) {
    super(owner);
    this.apply();
    this.router.on('routeDidChange', this.apply);
    registerDestructor(this, () =>
      this.router.off('routeDidChange', this.apply),
    );
  }

  /** The active theme. `?theme=` in the URL wins over the one remembered in `localStorage` (key `eva-theme`); the first visit gives `eva-original`. */
  get current(): Theme {
    const param = this.router.currentRoute?.queryParams['theme'];
    return parseTheme(param) ?? this.remembered;
  }

  /** Applies and remembers a theme, and puts it in the URL when routing (the application controller must declare the `theme` query param). */
  select = (theme: Theme) => {
    localStorage.setItem(STORAGE_KEY, theme);
    this.remembered = theme;
    if (this.router.currentRouteName) {
      // `routeDidChange` applies it once the URL agrees.
      void this.router.transitionTo({ queryParams: { theme } });
    } else {
      this.apply();
    }
  };

  private apply = () => {
    document.documentElement.dataset['theme'] = this.current;
  };
}

declare module '@ember/service' {
  interface Registry {
    theme: ThemeService;
  }
}
