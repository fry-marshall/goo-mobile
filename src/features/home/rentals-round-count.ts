import type { RentalsSummaryDto } from '@/api/generated/model';

/** Number on the Locations round: to pay + to answer, from the API summary (F5, D-021). */
export function rentalsRoundCount(summary: RentalsSummaryDto | undefined): number {
  if (!summary) return 0;
  return summary.to_pay.count + summary.to_answer.count;
}
