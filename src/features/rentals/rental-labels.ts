import type { RentalAsOwnerItemDto, RentalAsRenterItemDto } from '@/api/generated/model';
import type { RentalPill } from '@/features/rentals/rental-filters';

export const PILL_LABELS: Record<RentalPill, string> = {
  all: 'Tout',
  toPay: 'À payer',
  toAnswer: 'À répondre',
  keysToHand: 'Clés à remettre',
  pending: 'En attente',
  inProgress: 'En cours',
  upcoming: 'À venir',
  past: 'Passées',
};

const PAST_LABELS: Record<string, string> = {
  completed: 'Terminée',
  cancelled: 'Annulée',
  rejected: 'Refusée',
};

/** The state of one rental, from the pill it falls in ("À payer", "En cours", "Terminée"…). */
export function rentalStateLabel(
  rental: RentalAsRenterItemDto | RentalAsOwnerItemDto,
  pill: Exclude<RentalPill, 'all'>,
): string {
  if (pill !== 'past') return PILL_LABELS[pill];
  return PAST_LABELS[rental.status] ?? 'Non payée';
}

/** "Vous conduisez · dans la ville", "Avec chauffeur · hors de la ville" */
export function formulaLabel(rental: { with_driver: boolean; is_outside_city: boolean }): string {
  const driver = rental.with_driver ? 'Avec chauffeur' : 'Vous conduisez';
  const place = rental.is_outside_city ? 'hors de la ville' : 'dans la ville';
  return `${driver} · ${place}`;
}
