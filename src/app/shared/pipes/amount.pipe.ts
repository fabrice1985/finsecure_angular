import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formate un montant avec le symbole de devise.
 * Usage : {{ transaction.amount | fsAmount : transaction.currency }}
 */
@Pipe({ name: 'fsAmount', standalone: true, pure: true })
export class AmountPipe implements PipeTransform {
  transform(value: number | null | undefined, currency = 'EUR'): string {
    if (value == null) return '—';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  }
}
