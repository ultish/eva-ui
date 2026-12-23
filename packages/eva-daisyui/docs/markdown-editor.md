# Markdown editor (milkdown-ember)

milkdown-ember's editor drawn as an Eva field. Package: `eva-daisyui`.

## When to use it

Use it to edit markdown as formatted text. For plain text use a textarea.

This page covers the Eva theme. For every argument see [milkdown-ember](https://github.com/ultish/milkdown-ember#readme).

## Install and setup

Install `milkdown-ember`. Import the Eva theme and both addon stylesheets, `chrome.css` first:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

@import "milkdown-ember/styles/chrome.css" layer(components);
@import "milkdown-ember/styles/theme.css" layer(components);
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

## Examples

### Editing a briefing

`@onChange` gives you the markdown.

```gts
import Component from '@glimmer/component';
import MilkdownEditor from 'milkdown-ember/components/milkdown-editor';
import { modifier } from 'ember-modifier';

const BRIEFING = `## Sortie order

Hold at the **Geofront**.`;

// the editor keeps Tab for itself: hand it back, so keyboard users can leave
const tabLeaves = modifier((element: HTMLElement) => {
  const release = (event: KeyboardEvent) => {
    if (event.key === 'Tab') event.stopPropagation();
  };
  element.addEventListener('keydown', release, true);
  return () => element.removeEventListener('keydown', release, true);
});

export default class Briefing extends Component {
  markdown = BRIEFING;

  save = (markdown: string) => (this.markdown = markdown);

  <template>
    <div {{tabLeaves}}>
      <MilkdownEditor @value={{BRIEFING}} @onChange={{this.save}} />
    </div>
  </template>
}
```

## API

### Classes

- `milkdown`: The addon renders it; `eva-daisyui` themes it.

### Required markup

- Required: `chrome.css` and then `theme.css`, both in `layer(components)`, under an Eva `data-theme`.

### CSS variables

- `--milkdown-ember-surface`: One of the `--milkdown-ember-*` variables the integration maps to Eva tokens.

## Accessibility and keyboard

- On its own the editor keeps Tab (to indent), so a keyboard user who enters it cannot Tab out. The example's `tabLeaves` modifier gives Tab back to the browser; list items then cannot be indented with Tab. The frame shows the focus ring.
- The addon gives it no name: add an `aria-label` to `.ProseMirror` if the page has no other cue.

## Themes

- Original: framed like a textarea, headings in caps.
- Modern: underline only.
- Mono: as Modern in greys.

## Related

- Textarea: Plain text.
