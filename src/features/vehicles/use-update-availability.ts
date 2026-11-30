import { useQueryClient } from '@tanstack/react-query';

import type { VehicleDetailResponseDto } from '@/api/generated/model';
import {
  getVehiclesFindOneQueryKey,
  useVehiclesUpdateClosedDays,
} from '@/api/generated/vehicles/vehicles';

/** The answer holds the days the API kept: a rented day stays rented whatever was sent. */
export function useUpdateAvailability() {
  const queryClient = useQueryClient();
  return useVehiclesUpdateClosedDays({
    mutation: {
      onSuccess: (days, { id }) => {
        queryClient.setQueryData<VehicleDetailResponseDto>(
          getVehiclesFindOneQueryKey(id),
          (vehicle) =>
            vehicle && {
              ...vehicle,
              closed_weekdays: days.closed_weekdays,
              closed_days: days.closed_days,
              rented_days: days.rented_days,
            },
        );
      },
    },
  });
}
