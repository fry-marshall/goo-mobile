import { useLocalSearchParams } from 'expo-router';

import { PaymentResultScreen } from '@/screens/payment-result';

export default function Route() {
  const { id, reference, method, closed } = useLocalSearchParams<{
    id: string;
    reference: string;
    method?: string;
    closed?: string;
  }>();
  return (
    <PaymentResultScreen
      rentalId={id}
      reference={reference}
      method={method}
      closed={closed === '1'}
    />
  );
}
