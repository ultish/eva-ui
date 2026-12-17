import { service } from '@ember/service';
import Component from '@glimmer/component';
import { modifier } from 'ember-modifier';
import type EvaPostService from '../services/eva-post.ts';
import type { PostHandle, PostMode } from '../post-engine.ts';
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
  @service('eva-post') declare post: EvaPostService;

  get mode(): PostMode | undefined {
    if (this.args.theme === 'eva-modern') return 'modern';
    if (this.args.theme === 'eva-mono') return 'mono';
    return undefined;
  }

  get shown() {
    return this.mode && this.post.enabled && !this.post.unavailable;
  }

  private handle?: PostHandle;

  // Reads no tracked state, so a theme change does not restart the GPU.
  run = modifier((layer: HTMLElement) => {
    // fresh elements per run: a canvas keeps the WebGPU context of the device
    // that configured it, so a remount never shares one
    const light = document.createElement('canvas');
    const vignette = document.createElement('div');
    const grain = document.createElement('div');
    light.className = 'eu-post-light';
    vignette.className = 'eu-post-vignette';
    grain.className = 'eu-post-grain';
    layer.append(light, vignette, grain);
    let cancelled = false;
    const fail = (reason: unknown) => {
      if (cancelled) return;
      console.info('[eva-post] drawing without post-processing:', reason);
      this.post.unavailable = true;
    };
    void import('../post-engine.ts')
      .then(({ startPost }) =>
        startPost(layer, light, vignette, grain, this.modeNow(), fail),
      )
      .then((handle) => {
        if (cancelled) return handle.stop();
        this.handle = handle;
        handle.setMode(this.modeNow());
      })
      .catch(fail);
    return () => {
      cancelled = true;
      this.handle?.stop();
      this.handle = undefined;
      light.remove();
      vignette.remove();
      grain.remove();
    };
  });

  private modeNow(): PostMode {
    return document.documentElement.dataset['theme'] === 'eva-mono'
      ? 'mono'
      : 'modern';
  }

  follow = modifier((_: Element, [mode]: [PostMode]) => {
    this.handle?.setMode(mode);
    document.documentElement.dataset['halation'] =
      mode === 'mono' ? 'off' : 'on';
    return () => delete document.documentElement.dataset['halation'];
  });

  <template>
    {{#if this.shown}}
      {{#if this.mode}}
        <div
          class="eu-post"
          aria-hidden="true"
          {{this.run}}
          {{this.follow this.mode}}
        ></div>
      {{/if}}
    {{/if}}
  </template>
}
