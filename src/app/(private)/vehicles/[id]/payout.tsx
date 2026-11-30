import { useLocalSearchParams } from 'expo-router';

import { VehiclePayoutScreen } from '@/screens/vehicle-payout';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <VehiclePayoutScreen vehicleId={id} />;
}
