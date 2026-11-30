import type { RentalsSummaryDto } from '@/api/generated/model';
import { notImplemented } from '@/lib/not-implemented';

/** Number on the Locations round: to pay + to answer, from the API summary (F5, D-021). */
export function rentalsRoundCount(_summary: RentalsSummaryDto | undefined): number {
  return notImplemented('rentalsRoundCount');
}
