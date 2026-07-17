import {
  Component, OnInit, inject, signal, computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransactionService } from '../../core/services/transaction.service';
import { TransactionResponse, RiskLevel } from '../../core/models/transaction.model';
import { RiskBadgeComponent, StatusBadgeComponent, ScoreBarComponent } from '../../shared/components/badge.component';
import { AmountPipe } from '../../shared/pipes/amount.pipe';
import { DatePipe, ShortIdPipe, ReasonsPipe } from '../../shared/pipes/format.pipe';

@Component({
  selector: 'fs-alerts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgClass, FormsModule,
    RiskBadgeComponent, StatusBadgeComponent, ScoreBarComponent,
    AmountPipe, DatePipe, ShortIdPipe, ReasonsPipe,
  ],
  template: `
    <div class="page">

      <!-- FILTRES -->
      <div class="search-row">
        <input class="input search" [(ngModel)]="searchQuery"
          placeholder="Rechercher par compte, bénéficiaire…"
          (ngModelChange)="onFilterChange()" />
        <select class="input select" [(ngModel)]="levelFilter" (ngModelChange)="onFilterChange()">
          <option value="">Tous les niveaux</option>
          <option value="CRITICAL">CRITICAL</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
        </select>
        <button class="btn-ghost" (click)="load()">Actualiser</button>
      </div>

      <!-- CONTENU -->
      <div class="content-grid">

        <!-- TABLE ALERTES -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">Transactions signalées</span>
            <span class="count mono">{{ filtered().length }} alerte(s)</span>
          </div>

          @if (filtered().length === 0) {
            <div class="empty">
              <span>Aucune alerte correspondant aux critères</span>
            </div>
          } @else {
            @for (tx of filtered(); track tx.id) {
              <div class="alert-row" [ngClass]="{ selected: selectedId() === tx.id }"
                (click)="select(tx)">
                <div class="dot" [ngClass]="(tx.riskLevel ?? 'low').toLowerCase()"></div>
                <div class="row-main">
                  <div class="row-account mono accent">{{ tx.accountId }}</div>
                  <div class="row-bene muted">{{ tx.beneficiaryId }}</div>
                </div>
                <div class="mono danger right">{{ tx.amount | fsAmount : tx.currency }}</div>
                <span class="country-badge">{{ tx.destinationCountry }}</span>
                <fs-risk-badge [level]="tx.riskLevel" />
                <span class="score-num" [style.color]="scoreColor(tx.riskScore)">{{ tx.riskScore }}</span>
                <div class="muted small right">{{ tx.createdAt | fsDate }}</div>
              </div>
            }
          }
        </div>

        <!-- DETAIL -->
        <div class="card detail-card">
          <div class="card-header">
            <span class="card-title">Détail</span>
          </div>

          @if (!selected()) {
            <div class="empty-detail">
              <span class="muted">Sélectionner une transaction</span>
            </div>
          } @else {
            <div class="detail-body">

              <!-- Score -->
              <div class="detail-score-row">
                <div>
                  <div class="detail-score" [style.color]="scoreColor(selected()!.riskScore)">
                    {{ selected()!.riskScore }}/100
                  </div>
                  <fs-risk-badge [level]="selected()!.riskLevel" />
                </div>
                <div class="detail-right">
                  <fs-status-badge [status]="selected()!.status" />
                  <div class="uuid">{{ selected()!.id | fsShortId }}</div>
                </div>
              </div>

              <!-- Barre -->
              <div class="score-track">
                <div class="score-fill"
                  [style.width.%]="selected()!.riskScore ?? 0"
                  [style.background]="scoreColor(selected()!.riskScore)">
                </div>
              </div>

              <!-- Champs -->
              @for (field of detailFields(); track field.label) {
                <div class="detail-field">
                  <span class="detail-label">{{ field.label }}</span>
                  <span class="detail-value mono">{{ field.value }}</span>
                </div>
              }

              <!-- Raisons -->
              @if (selected()!.alertReasons) {
                <div class="reasons-section">
                  <div class="reasons-title">Déclencheurs</div>
                  <div class="reasons-list">
                    @for (r of selected()!.alertReasons | fsReasons; track r) {
                      <span class="reason-chip">{{ r }}</span>
                    }
                  </div>
                </div>
              }

            </div>
          }
        </div>

      </div>
    </div>
  `,
  styles: [`
    .page { padding: 20px; }

    /* FILTRES */
    .search-row { display:flex; gap:8px; margin-bottom:16px; align-items:center; }
    .input { background:#1C2128; border:1px solid #30363D; color:#E6EDF3; padding:8px 10px; border-radius:6px; font-size:13px; font-family:inherit; outline:none; transition:border .15s; }
    .input:focus { border-color:#00D4AA; }
    .input::placeholder { color:#586069; }
    .search { flex:1; max-width:280px; }
    .select { cursor:pointer; width:160px; }
    .btn-ghost { background:transparent; border:1px solid #30363D; color:#8B949E; padding:8px 14px; border-radius:6px; font-size:13px; cursor:pointer; font-family:inherit; }
    .btn-ghost:hover { border-color:#484F58; color:#E6EDF3; }

    /* LAYOUT */
    .content-grid { display:grid; grid-template-columns:1fr 340px; gap:12px; }
    .card { background:#161B22; border:1px solid #30363D; border-radius:6px; }
    .card-header { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid #30363D; }
    .card-title { font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:.07em; color:#8B949E; }
    .count { font-size:11px; color:#586069; }

    /* ALERT ROWS */
    .alert-row { display:grid; grid-template-columns:8px 1fr auto auto auto auto auto; align-items:center; gap:10px; padding:10px 16px; border-bottom:1px solid rgba(255,255,255,.04); cursor:pointer; transition:background .1s; }
    .alert-row:last-child { border-bottom:none; }
    .alert-row:hover { background:rgba(255,255,255,.03); }
    .alert-row.selected { background:rgba(0,212,170,.05); border-left:2px solid #00D4AA; padding-left:14px; }
    .dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .dot.critical { background:#F85149; box-shadow:0 0 6px #F85149; }
    .dot.high     { background:#E3B341; }
    .dot.medium   { background:#BC8CFF; }
    .dot.low      { background:#3FB950; }
    .row-main { min-width:0; }
    .row-account { font-size:12px; font-weight:500; }
    .row-bene { font-size:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .right { text-align:right; }

    /* DETAIL */
    .detail-card { overflow:hidden; }
    .empty { padding:24px; text-align:center; color:#586069; font-size:12px; }
    .empty-detail { display:flex; align-items:center; justify-content:center; padding:48px 24px; }
    .detail-body { padding:14px; }
    .detail-score-row { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; }
    .detail-score { font-family:'IBM Plex Mono',monospace; font-size:24px; font-weight:500; margin-bottom:6px; }
    .detail-right { text-align:right; display:flex; flex-direction:column; gap:4px; align-items:flex-end; }
    .score-track { height:4px; background:#22272E; border-radius:2px; overflow:hidden; margin-bottom:14px; }
    .score-fill  { height:100%; border-radius:2px; transition:width .4s; }
    .detail-field { display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid rgba(255,255,255,.04); }
    .detail-field:last-of-type { border-bottom:none; }
    .detail-label { font-size:11px; color:#586069; }
    .detail-value { font-size:11px; color:#E6EDF3; }
    .reasons-section { margin-top:12px; }
    .reasons-title { font-size:11px; color:#8B949E; text-transform:uppercase; letter-spacing:.06em; margin-bottom:6px; }
    .reasons-list { display:flex; flex-wrap:wrap; gap:6px; }
    .reason-chip { background:rgba(248,81,73,.1); border:1px solid rgba(248,81,73,.3); color:#F85149; padding:3px 8px; border-radius:3px; font-size:10px; font-family:'IBM Plex Mono',monospace; }
    .country-badge { background:#22272E; color:#8B949E; padding:2px 6px; border-radius:3px; font-size:10px; font-family:'IBM Plex Mono',monospace; }
    .score-num { font-family:'IBM Plex Mono',monospace; font-size:12px; }

    /* UTILS */
    .mono { font-family:'IBM Plex Mono',monospace; font-size:11px; }
    .muted { color:#8B949E; }
    .small { font-size:11px; }
    .accent { color:#00D4AA; }
    .danger { color:#F85149; }
    .uuid { font-family:'IBM Plex Mono',monospace; font-size:10px; color:#586069; }
  `],
})
export class AlertsComponent implements OnInit {

