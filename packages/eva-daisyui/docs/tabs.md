# Tabs

A framed tab strip over one panel. Package: `eva-daisyui`.

## When to use it

Use tabs to switch between views of one subject without leaving the page. To choose a value use `EvaSegmented`.

## Install and setup

CSS only, from the `eva-daisyui` package. Needs Tailwind CSS v4 and daisyUI v5. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

## Examples

### Switching panels

You keep the selected tab and set `aria-selected`.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';

const TABS = ['Anatomy', 'Harmonics', 'Core hex'];
const isSame = (a: string, b: string) => (a === b ? 'true' : 'false');

export default class Tabs extends Component {
  @tracked tab = 'Anatomy';

  pick = (tab: string) => (this.tab = tab);

  <template>
    <div class="eva-tabs max-w-xl">
      <div role="tablist" class="tabs tabs-box">
        {{#each TABS as |tab|}}
          <button
            type="button"
            role="tab"
            class="tab"
            aria-selected={{isSame tab this.tab}}
            {{on "click" (fn this.pick tab)}}
          >{{tab}}</button>
        {{/each}}
      </div>
      <div role="tabpanel" class="eva-tabpanel">{{this.tab}} readout.</div>
    </div>
  </template>
}
```

## API

### Classes

- `eva-tabs`: The frame.
- `tabs / tabs-box`: The strip.
- `tab`: One tab.
- `tab-active`: The selected look without `aria-selected`.
- `eva-tabpanel`: The panel.

### Data and ARIA attributes

- `aria-selected`: `"true"` draws the selected tab.

## Accessibility and keyboard

- CSS only: it has the look, not the keyboard pattern. Each tab is a Tab stop; add arrow keys, `aria-controls` and panel ids if you need the full tabs pattern.
- Set `aria-selected` so the selected tab is announced.

## Themes

- Original: boxed, selected is a solid accent slab.
- Modern: a card, selected is white type on a tint.
- Mono: as Modern in greys.

## Related

- Segmented control: For a value.
- [Accordion](accordion.md): Stacked sections.
