import { useLocalSearchParams } from 'expo-router';

import { OwnerVehicleScreen } from '@/screens/owner-vehicle';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <OwnerVehicleScreen id={id} />;
}
