import { pageTitle } from 'ember-page-title';
import Specimen from '../components/specimen.gts';

<template>
  {{pageTitle "Navigation"}}

  <Specimen @name="tabs" @title="Tabs">
    <div role="tablist" class="tabs tabs-box">
      <a role="tab" class="tab tab-active">Status</a>
      <a role="tab" class="tab">Log</a>
      <a role="tab" class="tab">Config</a>
    </div>
  </Specimen>

  <Specimen @name="accordion" @title="Accordion">
    <div class="collapse collapse-arrow">
      <input type="radio" name="acc" aria-label="01 Procedures" checked />
      <div class="collapse-title">01 Procedures</div>
      <div class="collapse-content">Follow the protocol exactly.</div>
    </div>
    <div class="collapse collapse-arrow">
      <input type="radio" name="acc" aria-label="02 Safeties" />
      <div class="collapse-title">02 Safeties</div>
      <div class="collapse-content">Do not disable the safeties.</div>
    </div>
  </Specimen>

  <Specimen @name="menu" @title="Menu">
    <ul class="menu bg-base-200 w-56">
      <li><a class="menu-active">Dashboard</a></li>
      <li><a>Telemetry</a></li>
      <li><a>Archive</a></li>
    </ul>
  </Specimen>

  <Specimen @name="popover" @title="Dropdown">
    <div class="dropdown">
      <div tabindex="0" role="button" class="btn">Unit options</div>
      <ul tabindex="-1" class="dropdown-content menu mt-1 w-56">
        <li><button type="button">Recalibrate</button></li>
        <li><button type="button">Eject plug</button></li>
      </ul>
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
