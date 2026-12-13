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
    <div class="grid max-w-xl gap-4">
      <div class="alert alert-success" role="status">
        <div>
          <div class="eva-alert-head">
            <span class="eva-jp">通常待機</span>
            <span class="eva-alert-title">External umbilical nominal</span>
          </div>
          <p>Main energy supply grid synchronized at 99.998% LCL purity.</p>
        </div>
      </div>
      <div class="alert alert-warning" role="alert">
        <div>
          <div class="eva-alert-head">
            <span class="eva-jp">警戒態勢</span>
            <span class="eva-alert-title">Blood type: pattern blue detected</span>
          </div>
          <p>Unidentified airborne entity approaching Sector 07.</p>
        </div>
      </div>
      <div class="alert alert-error" role="alert">
        <div>
          <div class="eva-alert-head">
            <span class="eva-jp">非常事態</span>
            <span class="eva-alert-title">Emergency · internal battery only</span>
          </div>
          <p>Umbilical conduit severed. Active limit 04:58 remaining.</p>
        </div>
      </div>
    </div>
  </Specimen>

  <Specimen @name="hazard" @title="Hazard bar and caption">
    <div class="max-w-xl space-y-3">
      <div class="eva-hazard" aria-hidden="true"></div>
      <div class="eva-jp" lang="ja">非常事態</div>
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
    <progress
      class="progress progress-grey progress-sm w-full"
      value="45"
      max="100"
      aria-label="Small grey"
    ></progress>
    <progress
      class="progress progress-success progress-lg w-full"
      value="62"
      max="100"
      aria-label="Large mint"
    ></progress>
  </Specimen>

  <Specimen @name="tooltip" @title="Tooltip">
    <div class="pt-16 pl-32">
      <div
        class="tooltip"
        data-tip="Mesolimbic neural pathway linking pilot psyche to biomechanical core."
      >
        <button type="button" class="btn">A10 nerve</button>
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

  <Specimen @name="floating-popover" @title="Popover (floating-ember)">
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
        <div class="eva-dialog-jp" aria-hidden="true">挿入管設定</div>
        <h3 id="dialog-title">Entry plug configuration</h3>
        <p>Update unit callsign and neural dampening offset before launch
          confirmation.</p>
        <fieldset class="fieldset">
          <label class="label" for="dialog-unit">Unit designation</label>
          <input id="dialog-unit" class="input w-full" value="KESTREL-04" />
        </fieldset>
        <form method="dialog" class="modal-action">
          <button type="submit" class="btn">Close</button>
          <button type="submit" class="btn btn-primary">Commit</button>
        </form>
      </div>
    </dialog>
  </Specimen>

  <Specimen @name="alert-dialog" @title="Alert dialog">
    <button
      type="button"
      class="btn btn-emergency"
      data-open="alert-dialog"
      {{on "click" (fn showModal "alert-dialog")}}
    >Sever umbilical cable</button>
    <dialog
      id="alert-dialog"
      class="modal"
      role="alertdialog"
      aria-labelledby="alert-dialog-title"
    >
      <div class="modal-box eva-emergency">
        <div class="eva-hazard" aria-hidden="true"></div>
        <div class="eva-dialog-jp" aria-hidden="true">電源供給切断確認</div>
        <h3 id="alert-dialog-title">Confirm umbilical cable severance?</h3>
        <p>Unit-01 will drop immediately to internal battery reserve.</p>
        <form method="dialog" class="modal-action">
          <button type="submit" class="btn">Abort</button>
          <button type="submit" class="btn btn-emergency">Confirm sever</button>
        </form>
      </div>
    </dialog>
  </Specimen>
</template>
