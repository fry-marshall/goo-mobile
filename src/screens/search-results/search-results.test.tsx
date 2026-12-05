import { fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { http } from 'msw';

import CarRoute from '@/app/(public)/cars/[id]';
import FiltersRoute from '@/app/(public)/search/filters';
import SearchRoute from '@/app/(public)/search/index';
import WhenRoute from '@/app/(public)/search/when';
import WhereRoute from '@/app/(public)/search/where';
import { EMPTY_FILTERS, useSearchStore, type SearchPlace } from '@/features/search/search-store';
import { formatAmount } from '@/lib/format';
import { api, ok } from '@/test/envelope';
import { makeSearch, makeSearchItem, makeVehicleDetail } from '@/test/factories/vehicle';
import { requestsTo, renderRoutes, trackRequests } from '@/test/routes';
import { server } from '@/test/server';

const NOW = new Date('2026-11-30T10:00:00.000Z');

// The phone's position for « Plus proches » (expo-location).
const mockLocation = { granted: true };
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({
    granted: mockLocation.granted,
    status: mockLocation.granted ? 'granted' : 'denied',
    canAskAgain: true,
    expires: 'never',
  })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 5.3484, longitude: -4.0305, accuracy: 20 },
    timestamp: 0,
  })),
}));

// Only the date is fake: the network and the screen keep their real timers.
const REAL_TIMERS = [
  'hrtime',
  'nextTick',
  'performance',
  'queueMicrotask',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'requestIdleCallback',
  'cancelIdleCallback',
  'setImmediate',
  'clearImmediate',
  'setInterval',
  'clearInterval',
  'setTimeout',
  'clearTimeout',
] as const;

const requests = trackRequests();

const ROUTES = {
  'search/index': SearchRoute,
  'search/when': WhenRoute,
  'search/where': WhereRoute,
  'search/filters': FiltersRoute,
  'cars/[id]': CarRoute,
};

const COCODY: SearchPlace = {
  label: 'Cocody, Abidjan',
  area: 'Cocody',
  latitude: 5.3599,
  longitude: -3.9877,
};

const COROLLA = makeSearchItem({
  default_offer: { with_driver: false, daily_price: 25000, total_price: 50000 },
});

const SWIFT = makeSearchItem({
  id: 'vehicle-swift',
  brand: 'Suzuki',
  model: 'Swift',
  year: 2020,
  main_photo: 'https://cdn.goo.test/swift-front.jpg',
  area: 'Marcory',
  distance_km: 6,
  default_offer: { with_driver: false, daily_price: 18000, total_price: 36000 },
});

function listRequests(): URLSearchParams[] {
  return requestsTo(requests, 'GET', '/vehicles/available')
    .map((request) => request.url.searchParams)
    .filter((params) => params.get('limit') !== '0');
}

function lastListRequest(): URLSearchParams | undefined {
  return listRequests().at(-1);
}

function carsOfApi(items = [COROLLA, SWIFT], area = 'Cocody') {
  server.use(
    http.get(api('/vehicles/available'), () =>
      ok(makeSearch({ items, total: items.length, area })),
    ),
  );
}

