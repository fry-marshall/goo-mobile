import { useLocalSearchParams } from 'expo-router';

import { VehiclePhotosScreen } from '@/screens/vehicle-photos';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <VehiclePhotosScreen vehicleId={id} mode="edit" />;
}
