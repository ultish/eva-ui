import Component from '@glimmer/component';
import { type EvaFlowGraph, type EvaFlowListingNode, type EvaFlowStackNode } from '../model.ts';
export interface EvaFlowFitOptions {
    /** Fraction of the frame left empty around the fitted nodes. Default 0.06. */
    padding?: number;
    /** Fit only these nodes. */
    nodes?: {
        id: string;
    }[];
}
interface Signature {
    Element: HTMLDivElement;
    Args: {
        graph: EvaFlowGraph;
        /** Frame height. Default 560. */
        height?: number | string;
        fitView?: boolean;
        fitViewOptions?: EvaFlowFitOptions;
    };
}
interface EdgeView {
    id: string;
    d: string;
    d2: string | undefined;
    weight: 1 | 2 | 3;
}
export default class EvaFlow extends Component<Signature> {
    private viewport;
    private measuredNodes;
    private ready;
    get frameStyle(): import("@ember/template").TrustedHTML;
    get viewportStyle(): import("@ember/template").TrustedHTML;
    nodeStyle: ({ x, y }: {
        x: number;
        y: number;
    }) => import("@ember/template").TrustedHTML;
    get stacks(): {
        spec: EvaFlowStackNode;
        size: "md" | "lg";
        hot: string;
        nameTop: boolean;
        style: import("@ember/template").TrustedHTML;
        tags: {
            key: string;
            label: string;
            style: import("@ember/template").TrustedHTML;
        }[];
        rows: {
            cell: import("../model.ts").EvaFlowCell;
            index: number;
            breach: boolean;
        }[];
        banner: {
            letters: string[];
            sub: string[];
        } | undefined;
    }[];
    get listings(): {
        spec: EvaFlowListingNode;
        side: number;
        breach: boolean;
        style: import("@ember/template").TrustedHTML;
        sideStyle: import("@ember/template").TrustedHTML;
        boxStyle: import("@ember/template").TrustedHTML;
        linesStyle: import("@ember/template").TrustedHTML;
        sections: {
            key: string;
            label: string;
            rows: string[];
            style: import("@ember/template").TrustedHTML;
        }[];
        lines: string[];
        ports: {
            id: string;
            style: import("@ember/template").TrustedHTML;
        }[];
    }[];
    /** Every node in graph order, so nodes keep their DOM and their stacking. */
    get nodes(): {
        spec: import("../model.ts").EvaFlowNodeSpec;
        id: string;
        stack: {
            spec: EvaFlowStackNode;
            size: "md" | "lg";
            hot: string;
            nameTop: boolean;
            style: import("@ember/template").TrustedHTML;
            tags: {
                key: string;
                label: string;
                style: import("@ember/template").TrustedHTML;
            }[];
            rows: {
                cell: import("../model.ts").EvaFlowCell;
                index: number;
                breach: boolean;
            }[];
            banner: {
                letters: string[];
                sub: string[];
            } | undefined;
        } | undefined;
        listing: {
            spec: EvaFlowListingNode;
            side: number;
            breach: boolean;
            style: import("@ember/template").TrustedHTML;
            sideStyle: import("@ember/template").TrustedHTML;
            boxStyle: import("@ember/template").TrustedHTML;
            linesStyle: import("@ember/template").TrustedHTML;
            sections: {
                key: string;
                label: string;
                rows: string[];
                style: import("@ember/template").TrustedHTML;
            }[];
            lines: string[];
            ports: {
                id: string;
                style: import("@ember/template").TrustedHTML;
            }[];
        } | undefined;
    }[];
    private endpoint;
    get edges(): EdgeView[];
    measure: import("ember-modifier").FunctionBasedModifier<{
        Args: {
            Positional: [EvaFlowGraph, EvaFlowFitOptions | undefined, boolean | undefined];
            Named: import("ember-modifier/-private/signature").EmptyObject;
        };
        Element: HTMLDivElement;
    }>;
}
export {};
//# sourceMappingURL=eva-flow.d.ts.map