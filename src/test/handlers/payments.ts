import { http } from 'msw';

import { api, fail, ok, pdf } from '@/test/envelope';
import {
  makeOwnerPayments,
  makePaymentAttempt,
  makePaymentVerified,
  makeRenterPayments,
} from '@/test/factories/payment';

const UNAUTHORIZED = 'Missing or invalid token';

export const paymentsHandlers = [
  http.post(api('/payments/rentals/:rentalId'), () => ok(makePaymentAttempt(), 201)),
  http.get(api('/payments/verify'), () => ok(makePaymentVerified({ status: 'success' }))),
  http.get(api('/payments/me'), () => ok(makeRenterPayments())),
  http.get(api('/payments/owner'), () => ok(makeOwnerPayments())),
  http.get(api('/payments/owner/:id/receipt'), () => pdf('receipt-owner.pdf')),
  http.get(api('/payments/:id/receipt'), () => pdf('receipt-RK-PAY-0001.pdf')),
];

/** pending, then the given final status: the payment result waits for the API. */
export function paymentVerifySequence(final: 'success' | 'failed' | 'cancelled', pendingCalls = 1) {
  let calls = 0;
  return http.get(api('/payments/verify'), () => {
    calls += 1;
    return ok(makePaymentVerified({ status: calls <= pendingCalls ? 'pending' : final }));
  });
}

export const paymentsErrors = {
  startPaymentAttempt: {
    invalid: http.post(api('/payments/rentals/:rentalId'), () => fail(400, 'Invalid input data')),
    unauthorized: http.post(api('/payments/rentals/:rentalId'), () => fail(401, UNAUTHORIZED)),
    notRenter: http.post(api('/payments/rentals/:rentalId'), () =>
      fail(403, 'Only the renter can pay this rental'),
    ),
    notFound: http.post(api('/payments/rentals/:rentalId'), () => fail(404, 'Rental not found')),
    alreadyPaid: http.post(api('/payments/rentals/:rentalId'), () =>
      fail(409, 'Rental is already paid'),
    ),
    notAwaitingPayment: http.post(api('/payments/rentals/:rentalId'), () =>
      fail(409, 'Rental is not awaiting payment'),
    ),
    providerUnavailable: http.post(api('/payments/rentals/:rentalId'), () =>
      fail(502, 'Payment provider unavailable, please retry'),
    ),
  },
  verifyPayment: {
    alwaysPending: http.get(api('/payments/verify'), () => ok(makePaymentVerified())),
    unauthorized: http.get(api('/payments/verify'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.get(api('/payments/verify'), () => fail(403, 'Insufficient permissions')),
    notFound: http.get(api('/payments/verify'), () => fail(404, 'Payment not found')),
  },
  renterPayments: {
    unauthorized: http.get(api('/payments/me'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.get(api('/payments/me'), () => fail(403, 'Insufficient permissions')),
  },
  ownerPayments: {
    unauthorized: http.get(api('/payments/owner'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.get(api('/payments/owner'), () => fail(403, 'Insufficient permissions')),
  },
  ownerReceipt: {
    unauthorized: http.get(api('/payments/owner/:id/receipt'), () => fail(401, UNAUTHORIZED)),
    notOwner: http.get(api('/payments/owner/:id/receipt'), () =>
      fail(403, 'Only the vehicle owner can download this receipt'),
    ),
    notFound: http.get(api('/payments/owner/:id/receipt'), () =>
      fail(404, 'Owner payment not found'),
    ),
    notSent: http.get(api('/payments/owner/:id/receipt'), () =>
      fail(409, 'No receipt is available until the money is sent to the owner'),
    ),
  },
  renterReceipt: {
    unauthorized: http.get(api('/payments/:id/receipt'), () => fail(401, UNAUTHORIZED)),
    notPayer: http.get(api('/payments/:id/receipt'), () =>
      fail(403, 'Only the renter who paid can download this receipt'),
    ),
    notFound: http.get(api('/payments/:id/receipt'), () => fail(404, 'Payment not found')),
    notPaid: http.get(api('/payments/:id/receipt'), () =>
      fail(409, 'No receipt is available until the payment succeeds'),
    ),
  },
};
