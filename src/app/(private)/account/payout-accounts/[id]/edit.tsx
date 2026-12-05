import { useLocalSearchParams } from 'expo-router';

import { EditPayoutAccountScreen } from '@/screens/new-payout-account/edit';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditPayoutAccountScreen id={id} />;
}
