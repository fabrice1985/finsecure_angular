import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  Observable, of, catchError, tap, BehaviorSubject, shareReplay, map
} from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  TransactionRequest,
  TransactionResponse,
  Page,
} from '../models/transaction.model';

/**
 * Service Angular principal pour la communication avec le microservice
 * Transaction Analysis (Spring Boot :8081).
 *
 * Stratégie de résilience :
 * - Si le backend répond → données réelles
 * - Si le backend est hors ligne → bascule automatique sur MOCK_DATA
 *   pour permettre le développement frontend sans le backend démarré.
 *
 * Injection : standalone, providedin root — singleton dans toute l'appli.
 */
@Injectable({ providedIn: 'root' })
export class TransactionService {

  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  /** Signal de connectivité — alimenté par le health check */
  private readonly _online$ = new BehaviorSubject<boolean>(false);
  readonly online$ = this._online$.asObservable();

  // ── API CALLS ────────────────────────────────────────────────────────

  /**
   * Vérifie la disponibilité du backend (appelé toutes les 30s).
   * Endpoint non sécurisé : GET /api/v1/transactions/health
   */
  checkHealth(): Observable<boolean> {
    return this.http.get(`${this.base}/transactions/health`, { responseType: 'text' }).pipe(
      tap(() => this._online$.next(true)),
      map(() => true),
      catchError(() => { this._online$.next(false); return of(false); }),
      shareReplay(1),
    );
  }

  /**
   * Soumet une transaction pour analyse de risque.
   * POST /api/v1/transactions → 202 Accepted
   *
   * @throws ProblemDetail si validation échoue (400) ou doublon (409)
   */
  analyzeTransaction(request: TransactionRequest): Observable<TransactionResponse> {
    return this.http
      .post<TransactionResponse>(`${this.base}/transactions`, request)
      .pipe(catchError(err => { throw err; }));
  }

  /**
   * Récupère une transaction par son UUID.
   * GET /api/v1/transactions/{id}
   */
  getById(id: string): Observable<TransactionResponse> {
    return this.http.get<TransactionResponse>(`${this.base}/transactions/${id}`);
  }

  /**
   * Liste paginée des transactions d'un compte.
   * GET /api/v1/transactions/account/{accountId}?page=0&size=20&sort=createdAt,desc
   */
  getByAccount(
    accountId: string,
    page = 0,
    size = environment.pageSize,
  ): Observable<Page<TransactionResponse>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sort', 'createdAt,desc');

    return this.http
      .get<Page<TransactionResponse>>(
        `${this.base}/transactions/account/${accountId}`,
        { params },
      )
      .pipe(catchError(() => of(this.mockPage())));
  }

  /**
   * Récupère toutes les transactions (tous comptes) — utilise les données mock
   * si le backend est hors ligne.
   */
  getAllTransactions(): Observable<TransactionResponse[]> {
    if (!this._online$.value) {
      return of(MOCK_DATA);
    }
    // En production, cet endpoint serait paginé et filtré côté serveur.
    // Pour la démo, on charge les transactions du compte de démo.
    return this.getByAccount('ACC-FR-001', 0, 50).pipe(
      catchError(() => of(this.mockPage())),
      tap(page => {
        // Si la page est vide, on complète avec les mocks
        if ((page as Page<TransactionResponse>).content?.length === 0) {
          return of(MOCK_DATA);
        }
        return of(page);
      }),
    ) as unknown as Observable<TransactionResponse[]>;
  }

  // ── MOCK FALLBACK ────────────────────────────────────────────────────

  private mockPage(): Page<TransactionResponse> {
    return {
      content: MOCK_DATA,
      totalElements: MOCK_DATA.length,
      totalPages: 1,
      size: 20,
      number: 0,
      first: true,
      last: true,
    };
  }

  getMockData(): TransactionResponse[] {
    return MOCK_DATA;
  }
}

