import { useLocalSearchParams } from 'expo-router';

import { RateSheetScreen } from '@/screens/rate-sheet';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RateSheetScreen rentalId={id} />;
}
