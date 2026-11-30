import { useVehiclesCreate } from '@/api/generated/vehicles/vehicles';
import { askPushPermission } from '@/features/notifications/use-push-token';

export function useCreateVehicle() {
  return useVehiclesCreate({
    mutation: {
      onSuccess: () => {
        void askPushPermission();
      },
    },
  });
}
