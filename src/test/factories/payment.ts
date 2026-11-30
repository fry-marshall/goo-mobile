import type {
  OwnerPaymentItemDto,
  OwnerPaymentsResponseDto,
  PaymentAttemptResponseDto,
  PaymentVerifiedResponseDto,
  RenterPaymentItemDto,
  RenterPaymentsResponseDto,
} from '@/api/generated/model';

export function makePaymentAttempt(
  overrides: Partial<PaymentAttemptResponseDto> = {},
): PaymentAttemptResponseDto {
  return {
    payment_id: 'payment-1',
    reference: 'RK-PAY-0001',
    payment_method: 'wave',
    status: 'pending',
    redirect_url: 'https://pay.jeko.test/checkout/RK-PAY-0001',
    ...overrides,
  };
}

export function makePaymentVerified(
  overrides: Partial<PaymentVerifiedResponseDto> = {},
): PaymentVerifiedResponseDto {
  return {
    message: 'Payment verified successfully',
    payment_id: 'payment-1',
    rental_id: 'rental-1',
    user_id: 'user-awa',
    status: 'pending',
    payment_date: null,
    ...overrides,
  };
}

export function makeRenterPayment(
  overrides: Partial<RenterPaymentItemDto> = {},
): RenterPaymentItemDto {
  return {
    id: 'payment-1',
    reference: 'RK-PAY-0001',
    amount: 25000,
    status: 'success',
    paid_at: null,
    payment_method: 'wave',
    location: {
      start_date: '2026-11-27T09:00:00.000Z',
      end_date: '2026-11-28T09:00:00.000Z',
      is_outside_city: false,
      total_price: 25000,
    },
    vehicle: { brand: 'Toyota', model: 'Corolla', year: 2018, immatriculation: '1234 AB 01' },
    owner_name: 'Kouassi',
    ...overrides,
  };
}

export function makeRenterPayments(
  overrides: Partial<RenterPaymentsResponseDto> = {},
): RenterPaymentsResponseDto {
  return {
    payments: [makeRenterPayment()],
    monthly_total: 158000,
    total_amount_paid: 158000,
    ...overrides,
  };
}

export function makeOwnerPayment(
  overrides: Partial<OwnerPaymentItemDto> = {},
): OwnerPaymentItemDto {
  return {
    id: 'owner-payment-1',
    reference: null,
    status: 'success',
    sent_at: null,
    destination_number: null,
    amount: 63750,
    created_at: '2026-11-24T09:00:00.000Z',
    updated_at: '2026-11-24T09:05:00.000Z',
    rental: {
      id: 'rental-2',
      start_date: '2026-11-24T09:00:00.000Z',
      end_date: '2026-11-27T09:00:00.000Z',
      vehicle: { brand: 'Toyota', model: 'Corolla', immatriculation: '1234 AB 01' },
    },
    renter_first_name: 'Koffi',
    rental_total_price: 75000,
    platform_fee: 11250,
    ...overrides,
  };
}

export function makeOwnerPayments(
  overrides: Partial<OwnerPaymentsResponseDto> = {},
): OwnerPaymentsResponseDto {
  return {
    payments: [makeOwnerPayment()],
    monthly_total: 191250,
    total_amount_paid: 191250,
    ...overrides,
  };
}
