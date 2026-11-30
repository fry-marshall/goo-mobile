import { useLocalSearchParams } from 'expo-router';

import { VehicleCarScreen } from '@/screens/vehicle-car';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <VehicleCarScreen vehicleId={id} />;
}
