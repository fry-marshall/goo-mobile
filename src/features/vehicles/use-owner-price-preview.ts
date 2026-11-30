import { usePricingOwnerPreview } from '@/api/generated/pricing/pricing';
import type { VehiclePrices } from '@/features/vehicles/new-vehicle-store';

/** "Le client paie / GoO garde / Vous recevez", always computed by the API. */
export function useOwnerPricePreview(prices: VehiclePrices) {
  return usePricingOwnerPreview({
    daily_price: prices.dailyPrice ?? undefined,
    daily_price_outside: prices.dailyPriceOutside ?? undefined,
    daily_price_driver: prices.dailyPriceDriver ?? undefined,
    daily_price_driver_outside: prices.dailyPriceDriverOutside ?? undefined,
  });
}
