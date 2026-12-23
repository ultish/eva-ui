import { registerDestructor } from '@ember/destroyable';
import { schedule } from '@ember/runloop';
import type Owner from '@ember/owner';
import Route from '@ember/routing/route';
import type Transition from '@ember/routing/transition';
import type RouterService from '@ember/routing/router-service';
import { service } from '@ember/service';
import { loadDocs } from '../docs/load.ts';

/** Where the scroll position of this history entry is kept. */
const scrollKey = () =>
  `eva-docs-scroll:${window.navigation.currentEntry?.key}`;

/**
 * The docs area renders only once its data is here (docs/load.ts). On a first
 * load, a reload, or Back or Forward into the area from a reloaded gallery,
 * that is after the browser has tried to restore a scroll position or to find a
 * #section. Both are done here, when the page has rendered.
 */
export default class DocsRoute extends Route {
  @service declare router: RouterService;

  constructor(owner?: Owner) {
    super(owner);
    // a docs page is being left, inside the app or for another document. The
    // address, the history entry and the scroll position are still the ones
    // being left; the router's current route may already be the next one.
    const onLeave = () => {
      const { pathname } = window.location;
      if (this.router.recognize(pathname)?.name.startsWith('docs.')) {
        sessionStorage.setItem(scrollKey(), String(window.scrollY));
      }
    };
    const onChange = ({ from, to }: Transition) => {
      if (!to?.name.startsWith('docs.')) return;
      // only an entry the reader has been on has a position
      const saved = sessionStorage.getItem(scrollKey());
      // no `from` is a first load or reload
      const id = from ? '' : window.location.hash.slice(1);
      // eslint-disable-next-line ember/no-runloop
      schedule('afterRender', () => {
        if (saved !== null) window.scrollTo(0, Number(saved));
        else if (id) document.getElementById(id)?.scrollIntoView();
      });
    };
    window.navigation.addEventListener('navigate', onLeave);
    window.addEventListener('pagehide', onLeave);
    this.router.on('routeDidChange', onChange);
    registerDestructor(this, () => {
      window.navigation.removeEventListener('navigate', onLeave);
      window.removeEventListener('pagehide', onLeave);
      this.router.off('routeDidChange', onChange);
    });
  }

  beforeModel() {
    return loadDocs();
  }
}
