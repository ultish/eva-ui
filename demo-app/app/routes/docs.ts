import Route from '@ember/routing/route';
import { loadDocs } from '../docs/load.ts';

export default class DocsRoute extends Route {
  // the pages of the docs area render only once their data is here, so the
  // scroll positions and #sections of routes/docs/component.ts have a page
  beforeModel() {
    return loadDocs();
  }
}
