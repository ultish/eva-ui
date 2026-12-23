import { modifier } from 'ember-modifier';

// the page whose title is to take focus when it appears
let wanted: string | undefined;

// a frame later: after the route has scrolled a new page to its top
const focus = (title: HTMLElement) =>
  requestAnimationFrame(() => title.focus());

/** Moves focus to the title of a detail page: now, or once it is rendered. */
export function focusDocTitle(slug: string) {
  const title = document.querySelector<HTMLElement>(`[data-doc="${slug}"] h2`);
  wanted = title ? undefined : slug;
  if (title) focus(title);
}

/** On a detail page's title. */
export default modifier((title: HTMLElement, [slug]: [string]) => {
  if (wanted === slug) focus(title);
  wanted = undefined;
});
