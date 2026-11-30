import { create } from 'zustand';

import type {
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
