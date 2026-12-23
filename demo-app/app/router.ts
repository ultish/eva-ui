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
  // the docs area (app/docs): a sidebar beside one detail page per component.
  // Not /docs, which is the folder the markdown files are served from.
  this.route('docs', { path: '/components' }, function () {
    this.route('getting-started');
    this.route('class-names');
    this.route('component', { path: '/:slug' });
  });
  // any other address; on GitHub Pages it arrives through 404.html
  this.route('not-found', { path: '/*path' });
});
