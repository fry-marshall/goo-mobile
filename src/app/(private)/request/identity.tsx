import { useLocalSearchParams } from 'expo-router';

import { parseRentalRequest, type RentalRequestParams } from '@/features/rentals/rental-request';
import { RequestIdentityScreen } from '@/screens/request-identity';

export default function Route() {
  const params = useLocalSearchParams<RentalRequestParams>();
  return <RequestIdentityScreen request={parseRentalRequest(params)} />;
}
