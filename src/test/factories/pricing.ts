import type { OwnerPreviewResponseDto } from '@/api/generated/model';

// D-039: 30 000 F without a driver and 40 000 F with one; GoO keeps 4 500 F on both.
export function makeOwnerPreview(
  overrides: Partial<OwnerPreviewResponseDto> = {},
): OwnerPreviewResponseDto {
  return {
    rate: 0.15,
    daily_price: { client_pays: 30000, platform_fee: 4500, owner_receives: 25500 },
    daily_price_driver: { client_pays: 40000, platform_fee: 4500, owner_receives: 35500 },
    ...overrides,
  };
}
