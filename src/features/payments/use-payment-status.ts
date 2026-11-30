import { usePaymentsVerifyPayment } from '@/api/generated/payments/payments';

export const PAYMENT_POLL_INTERVAL_MS = 3_000;

/** Polls the attempt until the API says success or failure: only the API confirms a payment. */
export function usePaymentStatus(reference: string) {
  return usePaymentsVerifyPayment(
    { reference },
    {
      query: {
        refetchInterval: (query) =>
          query.state.data?.status === 'pending' || !query.state.data
            ? PAYMENT_POLL_INTERVAL_MS
            : false,
      },
    },
  );
}
