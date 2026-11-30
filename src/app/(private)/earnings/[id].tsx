import { useLocalSearchParams } from 'expo-router';

import { EarningDetailScreen } from '@/screens/earning-detail';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EarningDetailScreen id={id} />;
}
