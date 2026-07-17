import {
  Component, inject, ChangeDetectionStrategy
} from '@angular/core';
import { NgClass, NgFor } from '@angular/common';
import { NotificationService } from '../../core/services/notification.service';

/**
 * Conteneur de toasts — placé une seule fois dans AppComponent.
 * Utilise computed() signal — pas de subscription manuelle.
 */
@Component({
  selector: 'fs-toast-container',
  standalone: true,
  imports: [NgClass, NgFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-container" aria-live="polite">
      @for (toast of notification.toasts(); track toast.id) {
        <div class="toast" [ngClass]="toast.type" role="alert">
          <span class="icon">
            @if (toast.type === 'success') { ✓ }
            @else if (toast.type === 'error') { ✕ }
            @else if (toast.type === 'warning') { ⚠ }
            @else { ℹ }
          </span>
          <span class="msg">{{ toast.message }}</span>
          <button class="dismiss" (click)="notification.dismiss(toast.id)" aria-label="Fermer">×</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-container {
      position: fixed; top: 60px; right: 16px;
      display: flex; flex-direction: column; gap: 8px; z-index: 1000;
    }
    .toast {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 14px; border-radius: 6px;
      font-size: 12px; font-weight: 500;
      animation: slideIn .2s ease; min-width: 280px; max-width: 400px;
    }
    @keyframes slideIn { from { opacity:0; transform:translateX(12px); } to { opacity:1; transform:translateX(0); } }
    .success { background: rgba(63,185,80,.12); border: 1px solid rgba(63,185,80,.35); color: #3FB950; }
    .error   { background: rgba(248,81,73,.12); border: 1px solid rgba(248,81,73,.35); color: #F85149; }
    .warning { background: rgba(227,179,65,.12); border: 1px solid rgba(227,179,65,.35); color: #E3B341; }
    .info    { background: rgba(88,166,255,.1);  border: 1px solid rgba(88,166,255,.3);  color: #58A6FF; }
    .icon { font-size: 14px; flex-shrink: 0; }
    .msg  { flex: 1; line-height: 1.4; }
    .dismiss {
      background: none; border: none; cursor: pointer;
      color: inherit; font-size: 16px; opacity: .6; padding: 0 2px;
    }
    .dismiss:hover { opacity: 1; }
  `],
})
export class ToastContainerComponent {
  readonly notification = inject(NotificationService);
}
