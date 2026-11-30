import { useQueryClient } from '@tanstack/react-query';

import {
  getVehiclesFindAllByUserQueryKey,
  getVehiclesFindOneQueryKey,
  useVehiclesDelete,
} from '@/api/generated/vehicles/vehicles';

export function useDeleteVehicle() {
  const queryClient = useQueryClient();
  return useVehiclesDelete({
    mutation: {
      onSuccess: (_message, { id }) => {
        queryClient.removeQueries({ queryKey: getVehiclesFindOneQueryKey(id) });
        void queryClient.invalidateQueries({ queryKey: getVehiclesFindAllByUserQueryKey() });
      },
    },
  });
}
