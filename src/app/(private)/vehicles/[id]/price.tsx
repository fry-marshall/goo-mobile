import { useLocalSearchParams } from 'expo-router';

import { VehiclePriceScreen } from '@/screens/vehicle-price';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <VehiclePriceScreen vehicleId={id} />;
}
