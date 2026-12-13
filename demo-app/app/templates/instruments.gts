import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { pageTitle } from 'ember-page-title';
import {
  EvaAlertFlash,
  EvaCountdown,
  EvaCountdownDigits,
  EvaEmergencyHex,
  type AlertFlashVariant,
} from 'eva-ember';
import {
  AreaChartDemo,
  BarChartDemo,
  LineChartDemo,
} from '../components/chart-demos.gts';
import Specimen from '../components/specimen.gts';

const VARIANTS = ['emergency', 'danger', 'alert'] as const;
const ALIGNS = ['center', 'marquee'] as const;

const same = (a: string, b: string) => (a === b ? 'true' : 'false');

class AlertFlashDemo extends Component {
  @tracked variant: AlertFlashVariant = 'emergency';
  @tracked align: (typeof ALIGNS)[number] = 'center';
  @tracked firing = false;

  setVariant = (variant: AlertFlashVariant) => (this.variant = variant);
  setAlign = (align: (typeof ALIGNS)[number]) => (this.align = align);
  fire = () => (this.firing = true);
  done = () => (this.firing = false);

  <template>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="join">
        {{#each VARIANTS as |variant|}}
          <button
            type="button"
            class="btn btn-sm join-item"
            aria-pressed={{same variant this.variant}}
            {{on "click" (fn this.setVariant variant)}}
          >{{variant}}</button>
        {{/each}}
      </div>
      <div class="join">
        {{#each ALIGNS as |align|}}
          <button
            type="button"
            class="btn btn-sm join-item"
            aria-pressed={{same align this.align}}
            {{on "click" (fn this.setAlign align)}}
          >{{align}}</button>
        {{/each}}
      </div>
      <button
        type="button"
        class="btn btn-sm btn-error"
        {{on "click" this.fire}}
      >
        Fire full screen · 3 s
      </button>
    </div>
    <div class="relative aspect-video">
      <EvaAlertFlash
        @contained={{true}}
        @variant={{this.variant}}
        @align={{this.align}}
      />
    </div>
    <EvaAlertFlash
      @open={{this.firing}}
      @variant={{this.variant}}
      @align={{this.align}}
      @duration={{3000}}
      @onDone={{this.done}}
    />
  </template>
}

<template>
  {{pageTitle "Instruments"}}

  <Specimen @name="alert-flash" @title="Alert Flash">
    <AlertFlashDemo />
    <div class="relative h-56">
      <EvaAlertFlash
        @contained={{true}}
        @variant="danger"
        @word="OVERHEAT"
        @jp="過熱"
        @tag="CORE"
      />
    </div>
    <div class="relative h-56">
      <EvaAlertFlash
        @contained={{true}}
        @variant="alert"
        @word="LOCKDOWN"
        @tag="SECTOR 7"
        @align="center"
        @rate={{1}}
      />
    </div>
    <div class="relative h-56">
      <EvaAlertFlash @contained={{true}} @word="KESTREL-04" @speed={{0.3}} />
    </div>
  </Specimen>

  <Specimen @name="emergency-hex" @title="Emergency Hex">
    <div
      class="relative mx-auto aspect-[420/372] w-full max-w-[420px]"
      role="group"
      aria-label="Three emergency tiles"
    >
      <EvaEmergencyHex
        @decorative={{true}}
        class="absolute top-[25.6%] left-0 h-auto w-[47.6%]"
      />
      <EvaEmergencyHex
        @decorative={{true}}
        class="absolute top-0 left-[38.4%] h-auto w-[47.6%]"
      />
      <EvaEmergencyHex
        @decorative={{true}}
        class="absolute top-[50.4%] left-[38.4%] h-auto w-[47.6%]"
      />
    </div>
    <div class="flex flex-wrap items-center justify-center gap-4">
      <EvaEmergencyHex @size={{96}} />
      <EvaEmergencyHex @size={{96}} @word="EVACUATE" @tone="amber" />
      <EvaEmergencyHex @size={{96}} @word="STANDBY" @tone="grey" />
      <EvaEmergencyHex @size={{96}} @lit={{true}} />
    </div>
    <div class="flex flex-wrap items-center justify-center gap-4">
      <EvaEmergencyHex />
      <EvaEmergencyHex @word="LOCKDOWN" @size={{140}} @tone="amber" />
      <EvaEmergencyHex @word="STANDBY" @size={{140}} @tone="grey" />
      <EvaEmergencyHex
        @word="KESTREL-04"
        @size={{160}}
        @lit={{true}}
        @grain={{false}}
        @ignite={{true}}
      />
    </div>
  </Specimen>

  <Specimen @name="countdown" @title="Countdown">
    <EvaCountdown class="mx-auto max-w-[680px]" />
    <div
      class="eu-countdown-chassis mx-auto max-w-[420px]"
      data-power="internal"
    >
      <EvaCountdownDigits @mins="4" @secs="54" @centis="08" />
    </div>
    <div
      class="eu-countdown-chassis mx-auto max-w-[420px]"
      data-power="external"
    >
      <EvaCountdownDigits @mins="4" @secs="54" @centis="08" />
    </div>
    <div
      class="eu-countdown-chassis mx-auto max-w-[420px]"
      data-power="internal"
    >
      <EvaCountdownDigits @mins="0" @secs="09" @centis="87" />
    </div>
  </Specimen>

  <AreaChartDemo />

  <BarChartDemo />

  <LineChartDemo />
</template>
