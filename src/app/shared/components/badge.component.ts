import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { NgClass } from '@angular/common';
import { RiskLevel, TransactionStatus } from '../../core/models/transaction.model';

/**
 * Composant badge pour les niveaux de risque.
 * Usage : <fs-risk-badge [level]="transaction.riskLevel" />
 */
@Component({
  selector: 'fs-risk-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass],
  template: `
    <span class="badge" [ngClass]="cssClass">{{ level ?? '—' }}</span>
  `,
  styles: [`
    .badge {
      display: inline-flex; align-items: center;
      padding: 2px 8px; border-radius: 3px;
      font-size: 10px; font-weight: 600;
      letter-spacing: .04em; font-family: 'IBM Plex Mono', monospace;
    }
    .critical { background: rgba(248,81,73,.1); color: #F85149; border: 1px solid rgba(248,81,73,.3); }
    .high     { background: rgba(227,179,65,.1); color: #E3B341; border: 1px solid rgba(227,179,65,.3); }
    .medium   { background: rgba(188,140,255,.1); color: #BC8CFF; }
    .low      { background: rgba(63,185,80,.1);  color: #3FB950; border: 1px solid rgba(63,185,80,.3); }
  `],
})
export class RiskBadgeComponent {
  @Input({ required: true }) level!: RiskLevel | null;

  get cssClass(): string {
    return (this.level ?? 'LOW').toLowerCase();
  }
}

/**
 * Composant badge pour les statuts de transaction.
 * Usage : <fs-status-badge [status]="transaction.status" />
 */
@Component({
  selector: 'fs-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass],
  template: `
    <span class="badge" [ngClass]="cssClass">{{ status }}</span>
  `,
  styles: [`
    .badge {
      display: inline-flex; align-items: center;
      padding: 2px 8px; border-radius: 3px;
      font-size: 10px; font-weight: 600;
      letter-spacing: .04em; font-family: 'IBM Plex Mono', monospace;
    }
    .flagged   { background: rgba(248,81,73,.1); color: #F85149; }
    .cleared   { background: rgba(63,185,80,.1); color: #3FB950; }
    .pending   { background: rgba(227,179,65,.1); color: #E3B341; }
    .analyzing { background: rgba(88,166,255,.08); color: #58A6FF; }
    .blocked   { background: rgba(188,140,255,.1); color: #BC8CFF; }
  `],
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: TransactionStatus;

  get cssClass(): string {
    return this.status.toLowerCase();
  }
}

/**
 * Composant barre de score de risque.
 * Usage : <fs-score-bar [score]="transaction.riskScore" />
 */
@Component({
  selector: 'fs-score-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="score-bar">
      <div class="track">
        <div class="fill" [style.width.%]="score ?? 0" [style.background]="color"></div>
      </div>
      <span class="num" [style.color]="color">{{ score ?? '—' }}</span>
    </div>
  `,
  styles: [`
    .score-bar { display: flex; align-items: center; gap: 8px; }
    .track { flex: 1; height: 4px; background: #22272E; border-radius: 2px; overflow: hidden; }
    .fill  { height: 100%; border-radius: 2px; transition: width .4s; }
    .num   { font-family: 'IBM Plex Mono', monospace; font-size: 11px; min-width: 24px; text-align: right; }
  `],
})
export class ScoreBarComponent {
  @Input({ required: true }) score!: number | null;

  get color(): string {
    const s = this.score ?? 0;
    if (s >= 90) return '#F85149';
    if (s >= 75) return '#E3B341';
    if (s >= 31) return '#BC8CFF';
    return '#3FB950';
  }
}
