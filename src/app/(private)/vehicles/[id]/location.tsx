import { useLocalSearchParams } from 'expo-router';

import { VehicleLocationScreen } from '@/screens/vehicle-location';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <VehicleLocationScreen vehicleId={id} />;
}
