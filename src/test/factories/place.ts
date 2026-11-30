import type { PlaceDetailsResponseDto, PlaceSuggestionResponseDto } from '@/api/generated/model';

export function makeSuggestion(
  overrides: Partial<PlaceSuggestionResponseDto> = {},
): PlaceSuggestionResponseDto {
  return {
    placeId: 'place-cocody',
    title: 'Cocody',
    description: "Cocody, Abidjan, Côte d'Ivoire",
    type: 'locality',
    ...overrides,
  };
}

export function makePlace(
  overrides: Partial<PlaceDetailsResponseDto> = {},
): PlaceDetailsResponseDto {
  return {
    placeId: 'place-cocody',
    address: "Cocody, Abidjan, Côte d'Ivoire",
    latitude: 5.3599,
    longitude: -3.9877,
    area: 'Cocody',
    ...overrides,
  };
}
