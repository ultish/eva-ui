import { modifier } from 'ember-modifier';

/**
 * The Markdown editor keeps Tab for itself (it indents list items and code).
 * This stops the key before the editor sees it, so keyboard users can leave.
 * The cost is that Tab cannot indent. The docs example carries its own copy,
 * because readers copy its source.
 */
export default modifier((element: HTMLElement) => {
  const release = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return;
    event.stopPropagation();
    // Stepping back through the editor does not get out: focus returning to its
    // text is passed on to the code block, so Shift+Tab goes round for good.
    // Move to the wrapper first, and the browser steps back from before it all.
    if (!event.shiftKey) return;
    // focusable only for this step, so it never counts as a control
    element.tabIndex = -1;
    element.focus({ preventScroll: true });
    requestAnimationFrame(() => element.removeAttribute('tabindex'));
  };
  element.addEventListener('keydown', release, true);
  return () => element.removeEventListener('keydown', release, true);
});
