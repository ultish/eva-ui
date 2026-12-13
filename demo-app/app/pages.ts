/**
 * The component groups of the gallery, in navigation order. Each one is a route
 * with its own template in templates/. Add a section to a group by editing only
 * that template; add a group with one line here and one template.
 */
export const PAGES = [
  { route: 'actions', title: 'Actions' },
  { route: 'forms', title: 'Forms' },
  { route: 'feedback', title: 'Feedback' },
  { route: 'data', title: 'Data' },
  { route: 'navigation', title: 'Navigation' },
  { route: 'instruments', title: 'Instruments' },
] as const;
