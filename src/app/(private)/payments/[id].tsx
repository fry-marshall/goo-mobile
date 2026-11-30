import { useLocalSearchParams } from 'expo-router';

import { PaymentDetailScreen } from '@/screens/payment-detail';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PaymentDetailScreen id={id} />;
}
