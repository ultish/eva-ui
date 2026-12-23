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
  `eva-docs-scroll:${(history.state as { uuid?: string } | null)?.uuid ?? window.location.pathname}`;

/** A reload, or Back or Forward from another document. */
const returning = () => {
  const [entry] = performance.getEntriesByType(
    'navigation',
  ) as PerformanceNavigationTiming[];
  return entry?.type === 'reload' || entry?.type === 'back_forward';
};

/**
 * The docs area renders only once its data is here (docs/load.ts), which on a
 * first load is after the browser has tried to restore a scroll position or to
 * find a #section. Both are done here, when the page has rendered.
 */
export default class DocsRoute extends Route {
  @service declare router: RouterService;

  constructor(owner?: Owner) {
    super(owner);
    const onLeave = () => {
      if (this.router.currentRouteName?.startsWith('docs.')) {
        sessionStorage.setItem(scrollKey(), String(window.scrollY));
      }
    };
    const onChange = ({ from, to }: Transition) => {
      // no `from` is a first load or reload
      if (from || !to?.name.startsWith('docs.')) return;
      const saved = returning() ? sessionStorage.getItem(scrollKey()) : null;
      const id = window.location.hash.slice(1);
      // eslint-disable-next-line ember/no-runloop
      schedule('afterRender', () => {
        if (saved !== null) window.scrollTo(0, Number(saved));
        else if (id) document.getElementById(id)?.scrollIntoView();
      });
    };
    window.addEventListener('pagehide', onLeave);
    this.router.on('routeDidChange', onChange);
    registerDestructor(this, () => {
      window.removeEventListener('pagehide', onLeave);
      this.router.off('routeDidChange', onChange);
    });
  }

  beforeModel() {
    return loadDocs();
  }
}
