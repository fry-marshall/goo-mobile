import { usePaymentsStartPaymentAttempt } from '@/api/generated/payments/payments';

/** Each call is a new attempt at Jeko: the caller starts one at a time. */
export function useStartPayment() {
  return usePaymentsStartPaymentAttempt();
}
