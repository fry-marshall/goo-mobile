import { useLocalSearchParams } from 'expo-router';

import { CarScreen } from '@/screens/car';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CarScreen id={id} />;
}
