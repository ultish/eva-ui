# Input, textarea and field

Text fields, with Eva's caps label and a clear button. Package: `eva-ember`.

## When to use it

Use `class="input"` or `class="textarea"` on native controls. `<EvaField />` puts a label over one control; `<EvaInputGroup />` is a text input with a CLR button.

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

Import in a template or module:

```
import { EvaField, EvaInputGroup } from 'eva-ember';
```

## Examples

### Field and input group

Give `field.id` to the control so the label names it.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { EvaField, EvaInputGroup } from 'eva-ember';

export default class AccessCode extends Component {
  @tracked code = 'CODE: 418-AAA';

  setCode = (code: string) => (this.code = code);

  <template>
    <EvaField @label="Directive access code" as |field|>
      <EvaInputGroup
        id={{field.id}}
        placeholder="ENTER CODE..."
        @value={{this.code}}
        @onInput={{this.setCode}}
      />
    </EvaField>
  </template>
}
```

### Textarea



```gts
import { EvaField } from 'eva-ember';

<template>
  <EvaField @label="Bridge operator log" as |field|>
    <textarea id={{field.id}} class="textarea w-full" rows="3"></textarea>
  </EvaField>
</template>
```

## API

### Classes

- `input`: A text input.
- `textarea`: A multi-line input.
- `eva-field`: The field wrapper.
- `eva-field-label`: The caps label.
- `eva-input-group`: The framed row.
- `eva-input-clear`: The CLR button.

### Data and ARIA attributes

- `disabled / readonly`: Hides the clear button.

### `<EvaField>` arguments

- `@label` (`string`, required): The label's text.

Blocks: 

- `default`: Give `field.id` to the control, so the label names it.

`...attributes` goes to an `HTMLDivElement`: The field wrapper.

### `<EvaInputGroup>` arguments

- `@value` (`string`, required): The text in the input. The component keeps no state of its own.
- `@onInput` (`(value: string) => void`, required): Called with the new text on every keystroke, and with `''` on clear.

Blocks: none.

`...attributes` goes to an `HTMLInputElement`: Attributes go to the input.

## Accessibility and keyboard

- `EvaField` renders a real `<label for>`.
- The clear button is named "Clear", is a Tab stop after the input, and returns focus to the input. The theme hides it while the input is disabled or read-only.
- The CLR button is a `button type="button"`, so inside a form it clears and does not submit.
- `EvaField` makes the `id` itself and takes no argument for it. To choose the id, write your own `<label class="label" for="pilot">` as on the Fieldset page.

## Themes

- Original: a full 1.5px frame on the page colour.
- Modern: an underline only.
- Mono: as Modern in greys.

## Related

- Fieldset: Several fields with one legend.
- Select: Choosing from a list.
