import {
  isPaymentReturn,
  paymentReturnPath,
  takePendingCheckout,
} from '@/features/payments/pending-checkout';

/** goo-rentals://payment-return, sent by the API after Jeko, opens the payment result. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  if (isPaymentReturn(path)) return paymentReturnPath(takePendingCheckout());
  return path;
}
