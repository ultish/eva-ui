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
