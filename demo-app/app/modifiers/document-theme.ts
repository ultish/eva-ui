import { modifier } from 'ember-modifier';
import type { Theme } from '../theme';

/** Puts the theme on <html>, so the page background follows it too. */
export default modifier((_el: Element, [theme]: [Theme]) => {
  document.documentElement.dataset['theme'] = theme;
});
