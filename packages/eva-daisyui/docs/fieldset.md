# Fieldset

daisyUI's `fieldset` with Eva legend, labels and hint. Package: `eva-daisyui`.

## When to use it

Use a fieldset for fields that belong together.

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

### Registration



```gts
<template>
  <fieldset class="fieldset bg-base-200 border border-base-300 p-4">
    <legend class="fieldset-legend">Pilot registration</legend>
    <label class="label" for="doc-pilot">Name</label>
    <input id="doc-pilot" class="input w-full" />
    <p class="label">Third Child and later.</p>
  </fieldset>
</template>
```

### A form that submits

Stop the page reload with `preventDefault`, then read the named controls with `FormData`.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export default class PilotForm extends Component {
  @tracked sent = '';

  submit = (event: Event) => {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    this.sent = ['pilot', 'unit']
      .map((name) => data.get(name) as string)
      .join(' / ');
  };

  <template>
    <form {{on "submit" this.submit}}>
      <fieldset class="fieldset">
        <legend class="fieldset-legend">Assignment</legend>
        <label class="label" for="form-pilot">Pilot</label>
        <input id="form-pilot" name="pilot" class="input" required />
        <label class="label" for="form-unit">Unit</label>
        <select id="form-unit" name="unit" class="select">
          <option>Unit-00</option>
          <option>Unit-01</option>
        </select>
        <button type="submit" class="btn btn-primary">Assign</button>
      </fieldset>
    </form>
    <p role="status">{{this.sent}}</p>
  </template>
}
```

## API

### Classes

- `fieldset`: The group.
- `fieldset-legend`: Its caption.
- `label`: A field label; on a `<p>`, a hint.

## Accessibility and keyboard

- The legend names the group.
- Join each `label` to its field with `for`. A `p.label` hint is not tied to a field unless you use `aria-describedby`.

## Themes

- Original: caps accent legend and labels, muted mono hint.
- Modern: underline fields inside.
- Mono: as Modern in greys.

## Related

- Input: `EvaField` for one field.