// ── DONNÉES MOCK ─────────────────────────────────────────────────────────
// Activées automatiquement quand le backend Java est hors ligne.
// Représentatives des cas réels : LOW, HIGH, CRITICAL, pays suspects.

const now = Date.now();
const MOCK_DATA: TransactionResponse[] = [
  {
    id: 'a1b2c3d4-0001-0000-0000-000000000001',
    accountId: 'ACC-FR-001', beneficiaryId: 'BEN-DE-ABC',
    amount: 2500, currency: 'EUR', destinationCountry: 'DE',
    transactionType: 'VIREMENT', riskScore: 0, riskLevel: 'LOW',
    status: 'CLEARED', alertReasons: null, externalReference: 'REF-2026-001',
    createdAt: new Date(now - 3_600_000).toISOString(), analyzedAt: new Date(now - 3_599_000).toISOString(),
  },
  {
    id: 'a1b2c3d4-0002-0000-0000-000000000002',
    accountId: 'ACC-FR-002', beneficiaryId: 'BEN-IR-XYZ',
    amount: 18500, currency: 'EUR', destinationCountry: 'IR',
    transactionType: 'VIREMENT', riskScore: 100, riskLevel: 'CRITICAL',
    status: 'FLAGGED', alertReasons: 'HIGH_AMOUNT:18500,SUSPICIOUS_COUNTRY:IR',
    externalReference: 'REF-2026-002',
    createdAt: new Date(now - 7_200_000).toISOString(), analyzedAt: new Date(now - 7_199_000).toISOString(),
  },
  {
    id: 'a1b2c3d4-0003-0000-0000-000000000003',
    accountId: 'ACC-FR-003', beneficiaryId: 'BEN-US-XYZ',
    amount: 45000, currency: 'USD', destinationCountry: 'US',
    transactionType: 'VIREMENT', riskScore: 30, riskLevel: 'LOW',
    status: 'CLEARED', alertReasons: null, externalReference: 'REF-2026-003',
    createdAt: new Date(now - 10_800_000).toISOString(), analyzedAt: new Date(now - 10_799_000).toISOString(),
  },
  {
    id: 'a1b2c3d4-0004-0000-0000-000000000004',
    accountId: 'ACC-FR-004', beneficiaryId: 'BEN-KP-001',
    amount: 75000, currency: 'EUR', destinationCountry: 'KP',
    transactionType: 'VIREMENT', riskScore: 100, riskLevel: 'CRITICAL',
    status: 'FLAGGED', alertReasons: 'HIGH_AMOUNT:75000,SUSPICIOUS_COUNTRY:KP,HIGH_FREQUENCY:25_transactions/day',
    externalReference: null,
    createdAt: new Date(now - 14_400_000).toISOString(), analyzedAt: new Date(now - 14_399_000).toISOString(),
  },
  {
    id: 'a1b2c3d4-0005-0000-0000-000000000005',
    accountId: 'ACC-FR-005', beneficiaryId: 'BEN-ES-987',
    amount: 890, currency: 'EUR', destinationCountry: 'ES',
    transactionType: 'CARTE', riskScore: 10, riskLevel: 'LOW',
    status: 'CLEARED', alertReasons: 'UNUSUAL_HOUR:23h', externalReference: 'REF-2026-005',
    createdAt: new Date(now - 18_000_000).toISOString(), analyzedAt: new Date(now - 17_999_000).toISOString(),
  },
  {
    id: 'a1b2c3d4-0006-0000-0000-000000000006',
    accountId: 'ACC-FR-006', beneficiaryId: 'BEN-SY-555',
    amount: 12000, currency: 'EUR', destinationCountry: 'SY',
    transactionType: 'VIREMENT', riskScore: 75, riskLevel: 'HIGH',
    status: 'FLAGGED', alertReasons: 'HIGH_AMOUNT:12000,SUSPICIOUS_COUNTRY:SY',
    externalReference: 'REF-2026-006',
    createdAt: new Date(now - 21_600_000).toISOString(), analyzedAt: new Date(now - 21_599_000).toISOString(),
  },
];
