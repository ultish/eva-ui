# Post layer

An optional WebGPU bloom, film grain and vignette over the Modern and Mono themes. Package: `eva-ember-post`.

## When to use it

Add `<EvaPostLayer />` once if you want Eva's screen effects in Modern and Mono. No other package depends on it.

It draws nothing in Original, without WebGPU, or when switched off, so the page must read well without it.

## Install and setup

From `eva-ember-post`, styled by `eva-daisyui`. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

/* relative to this CSS file */
@source "../../node_modules/eva-ember-post/dist";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

Import it in a template:

```
import { EvaPostLayer } from 'eva-ember-post';
```

Put it directly inside the element it should cover, and give it the active theme. The component imports its own CSS; there are no assets to serve.

```
<EvaPostLayer @theme={{this.theme.current}} />
```

Mark what glows with `data-bloom`. A `<canvas>` glows whole. An `<svg>` gives its visible shapes, and its text too with `text`. On any other element, a bare `data-bloom` or `box` gives the element's background and border; `text` gives only its text; `box text` gives both; `::before` or `::after` gives that pseudo-element instead of the box. Values combine, separated by spaces. `<progress class="progress">` glows without the attribute. `data-bloom-cover` lifts the layer into a fullscreen overlay; `data-bloom-occlude` and `data-bloom-skip` hold light back.

```
<div data-bloom class="card">BOX</div>
<h1 data-bloom="text">TEXT ONLY</h1>
<span data-bloom="box text">BOTH</span>
<svg data-bloom viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" /></svg>
```

## Examples

### Layer and switch

The `eva-post` service turns it on and off. Choose Modern or Mono to see it (needs WebGPU). This page's app already has one layer, so the example shows the switch.

```gts
import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import type { EvaPostService } from 'eva-ember-post';

export default class PostSetting extends Component {
  @service('eva-post') declare post: EvaPostService;

  <template>
    <label class="label gap-2">
      <input
        type="checkbox"
        class="toggle"
        checked={{this.post.enabled}}
        disabled={{this.post.unavailable}}
        {{on "change" this.post.toggle}}
      />
      Post effects
    </label>
    <p data-bloom="text">PATTERN BLUE</p>
  </template>
}
```

## API

### `<EvaPostLayer>` arguments

- `@theme` (`string`, required): The active theme. The layer draws over `eva-modern` and `eva-mono` only.

Blocks: none.

### `eva-post` service (`EvaPostService`)

Whether the post layer is on: a switch, the `P` key, and `?post=0|off`.

- `unavailable` (`boolean`): Set once WebGPU could not start; the layer then stays away.
- `enabled` (`boolean`): Whether the layer is switched on. `?post=0` or `off` turns it off; a choice is remembered.
- `setEnabled` (`(next: boolean) => void`): Switches it and remembers the choice.
- `toggle` (`() => void`): Flips `enabled`; the `P` key does the same.

## Accessibility and keyboard

- The layer is `aria-hidden` and ignores the pointer.
- The `P` key switches it, except while typing in a field. `?post=0` or `?post=off` turns it off for a visit; the switch is remembered.

## Themes

- Original: nothing is drawn.
- Modern: bloom with a colour fringe, grain and vignette.
- Mono: grey bloom with no fringe; `data-halation="off"` is set on the root.

## Related

- Theme service: Gives the active theme.
