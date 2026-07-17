import {
  Component, OnInit, inject, signal, computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AsyncPipe, NgClass } from '@angular/common';
import { TransactionService } from '../../core/services/transaction.service';
import { TransactionResponse, DashboardKpis, RiskDistribution } from '../../core/models/transaction.model';
import { RiskBadgeComponent, StatusBadgeComponent, ScoreBarComponent } from '../../shared/components/badge.component';
import { AmountPipe } from '../../shared/pipes/amount.pipe';
import { DatePipe, ShortIdPipe } from '../../shared/pipes/format.pipe';

@Component({
  selector: 'fs-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink, NgClass, AsyncPipe,
    RiskBadgeComponent, StatusBadgeComponent, ScoreBarComponent,
    AmountPipe, DatePipe, ShortIdPipe,
  ],
  template: `
    <div class="page">

      <!-- KPI GRID -->
      <div class="kpi-grid">
        <div class="kpi k-teal">
          <div class="kpi-label">Transactions analysées</div>
          <div class="kpi-value">{{ kpis().total }}</div>
          <div class="kpi-sub">Dernières 24h</div>
        </div>
        <div class="kpi k-red">
          <div class="kpi-label">Alertes actives</div>
          <div class="kpi-value">{{ kpis().flagged }}</div>
          <div class="kpi-sub">Statut FLAGGED</div>
        </div>
        <div class="kpi k-amber">
          <div class="kpi-label">Taux de risque</div>
          <div class="kpi-value">{{ kpis().riskRate }}%</div>
          <div class="kpi-sub">Transactions suspectes</div>
        </div>
        <div class="kpi k-green">
          <div class="kpi-label">Score moyen</div>
          <div class="kpi-value">{{ kpis().avgScore }}</div>
          <div class="kpi-sub">Sur 100 points</div>
        </div>
      </div>

      <!-- MAIN CONTENT -->
      <div class="section-row">

        <!-- Transactions récentes -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">Transactions récentes</span>
            <button class="btn-ghost" (click)="load()" [disabled]="loading()">
              {{ loading() ? 'Chargement…' : 'Actualiser' }}
            </button>
          </div>
          <div class="table-wrap">
            @if (loading()) {
              <div class="loading">Chargement des transactions…</div>
            } @else if (transactions().length === 0) {
              <div class="empty">Aucune transaction</div>
            } @else {
              <table>
                <thead>
                  <tr>
                    <th>ID</th><th>Compte</th><th>Type</th>
                    <th class="right">Montant</th><th>Dest.</th>
                    <th>Score</th><th>Statut</th><th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  @for (tx of recentTransactions(); track tx.id) {
                    <tr>
                      <td class="mono muted">{{ tx.id | fsShortId }}</td>
                      <td class="mono accent">{{ tx.accountId }}</td>
                      <td>{{ tx.transactionType }}</td>
                      <td class="mono right">{{ tx.amount | fsAmount : tx.currency }}</td>
                      <td><span class="country-badge">{{ tx.destinationCountry }}</span></td>
                      <td><fs-score-bar [score]="tx.riskScore" /></td>
                      <td><fs-status-badge [status]="tx.status" /></td>
                      <td class="muted small">{{ tx.createdAt | fsDate }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div>
        </div>

        <!-- SIDEBAR -->
        <div class="sidebar">

          <!-- Alertes récentes -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">Dernières alertes</span>
              <a routerLink="/alerts" class="link-sm">Voir tout →</a>
            </div>
            <div class="alert-list">
              @if (flaggedTransactions().length === 0) {
                <div class="empty small">Aucune alerte active</div>
              }
              @for (tx of flaggedTransactions().slice(0, 5); track tx.id) {
                <div class="alert-item">
                  <div class="dot" [ngClass]="(tx.riskLevel ?? 'low').toLowerCase()"></div>
                  <div class="alert-info">
                    <div class="alert-account mono">{{ tx.accountId }}</div>
                     <div class="alert-reasons muted">
                       {{ formatAlertReasons(tx.alertReasons) }}
                     </div>
                  </div>
                  <div class="alert-right">
                    <div class="mono danger">{{ tx.amount | fsAmount : tx.currency }}</div>
                    <div class="muted small">{{ tx.createdAt | fsDate }}</div>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Distribution des risques -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">Distribution risque</span>
            </div>
            <div class="card-body">
              @for (dist of riskDistribution(); track dist.level) {
                <div class="dist-row">
                  <span class="dist-label" [ngClass]="dist.level.toLowerCase()">{{ dist.level }}</span>
                  <div class="dist-track">
                    <div
                      class="dist-fill"
                      [ngClass]="dist.level.toLowerCase()"
                      [style.width.%]="dist.percentage">
                    </div>
                  </div>
                  <span class="dist-count mono" [ngClass]="dist.level.toLowerCase()">{{ dist.count }}</span>
                </div>
              }
            </div>
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 20px; }

    /* KPI */
    .kpi-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; margin-bottom: 20px; }
    .kpi { background: #161B22; border: 1px solid #30363D; border-radius: 6px; padding: 14px 16px; position: relative; }
    .kpi::before { content:''; position:absolute; top:0; left:0; right:0; height:2px; border-radius:6px 6px 0 0; }
    .k-teal::before { background: #00D4AA; } .k-red::before { background: #F85149; }
    .k-amber::before { background: #E3B341; } .k-green::before { background: #3FB950; }
    .kpi-label { font-size:11px; color:#8B949E; text-transform:uppercase; letter-spacing:.08em; margin-bottom:6px; }
    .kpi-value { font-family:'IBM Plex Mono',monospace; font-size:26px; font-weight:500; color:#E6EDF3; }
    .kpi-sub   { font-size:11px; color:#586069; margin-top:4px; }

    /* LAYOUT */
    .section-row { display:grid; grid-template-columns:1fr 320px; gap:12px; }
    .sidebar { display:flex; flex-direction:column; gap:12px; }
    .card { background:#161B22; border:1px solid #30363D; border-radius:6px; }
    .card-header { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid #30363D; }
    .card-title { font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:.07em; color:#8B949E; }
    .card-body { padding:12px 16px; }
    .link-sm { font-size:11px; color:#00D4AA; text-decoration:none; }
    .link-sm:hover { text-decoration:underline; }
    .btn-ghost { background:transparent; border:1px solid #30363D; color:#8B949E; padding:4px 10px; border-radius:6px; font-size:11px; cursor:pointer; font-family:inherit; }
    .btn-ghost:hover { border-color:#484F58; color:#E6EDF3; }
    .btn-ghost:disabled { opacity:.5; cursor:not-allowed; }

    /* TABLE */
    .table-wrap { overflow-x:auto; }
    table { width:100%; border-collapse:collapse; font-size:12px; }
    th { padding:8px 10px; text-align:left; color:#586069; font-weight:500; font-size:11px; text-transform:uppercase; letter-spacing:.06em; border-bottom:1px solid #30363D; }
    td { padding:9px 10px; border-bottom:1px solid rgba(255,255,255,.04); vertical-align:middle; color:#E6EDF3; }
    tr:last-child td { border-bottom:none; }
    tr:hover td { background:rgba(255,255,255,.025); }
    th.right, td.right { text-align:right; }

    /* UTILS */
    .mono   { font-family:'IBM Plex Mono',monospace; font-size:11px; }
    .muted  { color:#8B949E; }
    .small  { font-size:11px; }
    .accent { color:#00D4AA; }
    .danger { color:#F85149; }
    .country-badge { background:#22272E; color:#8B949E; padding:2px 6px; border-radius:3px; font-size:10px; font-family:'IBM Plex Mono',monospace; }
    .loading, .empty { padding:24px; text-align:center; color:#586069; font-size:13px; }
    .empty.small { padding:12px; font-size:12px; }

    /* ALERTS */
    .alert-list { padding:8px 12px; }
    .alert-item { display:flex; align-items:flex-start; gap:10px; padding:8px 0; border-bottom:1px solid rgba(255,255,255,.04); }
    .alert-item:last-child { border-bottom:none; }
    .dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; margin-top:4px; }
    .dot.critical { background:#F85149; box-shadow:0 0 6px #F85149; }
    .dot.high     { background:#E3B341; }
    .dot.medium   { background:#BC8CFF; }
    .dot.low      { background:#3FB950; }
    .alert-info { flex:1; min-width:0; }
    .alert-account { font-size:12px; font-weight:500; }
    .alert-reasons { font-size:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .alert-right { text-align:right; flex-shrink:0; }

    /* DISTRIBUTION */
    .dist-row   { display:flex; align-items:center; gap:8px; margin-bottom:8px; }
    .dist-row:last-child { margin-bottom:0; }
    .dist-label { font-size:10px; font-family:'IBM Plex Mono',monospace; min-width:60px; }
    .dist-track { flex:1; height:6px; background:#22272E; border-radius:3px; overflow:hidden; }
    .dist-fill  { height:100%; border-radius:3px; transition:width .4s; }
    .dist-count { font-size:11px; min-width:16px; text-align:right; }

    .dist-label.critical, .dist-count.critical, .dist-fill.critical { color:#F85149; background:#F85149; }
    .dist-label.high,     .dist-count.high,     .dist-fill.high     { color:#E3B341; background:#E3B341; }
    .dist-label.medium,   .dist-count.medium,   .dist-fill.medium   { color:#BC8CFF; background:#BC8CFF; }
    .dist-label.low,      .dist-count.low,      .dist-fill.low      { color:#3FB950; background:#3FB950; }
  `],
})
export class DashboardComponent implements OnInit {

