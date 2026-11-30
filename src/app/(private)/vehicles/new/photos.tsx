import { useLocalSearchParams } from 'expo-router';

import { VehiclePhotosScreen } from '@/screens/vehicle-photos';

export default function Route() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  return <VehiclePhotosScreen vehicleId={vehicleId} mode="create" />;
}
