import { useQueryClient } from '@tanstack/react-query';

import {
  getVehiclesFindAllByUserQueryKey,
  getVehiclesFindOneQueryKey,
  useVehiclesUpdateOwnerVehicle,
} from '@/api/generated/vehicles/vehicles';

/** Any change, is_paused included; applied at once, without a new review (for now). */
export function useUpdateVehicle() {
  const queryClient = useQueryClient();
  return useVehiclesUpdateOwnerVehicle({
    mutation: {
      onSuccess: (vehicle, { id }) => {
        // PUT answers the owner page: the car page shows it without another request.
        queryClient.setQueryData(getVehiclesFindOneQueryKey(id), vehicle);
        void queryClient.invalidateQueries({ queryKey: getVehiclesFindAllByUserQueryKey() });
      },
    },
  });
}
