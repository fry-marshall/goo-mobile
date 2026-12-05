import { screen, userEvent } from '@testing-library/react-native';
import { Link } from 'expo-router';
import { delay, http } from 'msw';
import { Text } from 'react-native';

import FiltersRoute from '@/app/(public)/search/filters';
import { EMPTY_FILTERS, useSearchStore } from '@/features/search/search-store';
import { useVehicleSearch } from '@/features/search/use-vehicle-search';
import { VEHICLE_TYPE_LABELS } from '@/features/vehicles/labels';
import { api, ok } from '@/test/envelope';
import { makeSearch } from '@/test/factories/vehicle';
import { requestsTo, renderRoutes, trackRequests } from '@/test/routes';
import { server } from '@/test/server';

const requests = trackRequests();

const ROUTES = {
  'search/index': () => <Link href="/search/filters">Ouvrir les filtres</Link>,
  'search/filters': FiltersRoute,
};

const FACETS = {
  types: [
    { value: 'berline', count: 5 },
    { value: 'suv', count: 3 },
    { value: '4x4', count: 2 },
    { value: 'monospace', count: 1 },
    { value: 'van', count: 1 },
    { value: 'pickup', count: 1 },
    { value: 'camion', count: 0 },
  ],
  brands: [
    { value: 'Toyota', count: 6 },
    { value: 'Suzuki', count: 7 },
  ],
  transmissions: [
    { value: 'automatic', count: 9 },
    { value: 'manual', count: 4 },
  ],
  seats: [
    { value: '5', count: 10 },
    { value: '7', count: 3 },
  ],
  price_ranges: [
    { value: '0-20000', count: 4 },
    { value: '20000-40000', count: 6 },
    { value: '40000+', count: 3 },
  ],
};

/** 13 cars, 3 SUV; the facets of the API. */
function carsOfApi() {
  server.use(
    http.get(api('/vehicles/available'), ({ request }) => {
      const types = new URL(request.url).searchParams.getAll('types[]');
      const total = types.length === 0 ? 13 : types.includes('suv') ? 3 : 1;
      return ok(makeSearch({ items: [], total, facets: FACETS }));
    }),
  );
}

function countRequests(): URLSearchParams[] {
  return requestsTo(requests, 'GET', '/vehicles/available').map(
    (request) => request.url.searchParams,
  );
}

async function openSheet() {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/search' });
  await user.press(screen.getByText('Ouvrir les filtres'));
  await screen.findByRole('button', { name: 'Voir 13 voitures' });
  return { user, router };
}

beforeEach(() => {
  useSearchStore.setState({
    startDate: '2026-12-01T09:00:00.000Z',
    days: 2,
    place: { label: 'Cocody, Abidjan', area: 'Cocody', latitude: 5.3599, longitude: -3.9877 },
    filters: EMPTY_FILTERS,
    sort: null,
  });
  carsOfApi();
});

function ListThenSheet() {
  const list = useVehicleSearch(useSearchStore());
  return (
    <>
      {list.data ? <Text>{`${list.data.total} voitures`}</Text> : null}
      <Link href="/search/filters">Ouvrir les filtres</Link>
    </>
  );
}

