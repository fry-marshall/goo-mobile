import { useLocalSearchParams } from 'expo-router';

import { PaySheetScreen } from '@/screens/pay-sheet';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PaySheetScreen rentalId={id} />;
}
