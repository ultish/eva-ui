import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';
import { parseTheme, type Theme } from '../theme';

const STORAGE_KEY = 'eva-theme';

export default class ApplicationController extends Controller {
  queryParams = ['theme'];

  /** The `?theme=` query param. It wins over the remembered theme. */
  @tracked theme: string | null = null;
  @tracked remembered: Theme =
    parseTheme(localStorage.getItem(STORAGE_KEY)) ?? 'eva-original';

  get activeTheme(): Theme {
    return parseTheme(this.theme) ?? this.remembered;
  }

  selectTheme = (theme: Theme) => {
    localStorage.setItem(STORAGE_KEY, theme);
    this.remembered = theme;
    this.theme = theme;
  };
}
