import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { concat } from '@ember/helper';
import { on } from '@ember/modifier';
import { guidFor } from '@ember/object/internals';
import { htmlSafe } from '@ember/template';
import { modifier } from 'ember-modifier';
import EvaEmergencyHex from './emergency-hex.gts';
import { layoutWall, type EmergencyFrom } from '../emergency-wall.ts';

/** What the full wall does: flash, hold, dim slowly or blink. */
export type EmergencyPulse = 'strobe' | 'steady' | 'breathe' | 'blink';

/** What the takeover takes besides being open or closed. */
export interface EmergencyOptions {
  /**
   * Word printed on every tile, and the dialog's accessible name.
   * @default 'EMERGENCY'
   */
  label?: string;
  /** Short operator message in the dock; the dialog description. */
  message?: string;
  /** Incident code in the dock. */
  code?: string;
  /**
   * Allow Escape and show ACKNOWLEDGE. When false, only the parent closes it.
   * @default true
   */
  dismissible?: boolean;
  /** Called when ACKNOWLEDGE is pressed, before `onOpenChange`. */
  onAcknowledge?: () => void;
  /**
   * Seed for the tile ignition jitter.
   * @default 1995
   */
  seed?: number;
  /**
   * How the wall fills.
   * @default 'scatter'
   */
  from?: EmergencyFrom;
  /**
   * How long the wall takes to fill, ms.
   * @default 2800
   */
  igniteMs?: number;
  /**
   * What the full wall does.
   * @default 'strobe'
   */
  pulse?: EmergencyPulse;
}

interface Signature {
  Args: EmergencyOptions & {
    /** The takeover is raised while true. */
    open: boolean;
    /** Called with false on Escape and ACKNOWLEDGE. */
    onOpenChange?: (open: boolean) => void;
  };
  /** The dialog, `role="alertdialog"`, rendered while open or fading out. */
  Element: HTMLDialogElement;
}

/** The dock arrives and the wall starts to pulse this long after it is full, ms. */
const SETTLE_MS = 240;

interface WallSignature {
  Args: {
    label: string;
    seed: number;
    from: EmergencyFrom;
    pulse: EmergencyPulse;
    ignite: number;
  };
}

/** Re-reads the viewport on resize, and marks the wall settled once lit. */
const watch = modifier((_element: Element, [wall]: [Wall]) => {
  let frame = 0;
  const resize = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(wall.read);
  };
  window.addEventListener('resize', resize);
  const timer = window.setTimeout(wall.settle, wall.args.ignite + SETTLE_MS + 400);
  return () => {
    window.removeEventListener('resize', resize);
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
  };
});

const tileStyle = (tile: {
  x: number;
  y: number;
  delay: number;
  hi: number;
}) =>
  htmlSafe(
    `left: ${tile.x}px; top: ${tile.y}px; --emg-d: ${tile.delay}ms; --emg-hi: ${tile.hi.toFixed(2)}`,
  );

class Wall extends Component<WallSignature> {
  @tracked view = { w: window.innerWidth, h: window.innerHeight };
  @tracked settled = false;

  read = () => (this.view = { w: window.innerWidth, h: window.innerHeight });
  settle = () => (this.settled = true);

  get wall() {
    const { seed, from, ignite } = this.args;
    return layoutWall(this.view.w, this.view.h, seed, from, ignite);
  }

