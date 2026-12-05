import { useLocalSearchParams } from 'expo-router';

import { PayoutAccountScreen } from '@/screens/payout-account';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PayoutAccountScreen id={id} />;
}
