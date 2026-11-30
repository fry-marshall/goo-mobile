import { http } from 'msw';

import { api, fail, ok } from '@/test/envelope';
import { makePlace, makeSuggestion } from '@/test/factories/place';

export const geoHandlers = [
  http.get(api('/geo/autocomplete'), () => ok([makeSuggestion()])),
  http.get(api('/geo/places/:placeId'), () => ok(makePlace())),
  http.get(api('/geo/reverse'), () => ok(makePlace())),
];

function geoErrors(method: typeof http.get, path: string) {
  return {
    invalid: method(api(path), () => fail(400, 'Invalid input data')),
    notFound: method(api(path), () => fail(404, 'Place not found')),
    tooManyRequests: method(api(path), () => fail(429, 'Too many requests')),
    providerUnavailable: method(api(path), () => fail(502, 'Geocoding provider unavailable')),
  };
}

export const geoErrorHandlers = {
  autocomplete: geoErrors(http.get, '/geo/autocomplete'),
  place: geoErrors(http.get, '/geo/places/:placeId'),
  reverse: geoErrors(http.get, '/geo/reverse'),
};