async function openList() {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/search' });
  return { user, router };
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: [...REAL_TIMERS] });
  useSearchStore.setState({
    startDate: '2026-12-01T09:00:00.000Z',
    days: 2,
    place: COCODY,
    filters: EMPTY_FILTERS,
    sort: null,
  });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('2. Find a car — SearchResultsScreen', () => {
  describe('loads the cars 20 at a time, so 5 000 cars stay light (Shallmar, 5/12)', () => {
    it('shows the count of every car and asks for the next page at the end of the list', async () => {
      const cars = Array.from({ length: 45 }, (_, index) =>
        makeSearchItem({ id: `vehicle-${index}`, model: `Modèle ${index}` }),
      );
      server.use(
        http.get(api('/vehicles/available'), ({ request }) => {
          const params = new URL(request.url).searchParams;
          const page = Number(params.get('page') ?? 1);
          const limit = Number(params.get('limit') ?? 20);
          const items = cars.slice((page - 1) * limit, page * limit);
          return ok(makeSearch({ items, total: cars.length }));
        }),
      );
      await openList();

      expect(await screen.findByText('45 voitures')).toBeOnTheScreen();
      expect(lastListRequest()?.get('page')).toBe('1');
      expect(lastListRequest()?.get('limit')).toBe('20');

      // The list renders a few cards at a time: the pages asked tell what it holds.
      await fireEvent(screen.getByTestId('search-list'), 'onEndReached');
      await waitFor(() => expect(lastListRequest()?.get('page')).toBe('2'));
      await waitFor(() =>
        expect(screen.queryByLabelText('Chargement des voitures suivantes')).toBeNull(),
      );

      await fireEvent(screen.getByTestId('search-list'), 'onEndReached');
      await waitFor(() => expect(lastListRequest()?.get('page')).toBe('3'));
      await waitFor(() =>
        expect(screen.queryByLabelText('Chargement des voitures suivantes')).toBeNull(),
      );

      // 45 cars = 3 pages: nothing more to ask.
      await fireEvent(screen.getByTestId('search-list'), 'onEndReached');
      expect(listRequests().map((params) => params.get('page'))).toEqual(['1', '2', '3']);
    });
  });

  describe('shows each car with photo, area and distance, name and the total price given by the API', () => {
    it('shows the name, "Cocody · 1 km" and the total price of each car', async () => {
      carsOfApi();
      await openList();

      const corolla = await screen.findByRole('button', { name: /Toyota Corolla/ });
      expect(within(corolla).getByText('Cocody · 1 km')).toBeOnTheScreen();
      expect(within(corolla).getByText(formatAmount(50000))).toBeOnTheScreen();

      const swift = screen.getByRole('button', { name: /Suzuki Swift/ });
      expect(within(swift).getByText('Marcory · 6 km')).toBeOnTheScreen();
      expect(within(swift).getByText(formatAmount(36000))).toBeOnTheScreen();
    });

    it('asks the API for the cars of the chosen day, number of days and place', async () => {
      carsOfApi();
      await openList();
      await screen.findByRole('button', { name: /Toyota Corolla/ });

      const params = lastListRequest();
      expect(params?.get('start_date')).toBe('2026-12-01T09:00:00.000Z');
      expect(params?.get('days')).toBe('2');
      expect(params?.get('lat')).toBe('5.3599');
      expect(params?.get('lng')).toBe('-3.9877');
      expect(params?.has('end_date')).toBe(false);
    });

    it('shows the place and "Départ demain · 2 jours" at the top', async () => {
      carsOfApi();
      await openList();

      expect(await screen.findByText('Cocody, Abidjan')).toBeOnTheScreen();
      expect(screen.getByText(/Départ demain · 2 jours/)).toBeOnTheScreen();
    });
  });

  describe('shows the same price on the list, the car page and the request (days × daily price, D-009)', () => {
    it('opens the car page, which shows the total of the API for the same days', async () => {
      server.use(
        http.get(api('/vehicles/:id'), ({ request }) => {
          const days = Number(new URL(request.url).searchParams.get('days') ?? '0');
          return ok(
            makeVehicleDetail({
              offers: [
                {
                  with_driver: false,
                  is_outside_city: false,
                  daily_price: 25000,
                  total_price: days * 25000,
                },
              ],
            }),
          );
        }),
      );
      // Registered after /vehicles/:id so the list route is not caught by it.
      carsOfApi();
      const { user, router } = await openList();

      await user.press(await screen.findByRole('button', { name: /Toyota Corolla/ }));

      expect(
        await screen.findByRole('button', { name: `Demander pour ${formatAmount(50000)}` }),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/cars/vehicle-corolla');
      const [page] = requestsTo(requests, 'GET', '/vehicles/vehicle-corolla');
      expect(page?.url.searchParams.get('days')).toBe('2');
      expect(page?.url.searchParams.get('start_date')).toBe('2026-12-01T09:00:00.000Z');
    });
  });

  describe('sorts by "Plus proches" by default when there is a location; "Les moins chères" sorts by price', () => {
    it('selects "Plus proches" by default with a location', async () => {
      carsOfApi();
      await openList();

      expect(await screen.findByRole('button', { name: 'Plus proches' })).toBeSelected();
      expect(screen.getByRole('button', { name: 'Les moins chères' })).not.toBeSelected();
      expect(lastListRequest()?.get('sort') ?? 'distance').toBe('distance');
    });

    it('asks the API for the cheapest first with "Les moins chères"', async () => {
      carsOfApi();
      const { user } = await openList();

      await user.press(await screen.findByRole('button', { name: 'Les moins chères' }));

      expect(await screen.findByRole('button', { name: 'Les moins chères' })).toBeSelected();
      expect(lastListRequest()?.get('sort')).toBe('price');
    });

    it('shows the cars in the order of the API', async () => {
      carsOfApi([SWIFT, COROLLA]);
      await openList();

      await screen.findByRole('button', { name: /Suzuki Swift/ });
      const cards = screen.getAllByRole('button', { name: /Suzuki Swift|Toyota Corolla/ });
      expect(cards.map((card) => within(card).queryByText(/Suzuki Swift/) !== null)).toEqual([
        true,
        false,
      ]);
    });

    it('"Plus proches" without a place sorts around the phone', async () => {
      mockLocation.granted = true;
      useSearchStore.setState({ place: null });
      carsOfApi();
      const { user, router } = await openList();

      await user.press(await screen.findByRole('button', { name: 'Plus proches' }));

      expect(
        await screen.findByRole('button', { name: 'Plus proches', selected: true }),
      ).toBeOnTheScreen();
      expect(lastListRequest()?.get('sort')).toBe('distance');
      expect(router.getPathname()).toBe('/search');
    });

    it('"Plus proches" asks for a place when the position is refused', async () => {
      mockLocation.granted = false;
      useSearchStore.setState({ place: null });
      carsOfApi();
      const { user, router } = await openList();

      await user.press(await screen.findByRole('button', { name: 'Plus proches' }));

      expect(
        await screen.findByRole('header', { name: 'Où voulez-vous la voiture ?' }),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search/where');
    });

    it('does not sort by distance without a location', async () => {
      useSearchStore.setState({ place: null });
      carsOfApi();
      await openList();

      await screen.findByRole('button', { name: /Toyota Corolla/ });
      expect(screen.queryByRole('button', { name: 'Plus proches', selected: true })).toBeNull();
      expect(lastListRequest()?.get('sort')).not.toBe('distance');
    });
  });

  describe('without any car, says "Pas de voiture près de Cocody"', () => {
    it('says "Aucune voiture à moins de 50 km pour l\'instant" with "Changer de lieu"', async () => {
      carsOfApi([]);
      const { user, router } = await openList();

      expect(await screen.findByText('Pas de voiture près de Cocody')).toBeOnTheScreen();
      expect(screen.getByText(/Aucune voiture à moins de 50 km pour l'instant/)).toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: 'Changer de lieu' }));

      expect(
        await screen.findByRole('header', { name: 'Où voulez-vous la voiture ?' }),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search/where');
    });
  });

  it('says "Pas de voiture près d\'Abidjan" before a vowel', async () => {
    carsOfApi([], 'Abidjan');
    await openList();

    expect(await screen.findByText("Pas de voiture près d'Abidjan")).toBeOnTheScreen();
  });

  describe('without any car for the filters, says "Enlevez un filtre pour en voir plus" with "Tout effacer"', () => {
    it('offers "Tout effacer", which asks the API again without the filters', async () => {
      useSearchStore.setState({ filters: { ...EMPTY_FILTERS, types: ['suv'] } });
      server.use(
        http.get(api('/vehicles/available'), ({ request }) => {
          const filtered = new URL(request.url).searchParams.has('types[]');
          const items = filtered ? [] : [COROLLA];
          return ok(makeSearch({ items, total: items.length }));
        }),
      );
      const { user } = await openList();

      expect(await screen.findByText(/Enlevez un filtre pour en voir plus/)).toBeOnTheScreen();
      expect(screen.queryByText('Pas de voiture près de Cocody')).not.toBeOnTheScreen();
      expect(lastListRequest()?.getAll('types[]')).toEqual(['suv']);

      await user.press(screen.getByRole('button', { name: 'Tout effacer' }));

      expect(await screen.findByRole('button', { name: /Toyota Corolla/ })).toBeOnTheScreen();
      expect(lastListRequest()?.has('types[]')).toBe(false);
      expect(useSearchStore.getState().filters).toEqual(EMPTY_FILTERS);
    });
  });

  describe('lists only online cars (validated by GoO, not paused), as returned by the API', () => {
    it('shows exactly the cars of the API', async () => {
      carsOfApi([COROLLA]);
      await openList();

      await screen.findByRole('button', { name: /Toyota Corolla/ });
      expect(screen.queryByRole('button', { name: /Suzuki Swift/ })).not.toBeOnTheScreen();
    });
  });

  describe('opens the sheets over the list; the list changes only after validation', () => {
    it('"Changer" opens the choice of the days over the list', async () => {
      carsOfApi();
      const { user, router } = await openList();

      await user.press(await screen.findByRole('button', { name: /Changer$/ }));

      expect(
        await screen.findByRole('header', { name: 'Vous prenez la voiture quel jour ?' }),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search/when');
    });

    it('asks the API again with the new days once validated', async () => {
      carsOfApi();
      const { user } = await openList();
      await user.press(await screen.findByRole('button', { name: /Changer$/ }));
      await screen.findByRole('header', { name: 'Vous prenez la voiture quel jour ?' });

      await user.press(screen.getByRole('button', { name: /(^|\s)1 déc\./ }));
      await user.press(await screen.findByRole('button', { name: /^\+$|de plus|ajouter/i }));
      await user.press(screen.getByRole('button', { name: /^(Valider|Voir les voitures)$/ }));

      await screen.findByRole('button', { name: /Toyota Corolla/ });
      expect(lastListRequest()?.get('days')).toBe('3');
    });

    it('keeps the list when the days sheet is closed without validating', async () => {
      carsOfApi();
      const { user, router } = await openList();
      await screen.findByRole('button', { name: /Toyota Corolla/ });
      await user.press(screen.getByRole('button', { name: /Changer$/ }));
      await screen.findByRole('header', { name: 'Vous prenez la voiture quel jour ?' });

      await user.press(screen.getByRole('button', { name: /(^|\s)4 déc\./ }));
      await user.press(screen.getByRole('button', { name: 'Fermer' }));

      expect(await screen.findByRole('button', { name: /Toyota Corolla/ })).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search');
      expect(listRequests().every((params) => params.get('days') === '2')).toBe(true);
      expect(
        listRequests().every((params) => params.get('start_date') === '2026-12-01T09:00:00.000Z'),
      ).toBe(true);
    });

    it('the place opens "Où voulez-vous la voiture ?" over the list', async () => {
      carsOfApi();
      const { user, router } = await openList();

      await user.press(await screen.findByRole('button', { name: /Cocody, Abidjan/ }));

      expect(
        await screen.findByRole('header', { name: 'Où voulez-vous la voiture ?' }),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search/where');
    });

    it('"Filtres" opens the filters over the list', async () => {
      carsOfApi();
      const { user, router } = await openList();

      await user.press(await screen.findByRole('button', { name: /^Filtres/ }));

      expect(await screen.findByRole('button', { name: /^Voir \d+ voitures?$/ })).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search/filters');
    });
  });
});
