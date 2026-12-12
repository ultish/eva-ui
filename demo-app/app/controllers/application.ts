import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';

export default class ApplicationController extends Controller {
  // The theme service reads and writes `?theme=`; declaring it here makes it
  // stick across links.
  queryParams = ['theme'];

  @tracked theme: string | null = null;
}
