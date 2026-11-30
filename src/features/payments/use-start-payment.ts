import { usePaymentsStartPaymentAttempt } from '@/api/generated/payments/payments';

export function useStartPayment() {
  return usePaymentsStartPaymentAttempt();
}
