import Route from '@ember/routing/route';

export default class ComponentRoute extends Route {
  model({ slug }: { slug: string }) {
    return slug;
  }
}
