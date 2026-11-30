import { usePaymentsGetOwnerPayments } from '@/api/generated/payments/payments';

export function useEarnings() {
  return usePaymentsGetOwnerPayments();
}
