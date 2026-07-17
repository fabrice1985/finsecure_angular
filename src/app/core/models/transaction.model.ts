/**
 * Modèles TypeScript alignés 1-pour-1 avec les DTOs Java Spring Boot.
 * Toute modification du DTO Java doit se répercuter ici.
 */

// ── Enums (miroir exact des enums Java) ────────────────────────────────

export type TransactionStatus =
  | 'PENDING'
  | 'ANALYZING'
  | 'CLEARED'
  | 'FLAGGED'
  | 'BLOCKED';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type Currency = 'EUR' | 'USD' | 'GBP' | 'CHF';

export type TransactionType =
  | 'VIREMENT'
  | 'PRELEVEMENT'
  | 'CARTE'
  | 'CHEQUE';

// ── Request DTO (POST /api/v1/transactions) ────────────────────────────

export interface TransactionRequest {
  accountId: string;
  beneficiaryId: string;
  amount: number;
  currency: Currency;
  destinationCountry: string;   // ISO 3166-1 alpha-2
  transactionType: TransactionType;
  externalReference?: string;
}

// ── Response DTO (retourné par le backend) ─────────────────────────────

export interface TransactionResponse {
  id: string;                   // UUID
  accountId: string;
  beneficiaryId: string;
  amount: number;
  currency: Currency;
  destinationCountry: string;
  transactionType: TransactionType;
  riskScore: number | null;     // 0-100, null si pas encore analysé
  riskLevel: RiskLevel | null;
  status: TransactionStatus;
  alertReasons: string | null;  // "HIGH_AMOUNT:50000,SUSPICIOUS_COUNTRY:KP"
  externalReference: string | null;
  createdAt: string;            // ISO 8601
  analyzedAt: string | null;
}

// ── Page Spring Data (réponse paginée) ────────────────────────────────

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;               // page courante (0-indexed)
  first: boolean;
  last: boolean;
}

// ── Problem Detail (RFC 9457 — erreurs Spring Boot 3) ─────────────────

export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  timestamp?: string;
  fieldErrors?: Record<string, string>;
}

// ── KPIs calculés côté frontend ───────────────────────────────────────

export interface DashboardKpis {
  total: number;
  flagged: number;
  riskRate: number;             // %
  avgScore: number;
}

export interface RiskDistribution {
  level: RiskLevel;
  count: number;
  percentage: number;
}
