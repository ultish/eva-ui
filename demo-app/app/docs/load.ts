/**
 * The docs data (pages.ts: every example, its source and the generated API) is
 * a chunk of its own, so a gallery visit does not download it. The docs route
 * waits for loadDocs(), so everything under it reads docs() straight away.
 */
let loaded: typeof import('./pages.ts') | undefined;

export function loadDocs() {
  // nothing to wait for the second time: the transition stays synchronous, and
  // Back finds the page rendered when the browser restores its scroll position
  if (loaded) return;
  return import('./pages.ts').then((pages) => {
    loaded = pages;
  });
}

export const docs = () => loaded!;
