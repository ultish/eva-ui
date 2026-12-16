import Component from '@glimmer/component';
import type EvaPostService from '../services/eva-post.ts';
import type { PostMode } from '../post-engine.ts';
import '../post.css';
export interface EvaPostLayerSignature {
    Args: {
        /** The active theme. The layer draws over `eva-modern` and `eva-mono` only. */
        theme: string;
    };
}
/**
 * Eva's post layer: WebGPU bloom from the `data-bloom` instruments, film grain
 * and vignette, over the parent element. Mono has no halation: its bloom is grey
 * with no colour fringe, and `data-halation="off"` is set on the root. Without
 * WebGPU, or once the device is lost, nothing is mounted.
 */
export default class EvaPostLayer extends Component<EvaPostLayerSignature> {
    post: EvaPostService;
    get mode(): PostMode | undefined;
    get shown(): boolean | undefined;
    private handle?;
    run: import("ember-modifier").FunctionBasedModifier<{
        Args: {
            Positional: unknown[];
            Named: import("ember-modifier/-private/signature").EmptyObject;
        };
        Element: HTMLElement;
    }>;
    private modeNow;
    follow: import("ember-modifier").FunctionBasedModifier<{
        Args: {
            Positional: [PostMode];
            Named: import("ember-modifier/-private/signature").EmptyObject;
        };
        Element: Element;
    }>;
}
//# sourceMappingURL=post-layer.d.ts.map