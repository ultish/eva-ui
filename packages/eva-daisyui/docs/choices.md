# Select list (choices-ember)

choices-ember (Choices.js) drawn as Eva's select. Package: `eva-daisyui`.

## When to use it

Use it for search, multiple selection or long lists. For a short plain list the native select is enough.

This page covers the Eva theme. For every argument see [choices-ember](https://github.com/ultish/choices-ember#readme).

## Install and setup

Install `choices-ember` and `choices.js`. Import the Eva theme (which holds the Choices rules) and the stock Choices stylesheet below the utilities:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

@import "choices.js/public/assets/styles/choices.css" layer(components);
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

## Examples

### Single and multiple

`labelId` names the control from your own label.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import Choices from 'choices-ember/components/choices';

const UNITS = ['EVA-00', 'EVA-01', 'EVA-02'].map((unit) => ({
  value: unit,
  label: unit,
}));
// Eva's select has no search box, and no "press to select" hint.
const SINGLE = {
  searchEnabled: false,
  shouldSort: false,
  itemSelectText: '',
  labelId: 'doc-choices-lead',
};
// placeholderValue also names the text input
const MULTI = {
  shouldSort: false,
  itemSelectText: '',
  placeholderValue: 'Add wing unit',
};

export default class Units extends Component {
  @tracked lead = 'EVA-01';
  @tracked wing = ['EVA-00'];

  setLead = (value: string | string[] | null) => (this.lead = value as string);
  setWing = (value: string | string[] | null) =>
    (this.wing = value as string[]);

  <template>
    <span class="eva-field-label" id="doc-choices-lead">Lead unit</span>
    <Choices
      @theme="default"
      @options={{UNITS}}
      @value={{this.lead}}
      @onChange={{this.setLead}}
      @config={{SINGLE}}
    />
    <span class="eva-field-label">Wing units</span>
    <Choices
      @type="multiple"
      @theme="default"
      @options={{UNITS}}
      @value={{this.wing}}
      @onChange={{this.setWing}}
      @config={{MULTI}}
    />
  </template>
}
```

## API

### Classes

- `choices`: The addon renders it; `eva-daisyui` themes it.

### Required markup

- Required options: the stock stylesheet in `layer(components)`, and `@theme="default"` (the default). The `daisy` preset adds utility classes that beat Eva's rules.

### CSS variables

- `--choices-primary-color`: One of the `--choices-*` variables the integration maps to Eva tokens.

## Accessibility and keyboard

- Arrows move, Enter selects, Escape closes.
- Give every control a name: `labelId` in `@config` points a single select at your label, and `placeholderValue` names the multiple select's text input.

## Themes

- Original: accent frame and glow, solid accent highlight.
- Modern: underline trigger, tinted highlight.
- Mono: as Modern in greys.

## Related

- [Select](select.md): The native control.
