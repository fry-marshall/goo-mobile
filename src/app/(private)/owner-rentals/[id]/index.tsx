import { useLocalSearchParams } from 'expo-router';

import { OwnerRentalScreen } from '@/screens/owner-rental';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <OwnerRentalScreen id={id} />;
}
