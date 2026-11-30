import { useLocalSearchParams } from 'expo-router';

import { RentalDetailScreen } from '@/screens/rental-detail';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RentalDetailScreen id={id} />;
}
