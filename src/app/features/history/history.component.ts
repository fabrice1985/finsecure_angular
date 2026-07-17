import {
  Component, OnInit, inject, signal, computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransactionService } from '../../core/services/transaction.service';
import { TransactionResponse, TransactionStatus } from '../../core/models/transaction.model';
import { RiskBadgeComponent, StatusBadgeComponent, ScoreBarComponent } from '../../shared/components/badge.component';
import { AmountPipe } from '../../shared/pipes/amount.pipe';
import { DatePipe, ShortIdPipe } from '../../shared/pipes/format.pipe';

@Component({
  selector: 'fs-history',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgClass, FormsModule,
    RiskBadgeComponent, StatusBadgeComponent, ScoreBarComponent,
    AmountPipe, DatePipe, ShortIdPipe,
  ],
  template: `
    <div class="page">

      <!-- FILTRES -->
      <div class="search-row">
        <input class="input search" [(ngModel)]="searchQuery"
          placeholder="Compte, bénéficiaire, référence…"
          (ngModelChange)="onFilterChange()" />
        <select class="input select" [(ngModel)]="statusFilter" (ngModelChange)="onFilterChange()">
          <option value="">Tous les statuts</option>
          <option value="CLEARED">CLEARED</option>
          <option value="FLAGGED">FLAGGED</option>
          <option value="PENDING">PENDING</option>
          <option value="BLOCKED">BLOCKED</option>
        </select>
        <button class="btn-ghost" (click)="load()">Actualiser</button>
      </div>

      <!-- TABLE -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">Toutes les transactions</span>
          <div class="header-right">
            <span class="count mono">{{ filtered().length }} transaction(s)</span>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th (click)="sort('id')" class="sortable">ID</th>
                <th (click)="sort('accountId')" class="sortable">Compte</th>
                <th>Bénéficiaire</th>
                <th (click)="sort('amount')" class="sortable right">Montant</th>
                <th>Pays</th>
                <th>Type</th>
                <th (click)="sort('riskScore')" class="sortable">Score</th>
                <th>Statut</th>
                <th (click)="sort('createdAt')" class="sortable">Date</th>
              </tr>
            </thead>
            <tbody>
              @if (filtered().length === 0) {
                <tr>
                  <td colspan="9" class="empty-row">Aucune transaction trouvée</td>
                </tr>
              }
              @for (tx of paginated(); track tx.id) {
                <tr>
                  <td class="mono muted">{{ tx.id | fsShortId }}</td>
                  <td class="mono accent">{{ tx.accountId }}</td>
                  <td class="mono muted">{{ tx.beneficiaryId }}</td>
                  <td class="mono right">{{ tx.amount | fsAmount : tx.currency }}</td>
                  <td><span class="country-badge">{{ tx.destinationCountry }}</span></td>
                  <td class="muted">{{ tx.transactionType }}</td>
                  <td><fs-score-bar [score]="tx.riskScore" /></td>
                  <td><fs-status-badge [status]="tx.status" /></td>
                  <td class="muted small">{{ tx.createdAt | fsDate }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- PAGINATION -->
        @if (totalPages() > 1) {
          <div class="pagination">
            <button class="page-btn" (click)="prevPage()" [disabled]="currentPage() === 0">
              ← Précédent
            </button>
            <span class="page-info mono">
              Page {{ currentPage() + 1 }} / {{ totalPages() }}
            </span>
            <button class="page-btn" (click)="nextPage()" [disabled]="currentPage() >= totalPages() - 1">
              Suivant →
            </button>
          </div>
        }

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

    /* CARD */
    .card { background:#161B22; border:1px solid #30363D; border-radius:6px; }
    .card-header { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid #30363D; }
    .card-title { font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:.07em; color:#8B949E; }
    .header-right { display:flex; gap:12px; align-items:center; }
    .count { font-size:11px; color:#586069; }

    /* TABLE */
    .table-wrap { overflow-x:auto; }
    table { width:100%; border-collapse:collapse; font-size:12px; }
    th { padding:8px 10px; text-align:left; color:#586069; font-weight:500; font-size:11px; text-transform:uppercase; letter-spacing:.06em; border-bottom:1px solid #30363D; white-space:nowrap; }
    th.sortable { cursor:pointer; user-select:none; }
    th.sortable:hover { color:#8B949E; }
    th.right { text-align:right; }
    td { padding:9px 10px; border-bottom:1px solid rgba(255,255,255,.04); vertical-align:middle; color:#E6EDF3; }
    tr:last-child td { border-bottom:none; }
    tr:hover td { background:rgba(255,255,255,.025); }
    td.right { text-align:right; }
    .empty-row { text-align:center; color:#586069; padding:32px; }

    /* PAGINATION */
    .pagination { display:flex; align-items:center; justify-content:center; gap:16px; padding:12px 16px; border-top:1px solid #30363D; }
    .page-btn { background:transparent; border:1px solid #30363D; color:#8B949E; padding:6px 14px; border-radius:6px; font-size:12px; cursor:pointer; font-family:inherit; transition:all .15s; }
    .page-btn:hover:not(:disabled) { border-color:#484F58; color:#E6EDF3; }
    .page-btn:disabled { opacity:.3; cursor:not-allowed; }
    .page-info { font-size:12px; color:#586069; }

    /* UTILS */
    .mono    { font-family:'IBM Plex Mono',monospace; font-size:11px; }
    .muted   { color:#8B949E; }
    .small   { font-size:11px; }
    .accent  { color:#00D4AA; }
    .country-badge { background:#22272E; color:#8B949E; padding:2px 6px; border-radius:3px; font-size:10px; font-family:'IBM Plex Mono',monospace; }
  `],
})
export class HistoryComponent implements OnInit {

