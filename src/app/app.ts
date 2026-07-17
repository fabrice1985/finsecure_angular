import {
  Component, OnInit, OnDestroy, inject,
  ChangeDetectionStrategy, signal, computed,
} from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { interval, Subscription, startWith, switchMap } from 'rxjs';
import { TransactionService } from './core/services/transaction.service';
import { ToastContainerComponent } from './shared/components/toast.component';

@Component({
  selector: 'fs-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AsyncPipe, ToastContainerComponent],
  template: `
    <fs-toast-container />

    <!-- NAV -->
    <nav class="nav" role="navigation" aria-label="Navigation principale">
      <div class="nav-brand">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00D4AA" stroke-width="2" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
        FinSecure
      </div>

      <div class="nav-tabs" role="tablist">
        <a class="nav-tab" routerLink="/dashboard" routerLinkActive="active" role="tab">
          Dashboard
        </a>
        <a class="nav-tab" routerLink="/submit" routerLinkActive="active" role="tab">
          Analyser
        </a>
        <a class="nav-tab" routerLink="/alerts" routerLinkActive="active" role="tab">
          Alertes
          @if (alertCount() > 0) {
            <span class="alert-pill" [attr.aria-label]="alertCount() + ' alertes actives'">{{ alertCount() }}</span>
          }
        </a>
        <a class="nav-tab" routerLink="/history" routerLinkActive="active" role="tab">
          Historique
        </a>
      </div>

      <!-- Statut backend -->
      <div class="nav-status" [attr.aria-label]="'Backend ' + (backendOnline() ? 'en ligne' : 'hors ligne')">
        <span class="status-dot" [class.online]="backendOnline()" [class.offline]="!backendOnline()"></span>
        <span class="status-label">
          {{ backendOnline() ? 'backend:8081' : 'mode démo' }}
        </span>
      </div>
    </nav>

    <!-- ROUTER OUTLET -->
    <main role="main">
      <router-outlet />
    </main>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      background: #0D1117;
      color: #E6EDF3;
      font-family: 'Inter', sans-serif;
    }

    /* NAV */
    .nav {
      display: flex; align-items: center; gap: 0;
      background: #161B22; border-bottom: 1px solid #30363D;
      padding: 0 16px; height: 48px; position: sticky; top: 0; z-index: 100;
    }
    .nav-brand {
      font-family: 'IBM Plex Mono', monospace; font-size: 14px;
      font-weight: 500; color: #00D4AA; letter-spacing: .02em;
      margin-right: 24px; display: flex; align-items: center; gap: 8px;
      flex-shrink: 0;
    }
    .nav-tabs {
      display: flex; gap: 0; flex: 1;
    }
    .nav-tab {
      padding: 0 14px; height: 48px; display: flex; align-items: center;
      gap: 6px; cursor: pointer; color: #8B949E; font-size: 12px;
      font-weight: 500; border-bottom: 2px solid transparent;
      text-decoration: none; transition: all .15s; white-space: nowrap;
    }
    .nav-tab:hover { color: #E6EDF3; background: rgba(255,255,255,.04); }
    .nav-tab.active { color: #00D4AA; border-bottom-color: #00D4AA; }
    .alert-pill {
      background: #F85149; color: #fff; border-radius: 10px;
      padding: 0 5px; font-size: 10px; font-family: 'IBM Plex Mono', monospace;
      margin-left: 2px; line-height: 16px;
    }

    /* STATUS */
    .nav-status {
      display: flex; align-items: center; gap: 6px;
      font-size: 11px; color: #586069;
      font-family: 'IBM Plex Mono', monospace; flex-shrink: 0;
    }
    .status-dot {
      width: 6px; height: 6px; border-radius: 50%;
      transition: background .3s;
    }
    .status-dot.online  { background: #3FB950; animation: pulse 2s infinite; }
    .status-dot.offline { background: #E3B341; }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50%       { opacity: .4; }
    }
    .status-label { font-size: 11px; }

    main { min-height: calc(100vh - 48px); }
  `],
})
export class AppComponent implements OnInit, OnDestroy {

  private readonly txService = inject(TransactionService);
  private healthSub?: Subscription;

  readonly backendOnline = signal(false);
  readonly alertCount    = computed(() =>
    // Compte les alertes dans les données mock / réelles
    this.txService.getMockData().filter(t => t.status === 'FLAGGED').length
  );

  ngOnInit(): void {
    // Vérification backend toutes les 30 secondes
    this.healthSub = interval(30_000).pipe(
      startWith(0),
      switchMap(() => this.txService.checkHealth()),
    ).subscribe(online => this.backendOnline.set(!!online));
  }

  ngOnDestroy(): void {
    this.healthSub?.unsubscribe();
  }
}








/* import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('finsecure-angular');
} */
