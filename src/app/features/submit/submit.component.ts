import {
  Component, inject, signal, ChangeDetectionStrategy
} from '@angular/core';
import {
  ReactiveFormsModule, FormBuilder, Validators, AbstractControl
} from '@angular/forms';
import { NgClass } from '@angular/common';
import { TransactionService } from '../../core/services/transaction.service';
import { NotificationService } from '../../core/services/notification.service';
import { TransactionResponse, TransactionRequest, RiskLevel } from '../../core/models/transaction.model';
import { AmountPipe } from '../../shared/pipes/amount.pipe';
import { ShortIdPipe, ReasonsPipe } from '../../shared/pipes/format.pipe';
import { RiskBadgeComponent, StatusBadgeComponent } from '../../shared/components/badge.component';

@Component({
  selector: 'fs-submit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, NgClass,
    AmountPipe, ShortIdPipe, ReasonsPipe,
    RiskBadgeComponent, StatusBadgeComponent,
  ],
  template: `
    <div class="page">
      <div class="container">

        <!-- FORMULAIRE -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">Nouvelle transaction à analyser</span>
          </div>
          <div class="card-body">
            <form [formGroup]="form" (ngSubmit)="submit()">

              <div class="form-grid">

                <div class="form-group" [ngClass]="{ invalid: isInvalid('accountId') }">
                  <label class="label">Compte source *</label>
                  <input class="input" formControlName="accountId" placeholder="ex: ACC-FR-001" />
                  @if (isInvalid('accountId')) {
                    <span class="error-msg">Identifiant de compte obligatoire</span>
                  }
                </div>

                <div class="form-group" [ngClass]="{ invalid: isInvalid('beneficiaryId') }">
                  <label class="label">Bénéficiaire *</label>
                  <input class="input" formControlName="beneficiaryId" placeholder="ex: BEN-DE-XYZ" />
                  @if (isInvalid('beneficiaryId')) {
                    <span class="error-msg">Identifiant bénéficiaire obligatoire</span>
                  }
                </div>

                <div class="form-group" [ngClass]="{ invalid: isInvalid('amount') }">
                  <label class="label">Montant *</label>
                  <input class="input" type="number" min="0.01" step="0.01"
                    formControlName="amount" placeholder="ex: 15000.00" />
                  @if (isInvalid('amount')) {
                    <span class="error-msg">Montant positif obligatoire</span>
                  }
                </div>

                <div class="form-group">
                  <label class="label">Devise *</label>
                  <select class="input select" formControlName="currency">
                    <option value="EUR">EUR — Euro</option>
                    <option value="USD">USD — Dollar</option>
                    <option value="GBP">GBP — Livre sterling</option>
                    <option value="CHF">CHF — Franc suisse</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="label">Pays destination *</label>
                  <select class="input select" formControlName="destinationCountry">
                    <option value="FR">🇫🇷 FR — France</option>
                    <option value="DE">🇩🇪 DE — Allemagne</option>
                    <option value="ES">🇪🇸 ES — Espagne</option>
                    <option value="GB">🇬🇧 GB — Royaume-Uni</option>
                    <option value="US">🇺🇸 US — États-Unis</option>
                    <option value="CH">🇨🇭 CH — Suisse</option>
                    <option value="IR">🚨 IR — Iran (pays à risque)</option>
                    <option value="KP">🚨 KP — Corée du Nord (pays à risque)</option>
                    <option value="SY">🚨 SY — Syrie (pays à risque)</option>
                    <option value="CU">🚨 CU — Cuba (pays à risque)</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="label">Type de transaction *</label>
                  <select class="input select" formControlName="transactionType">
                    <option value="VIREMENT">VIREMENT</option>
                    <option value="PRELEVEMENT">PRELEVEMENT</option>
                    <option value="CARTE">CARTE</option>
                    <option value="CHEQUE">CHEQUE</option>
                  </select>
                </div>

                <div class="form-group full">
                  <label class="label">Référence externe (optionnel)</label>
                  <input class="input" formControlName="externalReference"
                    placeholder="ex: REF-2026-001 (déduplication idempotente)" />
                </div>

              </div>

              <div class="form-actions">
                <button type="submit" class="btn-primary" [disabled]="submitting()">
                  @if (submitting()) { Analyse en cours… }
                  @else { Analyser la transaction }
                </button>
                <button type="button" class="btn-ghost" (click)="fillDemo('normal')">
                  Démo normale
                </button>
                <button type="button" class="btn-ghost danger" (click)="fillDemo('suspect')">
                  Démo suspecte
                </button>
              </div>

            </form>
          </div>
        </div>

        <!-- RÉSULTAT -->
        @if (result()) {
          <div class="result-panel" [ngClass]="result()!.status === 'FLAGGED' ? 'flagged' : 'cleared'">

            <div class="result-header">
              <div>
                <div class="result-label">Score de risque</div>
                <div class="result-score" [style.color]="scoreColor(result()!.riskScore)">
                  {{ result()!.riskScore ?? '—' }}
                </div>
                <fs-risk-badge [level]="result()!.riskLevel" />
              </div>
              <div class="result-right">
                <fs-status-badge [status]="result()!.status" />
                <div class="uuid">ID: {{ result()!.id | fsShortId }}</div>
              </div>
            </div>

            <!-- Barre de progression -->
            <div class="score-track-full">
              <div class="score-fill-full"
                [style.width.%]="result()!.riskScore ?? 0"
                [style.background]="scoreColor(result()!.riskScore)">
              </div>
            </div>

            <!-- Méta -->
            <div class="result-meta">
              <div class="meta-field">
                <div class="meta-label">Compte</div>
                <div class="meta-value mono">{{ result()!.accountId }}</div>
              </div>
              <div class="meta-field">
                <div class="meta-label">Montant</div>
                <div class="meta-value mono">{{ result()!.amount | fsAmount : result()!.currency }}</div>
              </div>
              <div class="meta-field">
                <div class="meta-label">Destination</div>
                <div class="meta-value mono">{{ result()!.destinationCountry }} · {{ result()!.transactionType }}</div>
              </div>
            </div>

            <!-- Raisons -->
            @if (result()!.alertReasons) {
              <div class="reasons">
                @for (reason of result()!.alertReasons | fsReasons; track reason) {
                  <span class="reason-chip">{{ reason }}</span>
                }
              </div>
            }

          </div>
        }

      </div>
    </div>
  `,
  styles: [`
    .page { padding: 20px; }
    .container { max-width: 640px; }
    .card { background:#161B22; border:1px solid #30363D; border-radius:6px; margin-bottom:16px; }
    .card-header { display:flex; align-items:center; padding:12px 16px; border-bottom:1px solid #30363D; }
    .card-title { font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:.07em; color:#8B949E; }
    .card-body { padding:16px; }

    /* FORM */
    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    .form-group { display:flex; flex-direction:column; gap:5px; }
    .form-group.full { grid-column: 1/-1; }
    .form-group.invalid .input { border-color: #F85149; }
    .label { font-size:11px; color:#8B949E; font-weight:500; text-transform:uppercase; letter-spacing:.05em; }
    .input {
      background:#1C2128; border:1px solid #30363D; color:#E6EDF3;
      padding:8px 10px; border-radius:6px; font-size:13px; font-family:inherit;
      outline:none; transition:border .15s; width:100%;
    }
    .input:focus { border-color:#00D4AA; }
    .input::placeholder { color:#586069; }
    .select { cursor:pointer; }
    .error-msg { font-size:11px; color:#F85149; }

    /* ACTIONS */
    .form-actions { display:flex; gap:10px; margin-top:16px; align-items:center; flex-wrap:wrap; }
    .btn-primary { background:#00D4AA; color:#0D1117; border:none; padding:9px 18px; border-radius:6px; font-size:13px; font-weight:500; cursor:pointer; font-family:inherit; transition:background .15s; }
    .btn-primary:hover { background:#00A882; }
    .btn-primary:disabled { opacity:.4; cursor:not-allowed; }
    .btn-ghost { background:transparent; border:1px solid #30363D; color:#8B949E; padding:9px 14px; border-radius:6px; font-size:13px; cursor:pointer; font-family:inherit; transition:all .15s; }
    .btn-ghost:hover { border-color:#484F58; color:#E6EDF3; }
    .btn-ghost.danger:hover { border-color:rgba(248,81,73,.5); color:#F85149; }

    /* RESULT */
    .result-panel { background:#1C2128; border:1px solid #30363D; border-radius:6px; padding:16px; }
    .result-panel.flagged { border-color:rgba(248,81,73,.4); }
    .result-panel.cleared { border-color:rgba(63,185,80,.4); }
    .result-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:14px; }
    .result-label { font-size:11px; color:#8B949E; text-transform:uppercase; letter-spacing:.08em; margin-bottom:4px; }
    .result-score { font-family:'IBM Plex Mono',monospace; font-size:48px; font-weight:500; line-height:1; margin-bottom:6px; }
    .result-right { text-align:right; display:flex; flex-direction:column; gap:6px; align-items:flex-end; }
    .uuid { font-family:'IBM Plex Mono',monospace; font-size:10px; color:#586069; margin-top:4px; }
    .score-track-full { height:6px; background:#22272E; border-radius:3px; overflow:hidden; margin-bottom:14px; }
    .score-fill-full  { height:100%; border-radius:3px; transition:width .6s ease; }
    .result-meta { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
    .meta-field { background:#22272E; border-radius:6px; padding:10px 12px; }
    .meta-label { font-size:10px; color:#586069; text-transform:uppercase; letter-spacing:.06em; margin-bottom:3px; }
    .meta-value { font-family:'IBM Plex Mono',monospace; font-size:12px; color:#E6EDF3; }
    .reasons { margin-top:12px; display:flex; flex-wrap:wrap; gap:6px; }
    .reason-chip { background:rgba(248,81,73,.1); border:1px solid rgba(248,81,73,.3); color:#F85149; padding:3px 8px; border-radius:3px; font-size:10px; font-family:'IBM Plex Mono',monospace; }
    .mono { font-family:'IBM Plex Mono',monospace; font-size:11px; }
  `],
})
export class SubmitComponent {

