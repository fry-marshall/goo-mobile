/**
 * The payment page open right now, so that the way back from Jeko finds its rental whatever road
 * it takes: inside the webview, or through the goo-rentals:// link when the page or a mobile
 * money app sent the payer out of the app (Shallmar, 5/12: « ça ne revient pas sur mon app »).
 */
export type PendingCheckout = { rentalId: string; reference: string; method?: string };

let pending: PendingCheckout | null = null;

export function setPendingCheckout(checkout: PendingCheckout | null): void {
  pending = checkout;
}

export function takePendingCheckout(): PendingCheckout | null {
  const checkout = pending;
  pending = null;
  return checkout;
}

/** The API's return page (API_URL/payments/return) or the app link it redirects to. */
export function isPaymentReturn(url: string): boolean {
  return url.includes('://payment-return') || /\/payments\/return(\?|$)/.test(url);
}

/** Where a payment return lands in the app: its result screen, else the rentals. */
export function paymentReturnPath(checkout: PendingCheckout | null): string {
  if (!checkout) return '/rentals';
  const query = new URLSearchParams({
    reference: checkout.reference,
    ...(checkout.method ? { method: checkout.method } : {}),
  });
  return `/rentals/${checkout.rentalId}/paid?${query.toString()}`;
}
