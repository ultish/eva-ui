/** A CSS property and its value. */
export type StyleVar = [name: string, value: string];

/**
 * Sets a component's variables on an element that also takes the caller's style
 * attribute. A `style={{…}}` of the component's own would be replaced by the
 * caller's through ...attributes, so each variable is set only where the style
 * has none: the caller wins. Ember rewrites the whole attribute when the
 * caller's style changes, so the variables are filled in again then.
 */
export function styleVars(element: HTMLElement) {
  let vars: StyleVar[] = [];
  const written = new Map<string, string>();
  const fill = () => {
    for (const [name, value] of vars) {
      if (element.style.getPropertyValue(name)) continue;
      element.style.setProperty(name, value);
      written.set(name, element.style.getPropertyValue(name));
    }
  };
  const observer = new MutationObserver(fill);
  observer.observe(element, { attributeFilter: ['style'] });
  const set = (next: StyleVar[]) => {
    // take back only what is still as we wrote it
    for (const [name, value] of written) {
      if (element.style.getPropertyValue(name) === value) {
        element.style.removeProperty(name);
      }
    }
    written.clear();
    vars = next;
    fill();
  };
  return {
    set,
    destroy() {
      observer.disconnect();
      set([]);
    },
  };
}