  private readonly txService     = inject(TransactionService);
  private readonly notification  = inject(NotificationService);
  private readonly fb            = inject(FormBuilder);

  readonly submitting = signal(false);
  readonly result     = signal<TransactionResponse | null>(null);

  readonly form = this.fb.group({
    accountId:          ['', [Validators.required, Validators.maxLength(50)]],
    beneficiaryId:      ['', [Validators.required, Validators.maxLength(100)]],
    amount:             [null as number | null, [Validators.required, Validators.min(0.01)]],
    currency:           ['EUR'],
    destinationCountry: ['FR'],
    transactionType:    ['VIREMENT'],
    externalReference:  [''],
  });

  isInvalid(field: string): boolean {
    const ctrl = this.form.get(field) as AbstractControl;
    return ctrl.invalid && ctrl.touched;
  }

  fillDemo(type: 'normal' | 'suspect'): void {
    if (type === 'normal') {
      this.form.patchValue({
        accountId: 'ACC-FR-TEST', beneficiaryId: 'BEN-DE-PARTNER',
        amount: 1500, currency: 'EUR', destinationCountry: 'DE',
        transactionType: 'VIREMENT', externalReference: 'REF-DEMO-' + Date.now(),
      });
    } else {
      this.form.patchValue({
        accountId: 'ACC-FR-SUSPECT', beneficiaryId: 'BEN-KP-SHELL',
        amount: 55000, currency: 'EUR', destinationCountry: 'KP',
        transactionType: 'VIREMENT', externalReference: '',
      });
    }
    this.result.set(null);
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) return;

