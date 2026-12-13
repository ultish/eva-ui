import { registerDestructor } from '@ember/destroyable';
import type Owner from '@ember/owner';
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';

export type ToastVariant = 'amber' | 'mint' | 'emergency';

export interface ToastInput {
  message: string;
  /** The kanji before the message. */
  jp?: string;
  variant?: ToastVariant;
  /** Dismissed after this many ms; without it the toast stays, as in Eva. */
  duration?: number;
}

export interface Toast {
  id: number;
  message: string;
  jp: string | undefined;
  variant: ToastVariant;
}

/** Eva's stack holds three; a fourth pushes the oldest off. */
const LIMIT = 3;

export default class ToastService extends Service {
  /** Newest first. */
  @tracked toasts: readonly Toast[] = [];

  private nextId = 0;
  private timers = new Map<number, number>();

  constructor(owner?: Owner) {
    super(owner);
    registerDestructor(this, () =>
      this.timers.forEach((timer) => window.clearTimeout(timer)),
    );
  }

  push = ({ message, jp, variant = 'amber', duration }: ToastInput): number => {
    const id = ++this.nextId;
    const all = [{ id, message, jp, variant }, ...this.toasts];
    all.slice(LIMIT).forEach((toast) => this.clearTimer(toast.id));
    this.toasts = all.slice(0, LIMIT);
    if (duration) {
      this.timers.set(
        id,
        window.setTimeout(() => this.dismiss(id), duration),
      );
    }
    return id;
  };

  dismiss = (id: number): void => {
    this.clearTimer(id);
    this.toasts = this.toasts.filter((toast) => toast.id !== id);
  };

  private clearTimer(id: number): void {
    window.clearTimeout(this.timers.get(id));
    this.timers.delete(id);
  }
}

declare module '@ember/service' {
  interface Registry {
    toast: ToastService;
  }
}
