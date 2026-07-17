import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpErrorResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification.service';

/**
 * Intercepteur HTTP fonctionnel (Angular 17 standalone).
 *
 * Responsabilités :
 * 1. Injecte un X-Correlation-ID UUID sur chaque requête (traçabilité DORA)
 * 2. Ajoute le header Content-Type : application/json
 * 3. Gère les erreurs HTTP de façon centralisée (toast + log)
 */
export const apiInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
) => {
  const notification = inject(NotificationService);

  // ── 1. Enrichissement des headers ─────────────────────────────────
  const correlationId = crypto.randomUUID();
  const enriched = req.clone({
    setHeaders: {
      'X-Correlation-ID': correlationId,
      'X-Client': 'finsecure-angular/1.0',
    },
  });

  // ── 2. Gestion centralisée des erreurs ────────────────────────────
  return next(enriched).pipe(
    catchError((error: HttpErrorResponse) => {
      let message = 'Une erreur inattendue est survenue';

      if (error.status === 0) {
        message = 'Backend inaccessible — vérifier que le service Java est démarré';
      } else if (error.status === 400 && error.error?.fieldErrors) {
        const fields = Object.entries(error.error.fieldErrors)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ');
        message = `Données invalides — ${fields}`;
      } else if (error.status === 409) {
        message = error.error?.detail ?? 'Transaction déjà traitée';
      } else if (error.status === 404) {
        message = 'Ressource introuvable';
      } else if (error.status >= 500) {
        message = `Erreur serveur (${error.status}) — contacter l'équipe backend`;
      } else if (error.error?.detail) {
        message = error.error.detail;
      }

      console.error(`[ApiInterceptor] ${error.status} | correlationId=${correlationId}`, error);
      notification.error(message);

      return throwError(() => error);
    }),
  );
};
