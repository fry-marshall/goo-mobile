import { useLocalSearchParams } from 'expo-router';

import { NotificationsIntroScreen } from '@/screens/notifications-intro';

export default function Route() {
  const params = useLocalSearchParams<{ for?: string }>();
  return <NotificationsIntroScreen reason={params.for === 'vehicle' ? 'vehicle' : 'rental'} />;
}
