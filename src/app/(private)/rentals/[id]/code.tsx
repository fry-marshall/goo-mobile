import { useLocalSearchParams } from 'expo-router';

import { ShowCodeScreen } from '@/screens/show-code';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ShowCodeScreen rentalId={id} />;
}