  private readonly txService = inject(TransactionService);

  readonly loading   = signal(false);
  readonly transactions = signal<TransactionResponse[]>([]);

  // Computed signals — recalculés automatiquement quand transactions() change
  readonly recentTransactions = computed(() => this.transactions().slice(0, 8));

  readonly flaggedTransactions = computed(() =>
    this.transactions().filter(t => t.status === 'FLAGGED')
  );

  readonly kpis = computed<DashboardKpis>(() => {
    const all   = this.transactions();
    const flagged = all.filter(t => t.status === 'FLAGGED');
    const scores  = all.filter(t => t.riskScore != null).map(t => t.riskScore as number);
    const avg     = scores.length
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : 0;
    return {
      total: all.length,
      flagged: flagged.length,
      riskRate: all.length ? Math.round(flagged.length / all.length * 100) : 0,
      avgScore: avg,
    };
  });

  readonly riskDistribution = computed<RiskDistribution[]>(() => {
    const counts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
    this.transactions().forEach(t => {
      if (t.riskLevel && t.riskLevel in counts) counts[t.riskLevel]++;
    });
    const total = this.transactions().length || 1;
    return (['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map(level => ({
      level,
      count: counts[level],
      percentage: Math.round(counts[level] / total * 100),
    }));
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    const data = this.txService.getMockData();
    this.transactions.set(data);
    this.loading.set(false);
  }

  formatAlertReasons(reasons: string | null | undefined): string {
    if (!reasons) return '';
    return reasons.replace(/:/g, ' ').split(',').join(' · ');
  }
}
