import { ApplicationConfig } from '@angular/core';
import {
  provideRouter, withComponentInputBinding, withViewTransitions
} from '@angular/router';
import {
  provideHttpClient, withInterceptors, withFetch
} from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { routes } from './app.routes';
import { apiInterceptor } from './core/interceptors/api.interceptors';

/**
 * Configuration de l'application Angular 17 standalone.
 *
 * Pas de NgModule — configuration déclarative via providers.
 * Chaque provider est tree-shakable.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    // Router avec lazy loading, binding d'inputs et View Transitions API
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions(),
    ),

    // HttpClient avec l'intercepteur API (correlationId + gestion erreurs)
    // withFetch() : utilise l'API Fetch native (meilleure perf que XHR)
    provideHttpClient(
      withFetch(),
      withInterceptors([apiInterceptor]),
    ),

    // Animations (requis pour certaines transitions Angular Material)
    provideAnimations(),
  ],
};


/*
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes), provideClientHydration()
  ]
}; */
