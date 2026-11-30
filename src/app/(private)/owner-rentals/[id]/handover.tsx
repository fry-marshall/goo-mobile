import { useLocalSearchParams } from 'expo-router';

import { HandoverScreen } from '@/screens/handover';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <HandoverScreen rentalId={id} />;
}
