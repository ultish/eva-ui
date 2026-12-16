export type PostMode = "modern" | "mono";
export type PostHandle = {
    setMode: (mode: PostMode) => void;
    stop: () => void;
};
/**
 * Starts the 60fps post layer:
 * - One half-res WebGPU bloom canvas (`lightCanvas`, screen-blended), fed directly
 *   GPU-to-GPU from `<canvas data-bloom>` elements plus a MutationObserver-cached
 *   DOM/SVG raster. Skips GPU work completely when idle or scrolling within margin.
 * - Zero-GPU fixed CSS vignette (`vignetteEl`) and pre-baked tileable film grain
 *   (`grainEl`) shifted via compositor-only `translate3d`.
 */
export declare function startPost(layer: HTMLElement, lightCanvas: HTMLCanvasElement, vignetteEl: HTMLDivElement, grainEl: HTMLDivElement, initialMode: PostMode, onLost: (reason: string) => void): Promise<PostHandle>;
//# sourceMappingURL=post-engine.d.ts.map