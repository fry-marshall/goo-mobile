import { useLocalSearchParams } from 'expo-router';

import { CheckoutScreen } from '@/screens/checkout';

export default function Route() {
  const { id, url, reference } = useLocalSearchParams<{
    id: string;
    url: string;
    reference: string;
  }>();
  return <CheckoutScreen rentalId={id} url={url} reference={reference} />;
}
