import { Injectable, signal, computed } from '@angular/core';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

/**
 * Service de notifications toast — utilise les Signals Angular 17.
 * Pas de Subject/BehaviorSubject : plus simple, détection de changements
 * automatique dans les composants OnPush.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {

  private readonly _toasts = signal<Toast[]>([]);

  /** Signal en lecture seule exposé aux composants */
  readonly toasts = computed(() => this._toasts());

  success(message: string, duration = 3000): void {
    this.add(message, 'success', duration);
  }

  error(message: string, duration = 4000): void {
    this.add(message, 'error', duration);
  }

  warning(message: string, duration = 3500): void {
    this.add(message, 'warning', duration);
  }

  info(message: string, duration = 3000): void {
    this.add(message, 'info', duration);
  }

  dismiss(id: string): void {
    this._toasts.update(list => list.filter(t => t.id !== id));
  }

  private add(message: string, type: ToastType, duration: number): void {
    const id = crypto.randomUUID();
    this._toasts.update(list => [...list, { id, message, type }]);
    setTimeout(() => this.dismiss(id), duration);
  }
}
