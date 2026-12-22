/**
 * Replaces IntersectionObserver with one the test drives, so it can deliver
 * several visibility changes of one element in a single callback, as a browser
 * does when an element leaves and returns before the notice is sent.
 */
export function holdIntersections() {
  const Real = window.IntersectionObserver;
  const watching = new Map<Element, () => (states: boolean[]) => void>();

  window.IntersectionObserver = class {
    constructor(private callback: IntersectionObserverCallback) {}
    observe(target: Element) {
      watching.set(target, () => (states) => {
        this.callback(
          states.map(
            (isIntersecting) =>
              ({ target, isIntersecting }) as IntersectionObserverEntry,
          ),
          this as unknown as IntersectionObserver,
        );
      });
    }
    unobserve(target: Element) {
      watching.delete(target);
    }
    disconnect() {
      watching.clear();
    }
  } as unknown as typeof IntersectionObserver;

  return {
    /** One callback for `target`, its entries oldest first. */
    deliver(target: Element, ...states: boolean[]) {
      const observed = watching.get(target);
      if (!observed) throw new Error('the element is not observed');
      observed()(states);
    },
    restore: () => (window.IntersectionObserver = Real),
  };
}
