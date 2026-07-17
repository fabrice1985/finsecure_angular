import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formate une date ISO en "JJ/MM HH:MM".
 * Usage : {{ transaction.createdAt | fsDate }}
 */
@Pipe({ name: 'fsDate', standalone: true, pure: true })
export class DatePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '—';
    const d = new Date(value);
    return (
      d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) +
      ' ' +
      d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    );
  }
}

/**
 * Raccourcit un UUID à ses 8 premiers caractères pour l'affichage.
 * Usage : {{ transaction.id | fsShortId }}
 */
@Pipe({ name: 'fsShortId', standalone: true, pure: true })
export class ShortIdPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '—';
    return value.substring(0, 8) + '…';
  }
}

/**
 * Transforme les alertReasons en tableau de chips.
 * "HIGH_AMOUNT:50000,SUSPICIOUS_COUNTRY:KP" → ["HIGH_AMOUNT:50000", "SUSPICIOUS_COUNTRY:KP"]
 * Usage : {{ transaction.alertReasons | fsReasons }}
 */
@Pipe({ name: 'fsReasons', standalone: true, pure: true })
export class ReasonsPipe implements PipeTransform {
  transform(value: string | null | undefined): string[] {
    if (!value) return [];
    return value.split(',').filter(Boolean);
  }
}
