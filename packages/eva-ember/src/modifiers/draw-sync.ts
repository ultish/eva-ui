import { modifier } from 'ember-modifier';
import type { SyncFrame, SyncModel } from '../sync-model.ts';

export type SyncDraw = (svg: Element, frame: SyncFrame) => void;

/** Draws every frame of the model into the element, which the clock watches. */
export default modifier(
  (element: Element, [model, draw]: [SyncModel, SyncDraw?]) => {
    const unobserve = model.observe(element);
    const unsubscribe = draw && model.subscribe((f) => draw(element, f));
    return () => {
      unsubscribe?.();
      unobserve();
    };
  },
);
