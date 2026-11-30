import { useVehiclesFindOne } from '@/api/generated/vehicles/vehicles';

export function useVehiclePage(id: string, dates?: { startDate: string; days: number }) {
  return useVehiclesFindOne(
    id,
    dates ? { start_date: dates.startDate, days: dates.days } : undefined,
  );
}