  <template>
    <div
      class="eu-emg-wall"
      data-pulse={{@pulse}}
      data-settled={{if this.settled ""}}
      aria-hidden="true"
      {{watch this}}
    >
      {{#let this.wall as |wall|}}
        {{#each wall.tiles key="key" as |tile|}}
          <div class="eu-emg-tile" style={{tileStyle tile}}>
            <EvaEmergencyHex
              @word={{@label}}
              @size={{wall.size}}
              @lit={{tile.lit}}
              @ignite={{true}}
              @decorative={{true}}
            />
          </div>
        {{/each}}
      {{/let}}
    </div>
  </template>
}

/**
 * Opens the dialog in the top layer, holds the page still, and on removal gives
 * focus back to whatever had it.
 */
const modal = modifier((dialog: HTMLDialogElement) => {
  const opener = document.activeElement;
  const root = document.documentElement;
  const overflow = root.style.overflow;
  dialog.showModal();
  root.style.overflow = 'hidden';
  return () => {
    root.style.overflow = overflow;
    dialog.close();
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
  };
});

/** While `open` is false, fades the dialog out and then has it removed. */
const leave = modifier(
  (dialog: HTMLDialogElement, [open, left]: [boolean, () => void]) => {
    if (open) return;
    dialog.setAttribute('data-ending-style', '');
    // 110ms from the stylesheet, or nothing under reduced motion
    const ms = parseFloat(getComputedStyle(dialog).transitionDuration) * 1000;
    const timer = window.setTimeout(left, ms);
    return () => {
      window.clearTimeout(timer);
      dialog.removeAttribute('data-ending-style');
    };
  },
);

/**
 * A full-viewport alarm takeover: a honeycomb of EvaEmergencyHex tiles that
 * pops on until the screen is wall, with a dock for the title, the message and
 * ACKNOWLEDGE.
 */
export default class EvaEmergency extends Component<Signature> {
  id = `eva-emergency-${guidFor(this)}`;

  /** Rendered: open, or still fading out. */
  private present = false;
  @tracked private departures = 0;

  get mounted() {
    void this.departures;
    if (this.args.open) this.present = true;
    return this.present;
  }

  left = () => {
    this.present = false;
    this.departures++;
  };

  get label() {
    return this.args.label ?? 'EMERGENCY';
  }

  get dismissible() {
    return this.args.dismissible ?? true;
  }

  get seed() {
    return this.args.seed ?? 1995;
  }

  get from() {
    return this.args.from ?? 'scatter';
  }

  get pulse() {
    return this.args.pulse ?? 'strobe';
  }

  get ignite() {
    return Math.max(0, this.args.igniteMs ?? 2800);
  }

  get style() {
    return htmlSafe(`--emg-full: ${this.ignite + SETTLE_MS}ms`);
  }

  dismiss = () => this.args.onOpenChange?.(false);

  acknowledge = () => {
    this.args.onAcknowledge?.();
    this.dismiss();
  };

  keydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      // preventDefault also stops the native cancel, which Chrome forces
      // through on a second press
      event.preventDefault();
      if (this.dismissible) this.dismiss();
    } else if (event.key === 'Tab') {
      // ACKNOWLEDGE is the only control, so focus stays where it is
      event.preventDefault();
      (event.currentTarget as Element)
        .querySelector<HTMLElement>('.eu-emg-ack')
        ?.focus();
    }
  };

  /** A close request that is not a key press, such as Android's back. */
  cancel = (event: Event) => {
    event.preventDefault();
    if (this.dismissible) this.dismiss();
  };

  <template>
    {{#if this.mounted}}
      <dialog
        class="eu-emg"
        data-bloom-cover
        role="alertdialog"
        tabindex="-1"
        aria-labelledby="{{this.id}}-title"
        aria-describedby={{if @message (concat this.id "-description")}}
        style={{this.style}}
        {{modal}}
        {{leave @open this.left}}
        {{on "keydown" this.keydown}}
        {{on "cancel" this.cancel}}
        ...attributes
      >
        <Wall
          @label={{this.label}}
          @seed={{this.seed}}
          @from={{this.from}}
          @pulse={{this.pulse}}
          @ignite={{this.ignite}}
        />
        <div class="eu-emg-crt" aria-hidden="true"></div>
        <div class="eu-emg-dock">
          <div class="eu-emg-head">
            <span class="eu-emg-jp" data-bloom="text" aria-hidden="true">非常事態</span>
            <h2
              class="eu-emg-title"
              data-bloom="text"
              id="{{this.id}}-title">{{this.label}}</h2>
            {{#if @code}}<span class="eu-emg-code">{{@code}}</span>{{/if}}
          </div>
          {{#if @message}}
            <p class="eu-emg-msg" id="{{this.id}}-description">{{@message}}</p>
          {{/if}}
          {{#if this.dismissible}}
            <button
              type="button"
              class="btn btn-emergency eu-emg-ack"
              {{on "click" this.acknowledge}}
            >ACKNOWLEDGE</button>
          {{/if}}
        </div>
      </dialog>
    {{/if}}
  </template>
}
