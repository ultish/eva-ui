/** A custom property as computed on `element`, trimmed. */
export function token(style: CSSStyleDeclaration, name: string): string {
  return style.getPropertyValue(name).trim();
}

export interface CanvasHost {
  /** Draw the current frame; `now` is a `performance.now()` time. */
  paint(now: number): void;
  /** Whether frames should keep coming. */
  moving(): boolean;
  /** Forget cached colours; called when the theme changes. */
  restyle(): void;
  /** The canvas box changed size. */
  resize(): void;
}

export interface CanvasLoop {
  /** Paint again after a change, and resume the loop if it should run. */
  refresh(): void;
  reducedMotion(): boolean;
  destroy(): void;
}

/**
 * Animation frames for a canvas instrument: they stop offscreen, in hidden tabs
 * and under reduced motion, and a theme change repaints even a still frame.
 */
export function canvasLoop(box: Element, host: CanvasHost): CanvasLoop {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView = true;
  let raf = 0;

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const running = () => !reduced.matches && host.moving();
  const frame = (now: number) => {
    raf = 0;
    if (!inView || document.hidden) return;
    host.paint(now);
    if (running()) raf = requestAnimationFrame(frame);
  };
  const refresh = () => {
    if (!inView || document.hidden) return stop();
    host.paint(performance.now());
    if (!running()) stop();
    else if (!raf) raf = requestAnimationFrame(frame);
  };

  const resized = new ResizeObserver(() => {
    host.resize();
    refresh();
  });
  resized.observe(box);
  const seen = new IntersectionObserver(
    (entries) => {
      inView = entries.at(-1)?.isIntersecting ?? true;
      refresh();
    },
    { threshold: 0.02 },
  );
  seen.observe(box);
  const themed = new MutationObserver(() => {
    host.restyle();
    refresh();
  });
  themed.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);

  host.resize();

  return {
    refresh,
    reducedMotion: () => reduced.matches,
    destroy() {
      stop();
      resized.disconnect();
      seen.disconnect();
      themed.disconnect();
      document.removeEventListener('visibilitychange', refresh);
      reduced.removeEventListener('change', refresh);
    },
  };
}