  private readonly txService = inject(TransactionService);

  private readonly allAlerts = signal<TransactionResponse[]>([]);
  readonly selectedId = signal<string | null>(null);

  searchQuery = '';
  levelFilter = '';

  // Computed signal pour le filtrage réactif
  readonly filtered = computed(() => {
    const q     = this.searchQuery.toLowerCase();
    const level = this.levelFilter as RiskLevel | '';
    return this.allAlerts().filter(t => {
      const matchQ = !q
        || (t.accountId ?? '').toLowerCase().includes(q)
        || (t.beneficiaryId ?? '').toLowerCase().includes(q);
      const matchL = !level || t.riskLevel === level;
      return matchQ && matchL;
    });
  });

  readonly selected = computed(() =>
    this.allAlerts().find(t => t.id === this.selectedId()) ?? null
  );

  readonly detailFields = computed(() => {
    const tx = this.selected();
    if (!tx) return [];
    const fmt = (d: string | null) => d ? new Date(d).toLocaleString('fr-FR') : '—';
    return [
      { label: 'Compte source',  value: tx.accountId },
      { label: 'Bénéficiaire',   value: tx.beneficiaryId },
      { label: 'Montant',        value: new Intl.NumberFormat('fr-FR',{style:'currency',currency:tx.currency}).format(tx.amount) },
      { label: 'Destination',    value: tx.destinationCountry },
      { label: 'Type',           value: tx.transactionType },
      { label: 'Créé',           value: fmt(tx.createdAt) },
      { label: 'Analysé',        value: fmt(tx.analyzedAt) },
      { label: 'Ref. externe',   value: tx.externalReference ?? '—' },
    ];
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    const data = this.txService.getMockData().filter(t => t.status === 'FLAGGED');
    this.allAlerts.set(data);
  }

  select(tx: TransactionResponse): void {
    this.selectedId.set(tx.id);
  }

  onFilterChange(): void {
    // Le computed() se recalcule automatiquement — rien à faire ici
    // La méthode est utilisée dans le template pour (ngModelChange)
  }

  scoreColor(score: number | null): string {
    const s = score ?? 0;
    if (s >= 90) return '#F85149';
    if (s >= 75) return '#E3B341';
    if (s >= 31) return '#BC8CFF';
    return '#3FB950';
  }
}
