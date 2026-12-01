import { useVehiclesCreate } from '@/api/generated/vehicles/vehicles';
import { offerNotifications } from '@/features/notifications/use-push-token';

export function useCreateVehicle() {
  return useVehiclesCreate({
    mutation: {
      onSuccess: () => {
        void offerNotifications('vehicle');
      },
    },
  });
}
