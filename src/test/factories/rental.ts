import type {
  CreateRentalResponseDto,
  RentalAsOwnerItemDto,
  RentalAsRenterItemDto,
  UserRentalsResponseDto,
  ValidateRentalCodeResponseDto,
} from '@/api/generated/model';

const VEHICLE = {
  id: 'vehicle-corolla',
  brand: 'Toyota',
  model: 'Corolla',
  year: 2018,
  main_photo: 'https://cdn.goo.test/corolla-front.jpg',
  area: 'Cocody',
};

export function makeRenterRental(
  overrides: Partial<RentalAsRenterItemDto> = {},
): RentalAsRenterItemDto {
  return {
    id: 'rental-1',
    status: 'pending',
    start_date: '2026-11-27T09:00:00.000Z',
    end_date: '2026-11-28T09:00:00.000Z',
    days: 1,
    with_driver: false,
    is_outside_city: false,
    daily_price: 25000,
    total_price: 25000,
    request_expires_at: '2026-11-27T08:00:00.000Z',
    payment_deadline_at: null,
    vehicle: VEHICLE,
    payment: null,
    note: null,
    created_at: '2026-11-26T08:00:00.000Z',
    owner: { display_name: 'Kouassi' },
    ...overrides,
  };
}

/** The owner said yes: to pay before payment_deadline_at (approved_at + 4 h, D-023). */
export function makeApprovedRenterRental(
  overrides: Partial<RentalAsRenterItemDto> = {},
): RentalAsRenterItemDto {
  return makeRenterRental({
    status: 'approved',
    request_expires_at: null,
    payment_deadline_at: '2026-11-26T13:00:00.000Z',
    ...overrides,
  });
}

export function makePaidRenterRental(
  overrides: Partial<RentalAsRenterItemDto> = {},
): RentalAsRenterItemDto {
  return makeRenterRental({
    status: 'paid',
    request_expires_at: null,
    payment: { id: 'payment-1', reference: 'RK-PAY-0001', status: 'success', paid_at: null },
    owner: { display_name: 'Kouassi', phone: '+2250101020304' },
    pickup: { address: 'Rue des Jardins, Cocody, Abidjan', latitude: 5.3599, longitude: -3.9877 },
    validation_code: '4821',
    ...overrides,
  });
}

export function makeOwnerRental(
  overrides: Partial<RentalAsOwnerItemDto> = {},
): RentalAsOwnerItemDto {
  return {
    id: 'rental-2',
    status: 'pending',
    start_date: '2026-11-28T09:00:00.000Z',
    end_date: '2026-12-01T09:00:00.000Z',
    days: 3,
    with_driver: false,
    is_outside_city: false,
    daily_price: 25000,
    total_price: 75000,
    request_expires_at: '2026-11-27T10:00:00.000Z',
    payment_deadline_at: null,
    vehicle: VEHICLE,
    payment: null,
    note: null,
    created_at: '2026-11-26T10:00:00.000Z',
    renter: { display_name: 'Koffi' },
    platform_fee: 11250,
    owner_amount: 63750,
    owner_payment: { id: 'owner-payment-1', status: 'pending', sent_at: null },
    ...overrides,
  };
}

export function makeRentals(
  overrides: Partial<UserRentalsResponseDto> = {},
): UserRentalsResponseDto {
  return {
    as_renter: [],
    as_owner: [],
    summary: {
      to_pay: { count: 0, total: 0 },
      to_answer: { count: 0, owner_amount_total: 0 },
      keys_today: [],
    },
    ...overrides,
  };
}

export function makeCreatedRental(
  overrides: Partial<CreateRentalResponseDto> = {},
): CreateRentalResponseDto {
  return {
    id: 'rental-1',
    status: 'pending',
    start_date: '2026-11-27T09:00:00.000Z',
    end_date: '2026-11-28T09:00:00.000Z',
    days: 1,
    daily_price: 25000,
    total_price: 25000,
    with_driver: false,
    is_outside_city: false,
    request_expires_at: '2026-11-27T08:00:00.000Z',
    ...overrides,
  };
}

export function makeCodeValidation(
  overrides: Partial<ValidateRentalCodeResponseDto> = {},
): ValidateRentalCodeResponseDto {
  return {
    message: 'Rental code validated successfully',
    id: 'rental-2',
    status: 'in_progress',
    owner_amount: 63750,
    payout: { operator: 'wave', phone: '+2250707123456' },
    ...overrides,
  };
}
