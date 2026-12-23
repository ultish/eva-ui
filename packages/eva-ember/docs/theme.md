# Theme service

The `theme` service switches between the three themes and remembers the choice. Package: `eva-ember`.

## When to use it

Inject `theme` to read or change the theme. It sets `data-theme` on `<html>`, so you need no markup of your own. `select` remembers the choice in `localStorage`. A `?theme=` in the URL wins over it and is not itself remembered.

If your app never switches, set `data-theme` on `<html>` and skip the service. The attribute is applied when the service is first looked up, so inject it in your application template's class.

## Install and setup

From `eva-ember`, styled by `eva-daisyui`. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

/* relative to this CSS file */
@source "../../node_modules/eva-ember/dist";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

The addon registers the service; inject it with `@service`. It needs the router service, which every Ember app has.

```
@service declare theme: ThemeService;
```

Declare the query param on your application controller. The addon cannot do this for you. Without it `select` does not put `?theme=` in the URL, and Ember does not keep the param across links:

```
// app/controllers/application.ts
import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';

export default class ApplicationController extends Controller {
  queryParams = ['theme'];

  @tracked theme: string | null = null;
}
```

## Examples

### A switcher

Selecting changes the whole page.

```gts
import Component from '@glimmer/component';
import { service } from '@ember/service';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { THEMES, type ThemeService } from 'eva-ember';

const isSame = (a: string, b: string) => (a === b ? 'true' : 'false');

export default class Switcher extends Component {
  @service declare theme: ThemeService;

  <template>
    <div class="flex flex-wrap gap-2" role="group" aria-label="Theme (example)">
      {{#each THEMES as |name|}}
        <button
          type="button"
          class="btn"
          data-example-theme={{name}}
          aria-pressed={{isSame name this.theme.current}}
          {{on "click" (fn this.theme.select name)}}
        >{{name}}</button>
      {{/each}}
    </div>
  </template>
}
```

### Checking a stored name

`parseTheme` returns `undefined` for anything that is not a theme.

```gts
import { parseTheme } from 'eva-ember';

const describe = (value: string) => parseTheme(value) ?? 'not a theme';

<template>
  <p>eva-mono: {{describe "eva-mono"}}</p>
  <p>solarized: {{describe "solarized"}}</p>
</template>
```

## API

### Data and ARIA attributes

- `data-theme`: On `<html>`: `eva-original`, `eva-modern` or `eva-mono`. The service writes it.

### `theme` service (`ThemeService`)

Holds the active theme and writes it to `<html data-theme>`.

- `current` (`Theme`): The active theme. `?theme=` in the URL wins over the one remembered in `localStorage` (key `eva-theme`); the first visit gives `eva-original`.
- `select` (`(theme: Theme) => void`): Applies and remembers a theme, and puts it in the URL when routing (the application controller must declare the `theme` query param).

### Exported types

#### `Theme`

One of the names in `THEMES`.

```ts
type Theme = (typeof THEMES)[number];
```

### Helpers

- `const THEMES = ['eva-original', 'eva-modern', 'eva-mono'] as const`: The three theme names, in display order.

- `parseTheme(value: unknown): Theme | undefined`: The theme named by `value`, or `undefined` for anything else. Use it on a URL or stored value.

## Accessibility and keyboard

- Offer the switch as buttons with `aria-pressed` or a radio group, as in the example.
- Changing theme does not move focus.

## Themes

- Original is the default.
- Modern and Mono change structure as well as colour.
- Canvas components re-read their colours when `data-theme` changes.

## Related

- [Toggle group](toggle-group.md): Pressed buttons.
