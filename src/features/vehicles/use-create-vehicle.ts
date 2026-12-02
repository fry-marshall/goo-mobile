import { useQueryClient } from '@tanstack/react-query';

import {
  getVehiclesFindAllByUserQueryKey,
  useVehiclesCreate,
} from '@/api/generated/vehicles/vehicles';
import { offerNotifications } from '@/features/notifications/use-push-token';

export function useCreateVehicle() {
  const queryClient = useQueryClient();
  return useVehiclesCreate({
    mutation: {
      onSuccess: () => {
        // « Mes voitures » shows the new car without reopening the app.
        void queryClient.invalidateQueries({ queryKey: getVehiclesFindAllByUserQueryKey() });
        void offerNotifications('vehicle');
      },
    },
  });
}
