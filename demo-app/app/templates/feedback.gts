import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { pageTitle } from 'ember-page-title';
import Popover from 'floating-ember/components/popover';
import Tooltip from 'floating-ember/components/tooltip';
import tooltip from 'floating-ember/modifiers/tooltip';
import Specimen from '../components/specimen.gts';

const showModal = (id: string) =>
  (document.getElementById(id) as HTMLDialogElement).showModal();

<template>
  {{pageTitle "Feedback"}}

  <Specimen @name="alert" @title="Alerts">
    <div class="grid gap-4 md:grid-cols-2">
      <div class="alert">
        <span>MAGI consensus pending. Awaiting third vote.</span>
      </div>
      <div class="alert alert-success">
        <span>Synchronisation nominal.</span>
      </div>
      <div class="alert alert-warning">
        <span>A.T. field output unstable.</span>
      </div>
      <div class="alert alert-error">
        <span>EMERGENCY: containment breach in sector 7.</span>
      </div>
    </div>
  </Specimen>

  <Specimen @name="progress" @title="Progress">
    <progress class="progress w-full" value="60" max="100"></progress>
    <progress
      class="progress progress-success w-full"
      value="30"
      max="100"
    ></progress>
    <progress
      class="progress progress-error w-full"
      value="85"
      max="100"
    ></progress>
  </Specimen>

  <Specimen @name="tooltip" @title="Tooltip">
    <div class="pt-8">
      <div class="tooltip" data-tip="Tooltip">
        <button type="button" class="btn">Hover target</button>
      </div>
    </div>
  </Specimen>

  <Specimen @name="floating-tooltip" @title="Tooltip (floating-ember)">
    <div class="flex flex-wrap gap-3">
      <button
        type="button"
        class="btn"
        data-test-tooltip="modifier"
        {{tooltip "Sync ratio 41.3%" placement="top" delay=0}}
      >Modifier</button>
      <Tooltip @placement="bottom" @delay={{0}} @arrow={{true}}>
        <:trigger as |trigger|>
          <button
            type="button"
            class="btn"
            data-test-tooltip="component"
            {{trigger}}
          >With arrow</button>
        </:trigger>
        <:content>Umbilical cable connected.</:content>
      </Tooltip>
    </div>
  </Specimen>

  <Specimen @name="popover" @title="Popover (floating-ember)">
    <div>
      <Popover>
        <:trigger as |trigger|>
          <button
            type="button"
            class="btn"
            data-test-popover
            {{trigger}}
          >Details</button>
        </:trigger>
        <:content>
          <div class="eva-pop-jp">搭乗</div>
          <h3 class="eva-pop-title">Entry plug</h3>
          <p class="eva-pop-desc">Plug inserted. LCL circulating.</p>
        </:content>
      </Popover>
    </div>
  </Specimen>

  <Specimen @name="dialog" @title="Modal">
    <button
      type="button"
      class="btn"
      data-open="dialog"
      {{on "click" (fn showModal "dialog")}}
    >Open dialog</button>
    <dialog id="dialog" class="modal" aria-labelledby="dialog-title">
      <div class="modal-box">
        <h3 id="dialog-title">Launch Unit-01?</h3>
        <p>The umbilical cable will be disconnected. Internal power lasts five
          minutes.</p>
        <form method="dialog" class="modal-action">
          <button type="submit" class="btn">Abort</button>
          <button type="submit" class="btn btn-primary">Launch</button>
        </form>
      </div>
    </dialog>
  </Specimen>
</template>
