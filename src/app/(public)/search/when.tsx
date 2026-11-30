import { useLocalSearchParams } from 'expo-router';

import { WhenSheetScreen } from '@/screens/when-sheet';

export default function Route() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId?: string }>();
  return <WhenSheetScreen vehicleId={vehicleId} />;
}
