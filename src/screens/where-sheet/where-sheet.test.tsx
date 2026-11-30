import { screen, userEvent } from '@testing-library/react-native';
import { Link } from 'expo-router';
import { http } from 'msw';

import WhereRoute from '@/app/(public)/search/where';
import { EMPTY_FILTERS, useSearchStore, type SearchPlace } from '@/features/search/search-store';
import { api, ok } from '@/test/envelope';
import { makePlace, makeSuggestion } from '@/test/factories/place';
import { requestsTo, renderRoutes, trackRequests } from '@/test/routes';
import { server } from '@/test/server';

type Permission = 'granted' | 'denied' | 'undetermined';

type LocationMock = {
  requestForegroundPermissionsAsync: jest.Mock;
};

const mockLocationState: { permission: Permission; answer: Permission } = {
  permission: 'granted',
  answer: 'granted',
};

// The phone's location permission and position (expo-location, expo-react-native skill §4).
jest.mock(
  'expo-location',
  () => {
    const response = () => ({
      status: mockLocationState.permission,
      granted: mockLocationState.permission === 'granted',
      canAskAgain: true,
      expires: 'never',
    });
    const position = async () => ({
      coords: { latitude: 5.3484, longitude: -4.0305, accuracy: 20 },
      timestamp: 0,
    });
    return {
      getForegroundPermissionsAsync: jest.fn(async () => response()),
      requestForegroundPermissionsAsync: jest.fn(async () => {
        mockLocationState.permission = mockLocationState.answer;
        return response();
      }),
      getCurrentPositionAsync: jest.fn(position),
      getLastKnownPositionAsync: jest.fn(position),
      Accuracy: { Lowest: 1, Low: 2, Balanced: 3, High: 4, Highest: 5, BestForNavigation: 6 },
      PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
    };
  },
  { virtual: true },
);

jest.requireMock<LocationMock>('expo-location');

const requests = trackRequests();

const ROUTES = {
  'search/index': () => <Link href="/search/where">Ouvrir le lieu</Link>,
  'search/where': WhereRoute,
};

const COCODY: SearchPlace = {
  label: 'Cocody, Abidjan',
  area: 'Cocody',
  latitude: 5.3599,
  longitude: -3.9877,
};

async function openSheet() {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/search' });
  await user.press(screen.getByText('Ouvrir le lieu'));
  await screen.findByRole('header', { name: 'Où voulez-vous la voiture ?' });
  return { user, router };
}

beforeEach(() => {
  mockLocationState.permission = 'granted';
  mockLocationState.answer = 'granted';
  useSearchStore.setState({
    startDate: '2026-12-01T09:00:00.000Z',
    days: 2,
    place: COCODY,
    filters: EMPTY_FILTERS,
    sort: null,
  });
  server.use(
    http.get(api('/geo/autocomplete'), () =>
      ok([
        makeSuggestion({
          placeId: 'place-plateau',
          title: 'Plateau',
          description: "Plateau, Abidjan, Côte d'Ivoire",
        }),
      ]),
    ),
    http.get(api('/geo/places/:placeId'), () =>
      ok(
        makePlace({
          placeId: 'place-plateau',
          address: "Plateau, Abidjan, Côte d'Ivoire",
          latitude: 5.3236,
          longitude: -4.0204,
          area: 'Plateau',
        }),
      ),
    ),
    http.get(api('/geo/reverse'), () =>
      ok(
        makePlace({
          placeId: 'place-yopougon',
          address: "Yopougon, Abidjan, Côte d'Ivoire",
          latitude: 5.3484,
          longitude: -4.0305,
          area: 'Yopougon',
        }),
      ),
    ),
  );
});

describe('2. Find a car — WhereSheetScreen', () => {
  describe('searches an address like Google Maps and offers "Ma position actuelle"', () => {
    it('suggests the places of the API for the typed text', async () => {
      const { user } = await openSheet();

      await user.type(screen.getByLabelText('Ville, quartier ou adresse'), 'Plat');

      expect(await screen.findByRole('button', { name: /Plateau/ })).toBeOnTheScreen();
      const [search] = requestsTo(requests, 'GET', '/geo/autocomplete').slice(-1);
      expect(search?.url.searchParams.get('q')).toBe('Plat');
    });

    it('puts the chosen place on the list, with its area', async () => {
      const { user, router } = await openSheet();
      await user.type(screen.getByLabelText('Ville, quartier ou adresse'), 'Plat');

      await user.press(await screen.findByRole('button', { name: /Plateau/ }));

      expect(await screen.findByText('Ouvrir le lieu')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search');
      expect(useSearchStore.getState().place).toEqual(
        expect.objectContaining({ area: 'Plateau', latitude: 5.3236, longitude: -4.0204 }),
      );
    });

    it('"Ma position actuelle" puts the phone position on the list, with its area', async () => {
      const { user, router } = await openSheet();

      await user.press(screen.getByRole('button', { name: /Ma position actuelle/ }));

      expect(await screen.findByText('Ouvrir le lieu')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search');
      expect(useSearchStore.getState().place).toEqual(
        expect.objectContaining({ area: 'Yopougon', latitude: 5.3484, longitude: -4.0305 }),
      );
      const [reverse] = requestsTo(requests, 'GET', '/geo/reverse');
      expect(reverse?.url.searchParams.get('lat')).toBe('5.3484');
      expect(reverse?.url.searchParams.get('lng')).toBe('-4.0305');
    });

    it('asks nothing to the API before 3 letters', async () => {
      const { user } = await openSheet();

      await user.type(screen.getByLabelText('Ville, quartier ou adresse'), 'Pl');

      expect(requestsTo(requests, 'GET', '/geo/autocomplete')).toEqual([]);
    });
  });

  describe('changes the list only after validation; closing the sheet changes nothing', () => {
    it('keeps the place of the list when the sheet is closed', async () => {
      const { user, router } = await openSheet();
      await user.type(screen.getByLabelText('Ville, quartier ou adresse'), 'Plat');
      await screen.findByRole('button', { name: /Plateau/ });

      await user.press(screen.getByRole('button', { name: 'Fermer' }));

      expect(await screen.findByText('Ouvrir le lieu')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search');
      expect(useSearchStore.getState().place).toEqual(COCODY);
    });
  });
});
