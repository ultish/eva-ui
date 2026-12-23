import EmberRouter from '@embroider/router';
import config from 'demo-app/config/environment';
import { PAGES } from './pages';

export default class Router extends EmberRouter {
  location = config.locationType;
  rootURL = config.rootURL;
}

Router.map(function () {
  for (const page of PAGES) {
    this.route(page.route);
  }
  // one detail page per documented component (app/docs)
  this.route('component', { path: '/components/:slug' });
});
