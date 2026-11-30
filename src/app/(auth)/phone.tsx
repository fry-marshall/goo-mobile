import { useLocalSearchParams } from 'expo-router';

import { PhoneScreen } from '@/screens/phone';

export default function Route() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  return <PhoneScreen returnTo={returnTo} />;
}
