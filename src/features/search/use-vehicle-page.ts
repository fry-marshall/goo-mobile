import { useVehiclesFindOne } from '@/api/generated/vehicles/vehicles';

/** The car page; with dates, each offer carries its total from the API (D-009). */
export function useVehiclePage(
  id: string | undefined,
  dates?: { startDate: string; days: number },
) {
  return useVehiclesFindOne(
    id ?? '',
    dates ? { start_date: dates.startDate, days: dates.days } : undefined,
    { query: { enabled: Boolean(id) } },
  );
}
