import { modifier } from 'ember-modifier';

/**
 * Names a focusable part that a third-party widget renders without an accessible
 * name. The widgets build and rebuild their own DOM, so watch for the part.
 */
export default modifier(
  (
    element: Element,
    [selector, label]: [string, string],
    { role }: { role?: string },
  ) => {
    const name = () => {
      for (const part of element.querySelectorAll(selector)) {
        if (part.getAttribute('aria-label') === label) continue;
        part.setAttribute('aria-label', label);
        // a plain div cannot carry a name
        if (role) part.setAttribute('role', role);
      }
    };
    const observer = new MutationObserver(name);
    observer.observe(element, { childList: true, subtree: true });
    name();
    return () => observer.disconnect();
  },
);
