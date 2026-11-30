import { create } from 'zustand';

import type {
  CreateVehicleDto,
  CreateVehicleDtoTransmission,
  CreateVehicleDtoVehicleType,
} from '@/api/generated/model';

export const NEW_VEHICLE_STEPS = ['car', 'price', 'location', 'payout', 'photos'] as const;
export type NewVehicleStep = (typeof NEW_VEHICLE_STEPS)[number];

export type VehiclePrices = {
  dailyPrice: number | null;
  dailyPriceOutside: number | null;
  dailyPriceDriver: number | null;
  dailyPriceDriverOutside: number | null;
};

export type NewVehicleDraft = {
  brand: string;
  model: string;
  year: number;
  transmission: CreateVehicleDtoTransmission | null;
  seats: number | null;
  vehicleType: CreateVehicleDtoVehicleType | null;
  licensePlate: string;
  prices: VehiclePrices;
  location: { address: string; area: string; latitude: number; longitude: number } | null;
  payoutAccountId: string | null;
};

// Kept across the 5 steps so going back never loses what was typed.
type NewVehicleState = NewVehicleDraft & {
  update: (patch: Partial<NewVehicleDraft>) => void;
  reset: () => void;
};

const initial: NewVehicleDraft = {
  brand: '',
  model: '',
  year: 2018,
  transmission: null,
  seats: null,
  vehicleType: null,
  licensePlate: '',
  prices: {
    dailyPrice: null,
    dailyPriceOutside: null,
    dailyPriceDriver: null,
    dailyPriceDriverOutside: null,
  },
  location: null,
  payoutAccountId: null,
};

export const useNewVehicleStore = create<NewVehicleState>((set) => ({
  ...initial,
  update: (patch) => set(patch),
  reset: () => set(initial),
}));

function given(price: number | null): number | undefined {
  return price && price > 0 ? price : undefined;
}

/** The body of POST /vehicles; null while a step of the draft is missing. */
export function toCreateVehicleDto(draft: NewVehicleDraft): CreateVehicleDto | null {
  const { transmission, seats, vehicleType, location, payoutAccountId } = draft;
  if (!transmission || !seats || !vehicleType || !location || !payoutAccountId) return null;
  return {
    brand: draft.brand,
    model: draft.model,
    year: draft.year,
    transmission,
    nb_seats: seats,
    vehicle_type: vehicleType,
    daily_price: given(draft.prices.dailyPrice),
    daily_price_outside: given(draft.prices.dailyPriceOutside),
    daily_price_driver: given(draft.prices.dailyPriceDriver),
    daily_price_driver_outside: given(draft.prices.dailyPriceDriverOutside),
    location: location.address,
    location_latitude: location.latitude,
    location_longitude: location.longitude,
    area: location.area,
    payout_account_id: payoutAccountId,
    license_plate: draft.licensePlate.trim(),
  };
}
