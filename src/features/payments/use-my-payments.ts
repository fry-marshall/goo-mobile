import { usePaymentsGetRenterPayments } from '@/api/generated/payments/payments';
import type { RenterPaymentItemDto } from '@/api/generated/model';

export function useMyPayments() {
  return usePaymentsGetRenterPayments();
}

/** One payment of the signed-in renter; null when it is not one of theirs. */
export function useMyPayment(id: string) {
  return usePaymentsGetRenterPayments<RenterPaymentItemDto | null>({
    query: { select: (data) => data.payments.find((payment) => payment.id === id) ?? null },
  });
}
