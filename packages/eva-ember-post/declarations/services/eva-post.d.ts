import type Owner from '@ember/owner';
import type RouterService from '@ember/routing/router-service';
import Service from '@ember/service';
/** Whether the post layer is on: a switch, the `P` key, and `?post=0|off`. */
export default class EvaPostService extends Service {
    router: RouterService;
    private chosen;
    private remembered;
    /** Set once WebGPU could not start; the layer then stays away. */
    unavailable: boolean;
    constructor(owner?: Owner);
    get enabled(): boolean;
    setEnabled: (next: boolean) => void;
    toggle: () => void;
    private onKey;
}
declare module '@ember/service' {
    interface Registry {
        'eva-post': EvaPostService;
    }
}
//# sourceMappingURL=eva-post.d.ts.map