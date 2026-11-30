import type { VehiclesFindAvailableParams } from '@/api/generated/model';
import type { SearchCriteria } from '@/features/search/search-store';
import { notImplemented } from '@/lib/not-implemented';

export function toSearchParams(_criteria: SearchCriteria): VehiclesFindAvailableParams {
  return notImplemented('toSearchParams');
}
