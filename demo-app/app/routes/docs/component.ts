import { registerDestructor } from '@ember/destroyable';
import type Owner from '@ember/owner';
import Route from '@ember/routing/route';
import type Transition from '@ember/routing/transition';
import type RouterService from '@ember/routing/router-service';
import { service } from '@ember/service';

/**
 * A detail page is entered at its top: the router keeps the scroll position of
 * the page the link was on. Back and Forward are left to the browser, which
 * restores where the reader was. A first load is the docs route's.
 */
export default class ComponentRoute extends Route {
  @service declare router: RouterService;

  constructor(owner?: Owner) {
    super(owner);
    let popped = false;
    let path = window.location.pathname;
    // a popstate within one page is a move between its sections
    const onPop = () => (popped = window.location.pathname !== path);
    const onChange = ({ from, to }: Transition) => {
      const name = 'docs.component';
      // no `from` is a first load or reload; the same slug is a query param change
      const entered =
        to?.name === name &&
        from &&
        (from.name !== name || from.params?.['slug'] !== to.params?.['slug']);
      if (entered && !popped) window.scrollTo(0, 0);
      popped = false;
      path = window.location.pathname;
    };
    // capture: before the router's own popstate listener starts its transition
    window.addEventListener('popstate', onPop, true);
    this.router.on('routeDidChange', onChange);
    registerDestructor(this, () => {
      window.removeEventListener('popstate', onPop, true);
      this.router.off('routeDidChange', onChange);
    });
  }

  model({ slug }: { slug: string }) {
    return slug;
  }
}
