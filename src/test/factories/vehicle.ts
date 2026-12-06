import type {
  VehicleClosedDaysResponseDto,
  VehicleDetailResponseDto,
  VehicleListItemResponseDto,
  VehicleMyListItemResponseDto,
  VehicleMutationResponseDto,
  VehiclePhotoResponseDto,
  VehicleSearchItemDto,
  VehicleSearchResponseDto,
} from '@/api/generated/model';

export function makeSearchItem(
  overrides: Partial<VehicleSearchItemDto> = {},
): VehicleSearchItemDto {
  return {
    id: 'vehicle-corolla',
    brand: 'Toyota',
    model: 'Corolla',
    year: 2018,
    vehicle_type: 'berline',
    transmission: 'automatic',
    nb_seats: 5,
    main_photo: 'https://cdn.goo.test/corolla-front.jpg',
    area: 'Cocody',
    distance_km: 1,
    default_offer: { with_driver: false, daily_price: 25000, total_price: 25000 },
    has_driver_offer: true,
    has_outside_price: true,
    ...overrides,
  };
}

export function makeSearch(
  overrides: Partial<VehicleSearchResponseDto> = {},
): VehicleSearchResponseDto {
  const items = overrides.items ?? [makeSearchItem()];
  return {
    total: items.length,
    area: 'Cocody',
    items,
    facets: {
      types: [{ value: 'berline', count: items.length }],
      brands: [{ value: 'Toyota', count: items.length }],
      transmissions: [{ value: 'automatic', count: items.length }],
      seats: [{ value: '5', count: items.length }],
      price_ranges: [{ value: '20000-40000', count: items.length }],
    },
    ...overrides,
  };
}

export function makeVehicleDetail(
  overrides: Partial<VehicleDetailResponseDto> = {},
): VehicleDetailResponseDto {
  return {
    id: 'vehicle-corolla',
    brand: 'Toyota',
    model: 'Corolla',
    year: 2018,
    vehicle_type: 'berline',
    transmission: 'automatic',
    nb_seats: 5,
    photos: [
      { slot: 'front', url: 'https://cdn.goo.test/corolla-front.jpg' },
      { slot: 'back', url: 'https://cdn.goo.test/corolla-back.jpg' },
      { slot: 'side', url: 'https://cdn.goo.test/corolla-side.jpg' },
      { slot: 'interior', url: 'https://cdn.goo.test/corolla-interior.jpg' },
    ],
    area: 'Cocody',
    owner: { display_name: 'Kouassi', average_note: 4.8, ratings_count: 12 },
    offers: [
      { with_driver: false, is_outside_city: false, daily_price: 25000, total_price: 25000 },
      { with_driver: false, is_outside_city: true, daily_price: 30000, total_price: 30000 },
      { with_driver: true, is_outside_city: false, daily_price: 35000, total_price: 35000 },
    ],
    blocked_days: [],
    ...overrides,
  };
}

export function makeOwnerVehicleDetail(
  overrides: Partial<VehicleDetailResponseDto> = {},
): VehicleDetailResponseDto {
  return makeVehicleDetail({
    listing_state: 'online',
    location: 'Rue des Jardins, Cocody, Abidjan',
    location_latitude: 5.3599,
    location_longitude: -3.9877,
    license_plate: '1234 AB 01',
    payout_account: { id: 'payout-wave', operator: 'wave', phone: '+2250707123456' },
    closed_weekdays: [],
    closed_days: [],
    rented_days: [],
    ...overrides,
  });
}

export function makeMyVehicle(
  overrides: Partial<VehicleMyListItemResponseDto> = {},
): VehicleMyListItemResponseDto {
  return {
    id: 'vehicle-corolla',
    brand: 'Toyota',
    model: 'Corolla',
    year: 2018,
    license_plate: '1234 AB 01',
    mileage: null,
    nb_doors: 4,
    nb_seats: 5,
    location: 'Rue des Jardins, Cocody, Abidjan',
    location_latitude: 5.3599,
    location_longitude: -3.9877,
    fuel_type: 'gasoline',
    transmission: 'automatic',
    vehicle_type: 'berline',
    daily_price: 25000,
    daily_price_outside: 30000,
    daily_price_driver: 35000,
    daily_price_driver_outside: null,
    status: 'active',
    is_active: true,
    listing_state: 'online',
    area: 'Cocody',
    payout_account: { id: 'payout-wave', operator: 'wave', phone: '+2250707123456' },
    owner: { id: 'user-kouassi', name: 'Kouassi' },
    options: [],
    photos: ['https://cdn.goo.test/corolla-front.jpg'],
    ...overrides,
  };
}

export function makeVehicleMutation(
  overrides: Partial<VehicleMutationResponseDto> = {},
): VehicleMutationResponseDto {
  return { id: 'vehicle-new', listing_state: 'photos_missing', ...overrides };
}

export function makePhotoUpload(
  overrides: Partial<VehiclePhotoResponseDto> = {},
): VehiclePhotoResponseDto {
  return {
    slot: 'front',
    url: 'https://cdn.goo.test/new-front.jpg',
    listing_state: 'photos_missing',
    ...overrides,
  };
}

export function makeClosedDays(
  overrides: Partial<VehicleClosedDaysResponseDto> = {},
): VehicleClosedDaysResponseDto {
  return { closed_weekdays: [], closed_days: [], rented_days: [], ...overrides };
}

/** One of the 5 latest cars of GET /vehicles/latest (home screen, « Nouvelles voitures »). */
export function makeLatestVehicle(
  overrides: Partial<VehicleListItemResponseDto> = {},
): VehicleListItemResponseDto {
  return {
    id: 'vehicle-corolla',
    brand: 'Toyota',
    model: 'Corolla',
    year: 2018,
    mileage: null,
    nb_doors: 4,
    nb_seats: 5,
    area: 'Cocody',
    fuel_type: 'gasoline',
    transmission: 'automatic',
    vehicle_type: 'berline',
    daily_price: 25000,
    daily_price_outside: 30000,
    daily_price_driver: 35000,
    daily_price_driver_outside: 40000,
    status: 'active',
    created_at: '2026-12-05T10:00:00.000Z',
    owner: { id: 'owner-koffi', name: 'Koffi Auto' },
    options: [],
    photos: ['https://cdn.goo.test/corolla-front.jpg'],
    average_note: 0,
    total_rentals: 0,
    total_ratings_note: 0,
    ...overrides,
  };
}