  private readonly txService = inject(TransactionService);
  private readonly PAGE_SIZE = 10;

  private readonly allTx   = signal<TransactionResponse[]>([]);
  readonly currentPage     = signal(0);
  readonly sortField       = signal<keyof TransactionResponse>('createdAt');
  readonly sortAsc         = signal(false);

  searchQuery  = '';
  statusFilter = '';

  readonly filtered = computed(() => {
    const q   = this.searchQuery.toLowerCase();
    const s   = this.statusFilter as TransactionStatus | '';
    const field = this.sortField();
    const asc   = this.sortAsc();

    return [...this.allTx()]
      .filter(t => {
        const matchQ = !q
          || (t.accountId ?? '').toLowerCase().includes(q)
          || (t.beneficiaryId ?? '').toLowerCase().includes(q)
          || (t.externalReference ?? '').toLowerCase().includes(q);
        const matchS = !s || t.status === s;
        return matchQ && matchS;
      })
      .sort((a, b) => {
        const va = a[field] ?? '';
        const vb = b[field] ?? '';
        const cmp = va < vb ? -1 : va > vb ? 1 : 0;
        return asc ? cmp : -cmp;
      });
  });

  readonly totalPages = computed(() =>
    Math.ceil(this.filtered().length / this.PAGE_SIZE)
  );

  readonly paginated = computed(() => {
    const start = this.currentPage() * this.PAGE_SIZE;
    return this.filtered().slice(start, start + this.PAGE_SIZE);
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.allTx.set(this.txService.getMockData());
    this.currentPage.set(0);
  }

  sort(field: keyof TransactionResponse): void {
    if (this.sortField() === field) {
      this.sortAsc.update(v => !v);
    } else {
      this.sortField.set(field);
      this.sortAsc.set(true);
    }
    this.currentPage.set(0);
  }

  prevPage(): void { if (this.currentPage() > 0) this.currentPage.update(p => p - 1); }
  nextPage(): void { if (this.currentPage() < this.totalPages() - 1) this.currentPage.update(p => p + 1); }
  onFilterChange(): void { this.currentPage.set(0); }
}