    this.submitting.set(true);
    this.result.set(null);

    const val = this.form.value;
    const request: TransactionRequest = {
      accountId:          val.accountId!,
      beneficiaryId:      val.beneficiaryId!,
      amount:             val.amount!,
      currency:           val.currency as any,
      destinationCountry: val.destinationCountry!,
      transactionType:    val.transactionType as any,
      ...(val.externalReference ? { externalReference: val.externalReference } : {}),
    };

    this.txService.analyzeTransaction(request).subscribe({
      next: (res) => {
        this.result.set(res);
        this.submitting.set(false);
        if (res.status === 'FLAGGED') {
          this.notification.error('Alerte publiée sur Kafka (fraud.alerts) — score ' + res.riskScore);
        } else {
          this.notification.success('Transaction validée — statut CLEARED');
        }
      },
      error: () => {
        // Si backend hors ligne → simulation locale
        this.simulateLocally(request);
      },
    });
  }

  /** Simulation locale quand le backend Java est hors ligne */
  private simulateLocally(req: TransactionRequest): void {
    let score = 0;
    const reasons: string[] = [];
    if (req.amount > 10_000)                          { score += 30; reasons.push('HIGH_AMOUNT:' + req.amount); }
    if (['IR','KP','SY','CU'].includes(req.destinationCountry)) { score += 35; reasons.push('SUSPICIOUS_COUNTRY:' + req.destinationCountry); }
    const h = new Date().getHours();
    if (h >= 22 || h < 6)                             { score += 10; reasons.push('UNUSUAL_HOUR:' + h + 'h'); }
    score = Math.min(score, 100);
    const level: RiskLevel = score >= 90 ? 'CRITICAL' : score >= 75 ? 'HIGH' : score >= 31 ? 'MEDIUM' : 'LOW';

    const res: TransactionResponse = {
      id: 'local-' + crypto.randomUUID(),
      accountId: req.accountId, beneficiaryId: req.beneficiaryId,
      amount: req.amount, currency: req.currency,
      destinationCountry: req.destinationCountry, transactionType: req.transactionType,
      riskScore: score, riskLevel: level,
      status: score >= 75 ? 'FLAGGED' : 'CLEARED',
      alertReasons: reasons.join(',') || null,
      externalReference: req.externalReference ?? null,
      createdAt: new Date().toISOString(), analyzedAt: new Date().toISOString(),
    };

    this.result.set(res);
    this.submitting.set(false);
    this.notification.warning('Mode hors ligne — résultat simulé localement');
  }

  scoreColor(score: number | null): string {
    const s = score ?? 0;
    if (s >= 90) return '#F85149';
    if (s >= 75) return '#E3B341';
    if (s >= 31) return '#BC8CFF';
    return '#3FB950';
  }
}
