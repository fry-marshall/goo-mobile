import { redirectSystemPath } from '@/app/+native-intent';
import {
  isPaymentReturn,
  paymentReturnPath,
  setPendingCheckout,
} from '@/features/payments/pending-checkout';

describe('4. Rent a car — back from the Jeko payment page', () => {
  afterEach(() => setPendingCheckout(null));

  it.each([
    'https://goo-api.mfry.io/payments/return?status=success&reference=GOO-1',
    'https://goo-api.mfry.io/v1/payments/return',
    'goo-rentals://payment-return?status=error&reference=GOO-1',
  ])('knows the way back %s', (url) => {
    expect(isPaymentReturn(url)).toBe(true);
  });

  it('lets the payment pages through', () => {
    expect(isPaymentReturn('https://pay.jeko.africa/checkout/abc')).toBe(false);
  });

  it('opens the result of the payment the app was showing', () => {
    setPendingCheckout({ rentalId: 'rental-7', reference: 'GOO-1', method: 'wave' });

    expect(
      redirectSystemPath({ path: 'goo-rentals://payment-return?status=success', initial: false }),
    ).toBe('/rentals/rental-7/paid?reference=GOO-1&method=wave');
  });

  it('opens the rentals when no payment page was open', () => {
    expect(paymentReturnPath(null)).toBe('/rentals');
    expect(redirectSystemPath({ path: 'goo-rentals://payment-return', initial: true })).toBe(
      '/rentals',
    );
  });

  it('leaves the other links alone', () => {
    expect(redirectSystemPath({ path: '/cars/abc', initial: false })).toBe('/cars/abc');
  });
});
