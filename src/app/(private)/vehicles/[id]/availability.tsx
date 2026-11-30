import { useLocalSearchParams } from 'expo-router';

import { AvailabilityScreen } from '@/screens/availability';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AvailabilityScreen vehicleId={id} />;
}
