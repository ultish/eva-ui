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

const BRIEFING = `## Sortie order

Hold at the **Geofront**.`;

export default class Briefing extends Component {
  markdown = BRIEFING;

  save = (markdown: string) => (this.markdown = markdown);

  <template>
    <MilkdownEditor @value={{BRIEFING}} @onChange={{this.save}} />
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

- The editable area is a textbox reached with Tab; the frame shows the focus ring.
- The addon gives it no name: add an `aria-label` to `.ProseMirror` if the page has no other cue.

## Themes

- Original: framed like a textarea, headings in caps.
- Modern: underline only.
- Mono: as Modern in greys.

## Related

- Textarea: Plain text.
