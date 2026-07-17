import { Routes } from '@angular/router';

/**
 * Configuration des routes Angular — lazy loading par feature module.
 * Chaque route charge son composant à la demande (bundle splitting).
 */
export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    title: 'Dashboard — FinSecure',
  },
  {
    path: 'submit',
    loadComponent: () =>
      import('./features/submit/submit.component').then(m => m.SubmitComponent),
    title: 'Analyser une transaction — FinSecure',
  },
  {
    path: 'alerts',
    loadComponent: () =>
      import('./features/alerts/alerts.component').then(m => m.AlertsComponent),
    title: 'Alertes fraude — FinSecure',
  },
  {
    path: 'history',
    loadComponent: () =>
      import('./features/history/history.component').then(m => m.HistoryComponent),
    title: 'Historique — FinSecure',
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];


/* import { Routes } from '@angular/router';

export const routes: Routes = []; */