describe('2. Find a car — FiltersSheetScreen', () => {
  it('shows the brands at once, from the list on screen, so the sheet does not jump (Shallmar, 5/12)', async () => {
    server.use(
      http.get(api('/vehicles/available'), async ({ request }) => {
        if (new URL(request.url).searchParams.get('limit') === '0') await delay('infinite');
        return ok(makeSearch({ items: [], total: 13, facets: FACETS }));
      }),
    );
    const user = userEvent.setup();
    await renderRoutes({ ...ROUTES, 'search/index': ListThenSheet }, { initialUrl: '/search' });
    await screen.findByText('13 voitures');

    await user.press(screen.getByText('Ouvrir les filtres'));

    expect(await screen.findByText('Quelle marque ?')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Voir 13 voitures' })).toBeOnTheScreen();
  });

  describe('shows the vehicle types of the API (Berline, SUV, 4x4, Monospace, Van, Pick-up, Camion)', () => {
    it('offers the seven types of the API', async () => {
      await openSheet();

      expect(Object.values(VEHICLE_TYPE_LABELS)).toEqual([
        'Berline',
        'SUV',
        '4x4',
        'Monospace',
        'Van',
        'Pick-up',
        'Camion',
      ]);
      for (const label of Object.values(VEHICLE_TYPE_LABELS)) {
        expect(screen.getByRole('button', { name: new RegExp(`^${label}`) })).toBeOnTheScreen();
      }
    });

    it('offers the gearbox, the seats and the price per day', async () => {
      await openSheet();

      for (const name of [
        /^Automatique/,
        /^Manuelle/,
        /^5/,
        /^7 places et \+/,
        /^Petit prix/,
        /^Moyen/,
        /^Confort/,
      ]) {
        expect(screen.getByRole('button', { name })).toBeOnTheScreen();
      }
    });
  });

  describe('never greys a choice (Shallmar, 2/12)', () => {
    it('keeps "Camion" pressable even when the API counts no car', async () => {
      await openSheet();

      expect(screen.getByRole('button', { name: /^Camion/ })).toBeEnabled();
      expect(screen.getByRole('button', { name: /^SUV/ })).toBeEnabled();
    });
  });

  describe('says "Voir N voitures" with the count of the API, right before the button is touched', () => {
    it('says the count of the API for the current choices', async () => {
      await openSheet();

      expect(screen.getByRole('button', { name: 'Voir 13 voitures' })).toBeEnabled();
      expect(countRequests().at(-1)?.get('limit')).toBe('0');
    });

    it('asks the API again for each choice and says its count', async () => {
      const { user } = await openSheet();

      await user.press(screen.getByRole('button', { name: /^SUV/ }));

      expect(await screen.findByRole('button', { name: 'Voir 3 voitures' })).toBeOnTheScreen();
      const params = countRequests().at(-1);
      expect(params?.get('limit')).toBe('0');
      expect(params?.getAll('types[]')).toEqual(['suv']);
      expect(params?.get('days')).toBe('2');
    });

    it('says "Voir 1 voiture" for one car', async () => {
      const { user } = await openSheet();

      await user.press(screen.getByRole('button', { name: /^4x4/ }));

      expect(await screen.findByRole('button', { name: 'Voir 1 voiture' })).toBeOnTheScreen();
    });

    it.each([
      [/^Petit prix/, null, '20000'],
      [/^Moyen/, '20000', '40000'],
      [/^Confort/, '40000', null],
    ])('sends the price range %s to the API', async (name, priceMin, priceMax) => {
      const { user } = await openSheet();

      await user.press(screen.getByRole('button', { name }));

      await screen.findByRole('button', { name: /^Voir \d+ voitures?$/ });
      const params = countRequests().at(-1);
      expect(params?.get('price_min')).toBe(priceMin);
      expect(params?.get('price_max')).toBe(priceMax);
    });

    it('sends the gearbox and the seats to the API', async () => {
      const { user } = await openSheet();

      await user.press(screen.getByRole('button', { name: /^Manuelle/ }));
      await user.press(screen.getByRole('button', { name: /^7 places et \+/ }));

      await screen.findByRole('button', { name: /^Voir \d+ voitures?$/ });
      const params = countRequests().at(-1);
      expect(params?.get('transmission')).toBe('manual');
      expect(params?.get('seats')).toBe('7');
    });
  });

  describe('changes the list only after validation', () => {
    it('applies the choices with "Voir N voitures"', async () => {
      const { user, router } = await openSheet();
      await user.press(screen.getByRole('button', { name: /^SUV/ }));

      await user.press(await screen.findByRole('button', { name: 'Voir 3 voitures' }));

      expect(await screen.findByText('Ouvrir les filtres')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search');
      expect(useSearchStore.getState().filters.types).toEqual(['suv']);
    });

    it('keeps the filters of the list when the sheet is closed', async () => {
      const { user } = await openSheet();
      await user.press(screen.getByRole('button', { name: /^SUV/ }));
      await screen.findByRole('button', { name: 'Voir 3 voitures' });

      await user.press(screen.getByRole('button', { name: 'Fermer' }));

      expect(await screen.findByText('Ouvrir les filtres')).toBeOnTheScreen();
      expect(useSearchStore.getState().filters).toEqual(EMPTY_FILTERS);
    });
  });
});
