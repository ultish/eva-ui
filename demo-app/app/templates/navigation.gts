import { pageTitle } from 'ember-page-title';
import Popover from 'floating-ember/components/popover';
import { modifier } from 'ember-modifier';
import Specimen from '../components/specimen.gts';

/** floating-ember takes no attributes for its popover: name it from its title. */
const namesDialog = modifier((title: Element) => {
  title.closest('[role="dialog"]')?.setAttribute('aria-labelledby', title.id);
});

<template>
  {{pageTitle "Navigation"}}

  <Specimen @name="tabs" @title="Tabs">
    <div class="eva-tabs max-w-xl">
      <div role="tablist" class="tabs tabs-box">
        <button type="button" role="tab" class="tab tab-active">01 Anatomy</button>
        <button type="button" role="tab" class="tab">02 Harmonics</button>
        <button type="button" role="tab" class="tab">03 Core hex</button>
      </div>
      <div role="tabpanel" class="eva-tabpanel">Port shoulder pylon integrity
        34%. Sternal bio-core temperature 139.6°C.</div>
    </div>
  </Specimen>

  <Specimen @name="accordion" @title="Accordion">
    <div class="eva-accordion max-w-xl">
      <div class="collapse">
        <input
          type="radio"
          name="acc"
          aria-label="A.T. Field Neutralization"
          checked
        />
        <div class="collapse-title">
          <span class="eva-acc-num">01</span>
          <span>A.T. Field Neutralization</span>
          <span class="eva-jp">絶対恐怖領域</span>
        </div>
        <div class="collapse-content">Deploy opposing phase barrier to erode the
          hostile Pattern Blue field.</div>
      </div>
      <div class="collapse">
        <input type="radio" name="acc" aria-label="Entry Plug Depth" />
        <div class="collapse-title">
          <span class="eva-acc-num">02</span>
          <span>Entry Plug Depth</span>
          <span class="eva-jp">プラグ深度</span>
        </div>
        <div class="collapse-content">Do not disable the safeties.</div>
      </div>
    </div>
  </Specimen>

  <Specimen @name="collapsible" @title="Collapsible">
    <div class="collapse eva-collapsible max-w-md">
      <input type="checkbox" aria-label="Entry plug bio-metrics" checked />
      <div class="collapse-title">
        <div>
          <div class="eva-coll-jp">機密記録 · FILE 4088</div>
          <div>ENTRY PLUG BIO-METRICS</div>
        </div>
        <span class="btn" aria-hidden="true">
          <span class="eva-when-open">Conceal</span>
          <span class="eva-when-closed">Reveal</span>
        </span>
      </div>
      <div class="collapse-content">
        <div class="eva-kv-row"><span>PLUG DEPTH</span><strong
            class="text-error"
          >−14.6 (NEGATIVE)</strong></div>
        <div class="eva-kv-row"><span>LCL OXYGENATION</span><strong
            class="text-success"
          >99.9984%</strong></div>
        <div class="eva-kv-row"><span>EGO BOUNDARY</span><strong
          >STABLE</strong></div>
      </div>
    </div>
  </Specimen>

  <Specimen @name="menu" @title="Menu">
    {{! The items only show menu styling and go nowhere: an href would add }}
    {{! tab stops and a pointer cursor to a still specimen. }}
    {{! template-lint-disable link-href-attributes }}
    <ul class="menu bg-base-200 w-56">
      <li><a class="menu-active">Dashboard</a></li>
      <li><a>Telemetry</a></li>
      <li><a>Archive</a></li>
    </ul>
    {{! template-lint-enable link-href-attributes }}
  </Specimen>

  <Specimen @name="dropdown" @title="Dropdown">
    <div class="dropdown">
      <div tabindex="0" role="button" class="btn">Unit options</div>
      <ul tabindex="-1" class="dropdown-content menu mt-1 w-56">
        <li><button type="button">Recalibrate</button></li>
        <li><button type="button">Eject plug</button></li>
      </ul>
    </div>
  </Specimen>

  <Specimen @name="popover" @title="Popover">
    <div>
      <Popover @placement="bottom" @contentClass="eva-popover">
        <:trigger as |trigger|>
          <button
            type="button"
            class="btn"
            data-open="popover"
            {{trigger}}
          >Inspect sector K4-05 ▾</button>
        </:trigger>
        <:content>
          <div class="eva-pop-jp" aria-hidden="true">胸部核隔壁</div>
          <h3 class="eva-pop-title" id="sector-title" {{namesDialog}}>K4-05 ·
            Sternal bio-core</h3>
          <p class="eva-pop-desc">Core containment integrity at 41%. Recommend
            immediate coolant flood.</p>
        </:content>
      </Popover>
    </div>
  </Specimen>

  <Specimen @name="navbar" @title="Navbar">
    <div class="navbar">
      <div class="navbar-start"><a
          class="btn btn-ghost"
          href="#navbar"
        >NERV</a></div>
      <div class="navbar-end">
        <ul class="menu menu-horizontal">
          <li><a href="#navbar">Operations</a></li>
          <li><a href="#navbar">Personnel</a></li>
        </ul>
      </div>
    </div>
  </Specimen>

  <Specimen @name="link" @title="Link">
    <p>MAGI requires confirmation.
      <a class="link" href="#link">Read the protocol</a></p>
  </Specimen>

  <Specimen @name="divider" @title="Divider">
    <div class="divider">OR</div>
    <div class="divider"></div>
  </Specimen>
</template>
