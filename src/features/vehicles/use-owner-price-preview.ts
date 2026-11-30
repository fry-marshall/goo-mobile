import { keepPreviousData } from '@tanstack/react-query';

import { usePricingOwnerPreview } from '@/api/generated/pricing/pricing';
import type { VehiclePrices } from '@/features/vehicles/new-vehicle-store';

function given(price: number | null): number | undefined {
  return price && price > 0 ? price : undefined;
}

/** "Le client paie / GoO garde / Vous recevez", always computed by the API. */
export function useOwnerPricePreview(prices: VehiclePrices) {
  const params = {
    daily_price: given(prices.dailyPrice),
    daily_price_outside: given(prices.dailyPriceOutside),
    daily_price_driver: given(prices.dailyPriceDriver),
    daily_price_driver_outside: given(prices.dailyPriceDriverOutside),
  };
  const hasPrice = Object.values(params).some((price) => price !== undefined);
  return usePricingOwnerPreview(params, {
    query: { enabled: hasPrice, placeholderData: keepPreviousData },
  });
}
