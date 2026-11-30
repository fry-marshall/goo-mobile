import { usePaymentsGetRenterPayments } from '@/api/generated/payments/payments';

export function useMyPayments() {
  return usePaymentsGetRenterPayments();
}
