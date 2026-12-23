# Toast

Short notices pushed from code through the `toast` service and shown by `<EvaToastStack />`. Package: `eva-ember`.

## When to use it

Use a toast to report something that happened and needs no answer: a job finished, a target was identified.

If the user must decide something use `EvaAlertDialog`. For a message that belongs to one part of the page use a daisyUI `alert` there.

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

The addon registers the `toast` service; inject it with `@service`. Put one `<EvaToastStack />` in your application template. It sits where you put it; daisyUI's positioning classes pin it to a corner:

```
<div class="toast toast-top toast-end">
  <EvaToastStack />
</div>
```

## Examples

### Stack and push

The stack shows the newest first and holds three.

```gts
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { EvaToastStack, type ToastService } from 'eva-ember';

export default class ToastPush extends Component {
  @service declare toast: ToastService;

  nominal = () =>
    this.toast.push({
      variant: 'mint',
      jp: '冷却完了',
      message: 'COOLANT FLOOD COMPLETE',
    });

  emergency = () =>
    this.toast.push({ variant: 'emergency', message: 'UMBILICAL SEVERED' });

  <template>
    <div class="grid gap-3">
      <div class="flex flex-wrap gap-3">
        <button
          type="button"
          class="btn btn-nominal"
          data-push="mint"
          {{on "click" this.nominal}}
        >Nominal</button>
        <button
          type="button"
          class="btn btn-emergency"
          data-push="emergency"
          {{on "click" this.emergency}}
        >Emergency</button>
      </div>
      <EvaToastStack />
    </div>
  </template>
}
```

### Duration and dismiss

Without `duration` a toast stays until dismissed. These appear in the stack of the example above.

```gts
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import type { ToastService } from 'eva-ember';

// Assumes one <EvaToastStack /> is already on the page.
export default class ToastDismiss extends Component {
  @service declare toast: ToastService;
  @tracked lastId: number | null = null;

  brief = () =>
    this.toast.push({ message: 'GONE IN 4 SECONDS', duration: 4000 });

  stay = () => (this.lastId = this.toast.push({ message: 'STANDING BY' }));

  clear = () => {
    if (this.lastId !== null) this.toast.dismiss(this.lastId);
  };

  <template>
    <div class="flex flex-wrap gap-3">
      <button type="button" class="btn" {{on "click" this.brief}}>Brief</button>
      <button type="button" class="btn" {{on "click" this.stay}}>Stay</button>
      <button type="button" class="btn" {{on "click" this.clear}}>Dismiss it</button>
    </div>
  </template>
}
```

## API

### `<EvaToastStack>` arguments

None.

Blocks: none.

`...attributes` goes to an `HTMLDivElement`: The `.eva-toast-stack` root, an `aria-live="polite"` region.

### `toast` service (`ToastService`)

Holds the toasts that `<EvaToastStack />` shows. Three at most.

- `toasts` (`readonly Toast[]`): Newest first.
- `push` (`(input: ToastInput) => number`): Adds a toast on top and returns its id. A fourth toast drops the oldest.
- `dismiss` (`(id: number) => void`): Removes the toast with this id; an unknown id does nothing.

### Exported types

#### `Toast`

A toast that is on the stack.

- `id` (`number`, required): The number `push` returned; pass it to `dismiss`.
- `message` (`string`, required): The text of the toast.
- `jp` (`string | undefined`, required): The kanji before the message.
- `variant` (`ToastVariant`, required): The toast's colour.

#### `ToastInput`

What you pass to `push`.

- `message` (`string`, required): The text of the toast.
- `jp` (`string`, optional): The kanji before the message.
- `variant` (`ToastVariant`, optional, default `'amber'`): The toast's colour.
- `duration` (`number`, optional): Dismissed after this many ms; without it the toast stays, as in Eva.

#### `ToastVariant`

The colour of a toast: amber, mint, or the alarm colour.

```ts
type ToastVariant = 'amber' | 'mint' | 'emergency';
```

## Accessibility and keyboard

- The stack is an `aria-live="polite"` region. Keep it rendered all the time, so that new toasts are announced.
- Every toast has a button named "Dismiss notification"; Tab reaches it and Enter or Space presses it.
- A toast never takes focus. With `duration` it disappears by itself, so use that only for what the user can afford to miss.
- Emergency toasts are announced politely too. For an interruption use `EvaAlertDialog` or `EvaEmergency`.
- With reduced motion the toast fades in without sliding.

## Themes

- Original: a 2px frame by variant, with a glow on emergency.
- Modern: a hairline frame with a shadow and an upper-case message.
- Mono: greys, with emergency in white.

## Related

- Alert dialog: `EvaAlertDialog` when an answer is needed.
- Alert flash: `EvaAlertFlash` for a full-screen alarm.
- Button: What usually triggers a toast.
