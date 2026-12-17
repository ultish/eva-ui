import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';

export default class ApplicationController extends Controller {
  // The theme and eva-post services read `?theme=` and `?post=`; declaring them
  // here makes them stick across links.
  queryParams = ['theme', 'post'];

  @tracked theme: string | null = null;
  @tracked post: string | null = null;
}
