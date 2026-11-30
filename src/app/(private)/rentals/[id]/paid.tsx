import { useLocalSearchParams } from 'expo-router';

import { PaymentResultScreen } from '@/screens/payment-result';

export default function Route() {
  const { id, reference } = useLocalSearchParams<{ id: string; reference: string }>();
  return <PaymentResultScreen rentalId={id} reference={reference} />;
}
