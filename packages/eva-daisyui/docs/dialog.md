# Modal

A native `<dialog>` with daisyUI's `modal`. Package: `eva-daisyui`.

## When to use it

Use a modal for a short task that must be finished or dismissed before going on. For a destructive confirmation use the alert dialog.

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

### Open and close

A `form method="dialog"` closes it.

```gts
import { on } from '@ember/modifier';

const open = () =>
  (document.getElementById('doc-dialog') as HTMLDialogElement).showModal();

<template>
  <button type="button" class="btn" {{on "click" open}}>Open dialog</button>
  <dialog id="doc-dialog" class="modal" aria-labelledby="doc-dialog-title">
    <div class="modal-box">
      <div class="eva-dialog-jp" aria-hidden="true">挿入管設定</div>
      <h3 id="doc-dialog-title">Entry plug</h3>
      <p>Confirm the callsign before launch.</p>
      <form method="dialog" class="modal-action">
        <button type="submit" class="btn">Close</button>
        <button type="submit" class="btn btn-primary">Commit</button>
      </form>
    </div>
  </dialog>
</template>
```

## API

### Classes

- `modal`: The dialog.
- `modal-box`: The panel.
- `modal-action`: The button row.
- `eva-dialog-jp`: Kanji above the title.

## Accessibility and keyboard

- `showModal()` traps focus and Escape closes it; focus returns to the opener.
- Name it with `aria-labelledby`.
- With reduced motion it opens without scaling.

## Themes

- Original: 2.5px accent frame and glow.
- Modern: hairline overlay with a large shadow.
- Mono: as Modern in greys.

## Related

- Alert dialog: Confirmations.
