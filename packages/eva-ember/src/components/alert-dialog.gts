import { on } from '@ember/modifier';
import { guidFor } from '@ember/object/internals';
import Component from '@glimmer/component';
import { modifier } from 'ember-modifier';

interface Signature {
  Args: {
    /** Opens the dialog as a modal while true. Set it to false in `@onClose`. */
    open: boolean;
    /** The heading, which names the dialog. */
    title: string;
    /** The kanji above the title. */
    jp?: string;
    /** The safe button; it has focus when the dialog opens. */
    cancel: string;
    /** The destructive button's text. */
    confirm: string;
    /** Called when the dialog closes; Escape and cancel give false. */
    onClose: (confirmed: boolean) => void;
  };
  Blocks: {
    /** The description, under the title. */
    default: [];
  };
  /** The dialog. */
  Element: HTMLDialogElement;
}

const modal = modifier((dialog: HTMLDialogElement, [open]: [boolean]) => {
  if (open && !dialog.open) {
    dialog.returnValue = '';
    dialog.showModal();
  } else if (!open && dialog.open) {
    dialog.close();
  }
});

/** A modal that must be answered: no click outside closes it. */
export default class EvaAlertDialog extends Component<Signature> {
  id = `eva-alert-dialog-${guidFor(this)}`;

  closed = (event: Event) =>
    this.args.onClose(
      (event.target as HTMLDialogElement).returnValue === 'confirm',
    );

  <template>
    <dialog
      class="modal"
      role="alertdialog"
      aria-labelledby="{{this.id}}-title"
      aria-describedby="{{this.id}}-description"
      {{modal @open}}
      {{on "close" this.closed}}
      ...attributes
    >
      <div class="modal-box eva-emergency">
        <div class="eva-hazard" aria-hidden="true"></div>
        {{#if @jp}}
          <div class="eva-dialog-jp" aria-hidden="true">{{@jp}}</div>
        {{/if}}
        <h3 id="{{this.id}}-title">{{@title}}</h3>
        <p id="{{this.id}}-description">{{yield}}</p>
        <form method="dialog" class="modal-action">
          <button type="submit" class="btn">{{@cancel}}</button>
          <button
            type="submit"
            class="btn btn-emergency"
            value="confirm"
          >{{@confirm}}</button>
        </form>
      </div>
    </dialog>
  </template>
}
