# Alert dialog

A modal that asks for confirmation of something destructive. Package: `eva-ember`.

## When to use it

Use `<EvaAlertDialog />` when the user must answer: a click outside does not close it. For other modal tasks use a `dialog` with `modal`.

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
import { EvaAlertDialog } from 'eva-ember';
```

## Examples

### Confirm a severance

Keep `@open` yourself and close it in `@onClose`.

```gts
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { EvaAlertDialog } from 'eva-ember';

export default class Sever extends Component {
  @tracked open = false;
  @tracked answer = 'none';

  show = () => (this.open = true);

  close = (confirmed: boolean) => {
    this.open = false;
    this.answer = confirmed ? 'confirmed' : 'aborted';
  };

  <template>
    <button
      type="button"
      class="btn btn-emergency"
      {{on "click" this.show}}
    >Sever cable</button>
    <p class="label">Answer: {{this.answer}}</p>
    <EvaAlertDialog
      @open={{this.open}}
      @jp="電源供給切断確認"
      @title="Sever the umbilical cable?"
      @cancel="Abort"
      @confirm="Confirm sever"
      @onClose={{this.close}}
    >The unit drops to internal battery.</EvaAlertDialog>
  </template>
}
```

## API

### Classes

- `modal / modal-box / modal-action`: The component renders them.
- `eva-emergency`: The alarm frame.
- `eva-hazard`: The bar.
- `eva-dialog-jp`: `@jp`.

### `<EvaAlertDialog>` arguments

- `@open` (`boolean`, required): Opens the dialog as a modal while true. Set it to false in `@onClose`.
- `@title` (`string`, required): The heading, which names the dialog.
- `@jp` (`string`, optional): The kanji above the title.
- `@cancel` (`string`, required): The safe button; it has focus when the dialog opens.
- `@confirm` (`string`, required): The destructive button's text.
- `@onClose` (`(confirmed: boolean) => void`, required): Called when the dialog closes; Escape and cancel give false.

Blocks: 

- `default`: The description, under the title.

`...attributes` goes to an `HTMLDialogElement`: The dialog.

## Accessibility and keyboard

- `role="alertdialog"`, named by the title and described by the block.
- Focus starts on the first button (cancel). Escape gives `false`.
- With reduced motion it opens without scaling.

## Themes

- Original: alarm frame, glow and hazard bar.
- Modern: hairline with a fine hatch.
- Mono: the alarm is white.

## Related

- Modal: Other modal tasks.
- [Toast](toast.md): No answer needed.
