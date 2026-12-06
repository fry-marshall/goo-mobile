import { screen, userEvent } from '@testing-library/react-native';
import { delay, http } from 'msw';

import CarRoute from '@/app/(public)/cars/[id]';
import WhenRoute from '@/app/(public)/search/when';
import type { VehicleOfferDto } from '@/api/generated/model';
import { EMPTY_FILTERS, useSearchStore } from '@/features/search/search-store';
import { formatAmount } from '@/lib/format';
import { api, ok } from '@/test/envelope';
import { makeUser } from '@/test/factories/user';
import { makeMyVehicle, makeVehicleDetail } from '@/test/factories/vehicle';
import { useToastStore } from '@/components/toast';
import { requestsTo, renderRoutes, setSignedIn, setSignedOut, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const requests = trackRequests();

const ROUTES = {
  'cars/[id]': CarRoute,
  'search/when': WhenRoute,
  phone: () => <Text>Votre numéro</Text>,
  'request/identity': () => <Text>Votre demande</Text>,
  index: () => <Text>Accueil</Text>,
};

const SELF_CITY: VehicleOfferDto = {
  with_driver: false,
  is_outside_city: false,
  daily_price: 25000,
  total_price: 50000,
};
const SELF_OUTSIDE: VehicleOfferDto = {
  with_driver: false,
  is_outside_city: true,
  daily_price: 30000,
  total_price: 60000,
};
const DRIVER_CITY: VehicleOfferDto = {
  with_driver: true,
  is_outside_city: false,
  daily_price: 35000,
  total_price: 70000,
};

const CHOICE = /^(button|radio)$/;

function offersOfApi(offers: VehicleOfferDto[]) {
  server.use(
    // Before /vehicles/:id, which would answer /vehicles/me too: the person owns no car.
    http.get(api('/vehicles/me'), () => ok([])),
    http.get(api('/vehicles/:id'), () => ok(makeVehicleDetail({ offers }))),
  );
}

async function openCar() {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/cars/vehicle-corolla' });
  await screen.findByRole('button', { name: /^Demander/ });
  return { user, router };
}

beforeEach(() => {
  useSearchStore.setState({
    startDate: '2026-12-01T09:00:00.000Z',
    days: 2,
    place: null,
    filters: EMPTY_FILTERS,
    sort: null,
  });
});

afterEach(() => {
  setSignedOut();
});

describe('2. Find a car — CarScreen', () => {
  describe('shows the photos, the year, the gearbox, the seats and the price per day (Shallmar, 2/12)', () => {
    it('shows the 4 photos, swiped sideways, with « 1 / 4 »', async () => {
      offersOfApi([SELF_CITY]);
      await openCar();

      expect(screen.getAllByLabelText(/^Photo \d sur 4$/)).toHaveLength(4);
      expect(screen.getByText('1 / 4')).toBeOnTheScreen();
    });

    it('shows Année 2018, Boîte Automatique, Places 5, Type Berline', async () => {
      offersOfApi([SELF_CITY]);
      await openCar();

      for (const text of ['Année', '2018', 'Boîte', 'Automatique', 'Places', '5', 'Berline']) {
        expect(screen.getByText(text)).toBeOnTheScreen();
      }
    });

    it('shows the price per day of the chosen offer', async () => {
      offersOfApi([SELF_CITY]);
      await openCar();

      expect(screen.getByText(`${formatAmount(25000)} / jour`)).toBeOnTheScreen();
    });
  });

  describe('shows "Qui conduit ?" only when the car has both offers', () => {
    it('asks "Qui conduit ?" with the daily price of each offer', async () => {
      offersOfApi([SELF_CITY, SELF_OUTSIDE, DRIVER_CITY]);
      await openCar();

      expect(screen.getByText('Qui conduit ?')).toBeOnTheScreen();
      expect(screen.getByRole(CHOICE, { name: /Je conduis/ })).toHaveTextContent(
        new RegExp(formatAmount(25000).replace(/\s/g, ' ')),
      );
      expect(screen.getByRole(CHOICE, { name: /Avec chauffeur/ })).toHaveTextContent(
        new RegExp(formatAmount(35000).replace(/\s/g, ' ')),
      );
    });

    it('does not ask "Qui conduit ?" for a car without a driver offer', async () => {
      offersOfApi([SELF_CITY, SELF_OUTSIDE]);
      await openCar();

      expect(screen.queryByText('Qui conduit ?')).not.toBeOnTheScreen();
    });

    it('does not ask "Qui conduit ?" for a car with a driver only, and asks its price', async () => {
      offersOfApi([DRIVER_CITY]);
      await openCar();

      expect(screen.queryByText('Qui conduit ?')).not.toBeOnTheScreen();
      expect(
        screen.getByRole('button', { name: `Demander pour ${formatAmount(70000)}` }),
      ).toBeOnTheScreen();
    });
  });

  describe('shows "Vous sortez de la ville ?" only when a price outside the city exists', () => {
    it('asks "Vous sortez de la ville ?" when the owner set a price outside the city', async () => {
      offersOfApi([SELF_CITY, SELF_OUTSIDE]);
      await openCar();

      expect(screen.getByText('Vous sortez de la ville ?')).toBeOnTheScreen();
      expect(screen.getByRole(CHOICE, { name: /^Non/ })).toBeOnTheScreen();
      expect(screen.getByRole(CHOICE, { name: /^Oui/ })).toBeOnTheScreen();
    });

    it('does not ask it without a price outside the city', async () => {
      offersOfApi([SELF_CITY, DRIVER_CITY]);
      await openCar();

      expect(screen.queryByText('Vous sortez de la ville ?')).not.toBeOnTheScreen();
    });
  });

  describe('labels the button "Demander pour X F" with the API amount of the chosen offer', () => {
    it('asks the API for the prices of the chosen days', async () => {
      offersOfApi([SELF_CITY]);
      await openCar();

      const [page] = requestsTo(requests, 'GET', '/vehicles/vehicle-corolla');
      expect(page?.url.searchParams.get('start_date')).toBe('2026-12-01T09:00:00.000Z');
      expect(page?.url.searchParams.get('days')).toBe('2');
    });

    it('chooses nothing for the person: "Demander" stays grey until they say who drives (Shallmar, 2/12)', async () => {
      offersOfApi([SELF_CITY, SELF_OUTSIDE, DRIVER_CITY]);
      const { user } = await openCar();

      expect(screen.getByRole(CHOICE, { name: /Je conduis/ })).not.toBeChecked();
      expect(screen.getByRole(CHOICE, { name: /Avec chauffeur/ })).not.toBeChecked();
      expect(screen.getByRole('button', { name: 'Demander' })).toBeDisabled();
      expect(screen.getByText('Choisissez qui conduit')).toBeOnTheScreen();
      expect(screen.queryByText('Vous sortez de la ville ?')).not.toBeOnTheScreen();
      expect(screen.queryByText(/Rien à payer maintenant/)).not.toBeOnTheScreen();

      await user.press(screen.getByRole(CHOICE, { name: /Je conduis/ }));
      expect(screen.getByRole(CHOICE, { name: /^Non/ })).not.toBeChecked();
      expect(screen.getByRole('button', { name: 'Demander' })).toBeDisabled();

      await user.press(screen.getByRole(CHOICE, { name: /^Non/ }));
      expect(
        screen.getByRole('button', { name: `Demander pour ${formatAmount(50000)}` }),
      ).toBeEnabled();
    });

    it('follows "Avec chauffeur" with the total of that offer', async () => {
      offersOfApi([SELF_CITY, SELF_OUTSIDE, DRIVER_CITY]);
      const { user } = await openCar();

      await user.press(screen.getByRole(CHOICE, { name: /Avec chauffeur/ }));

      expect(
        await screen.findByRole('button', { name: `Demander pour ${formatAmount(70000)}` }),
      ).toBeOnTheScreen();
    });

    it('follows "Oui" outside Abidjan with the total of that offer', async () => {
      offersOfApi([SELF_CITY, SELF_OUTSIDE, DRIVER_CITY]);
      const { user } = await openCar();

      await user.press(screen.getByRole(CHOICE, { name: /Je conduis/ }));
      await user.press(screen.getByRole(CHOICE, { name: /^Oui/ }));

      expect(
        await screen.findByRole('button', { name: `Demander pour ${formatAmount(60000)}` }),
      ).toBeOnTheScreen();
    });
  });

  describe('sends the chosen offer with the request', () => {
    it('opens the request with the car, the days and the offer once signed in', async () => {
      setSignedIn();
      offersOfApi([SELF_CITY, SELF_OUTSIDE, DRIVER_CITY]);
      const { user, router } = await openCar();
      await user.press(screen.getByRole(CHOICE, { name: /Avec chauffeur/ }));

      await user.press(
        await screen.findByRole('button', { name: `Demander pour ${formatAmount(70000)}` }),
      );

      expect(await screen.findByText('Votre demande')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/request/identity');
      expect(router.getSearchParams()).toEqual(
        expect.objectContaining({
          vehicleId: 'vehicle-corolla',
          startDate: '2026-12-01T09:00:00.000Z',
          days: '2',
          withDriver: 'true',
          outsideCity: 'false',
        }),
      );
    });

    it('sends the request from the car page when no document is missing, then says "Demande envoyée"', async () => {
      setSignedIn();
      server.use(http.get(api('/users/me'), () => ok(makeUser({ identity_status: 'sent' }))));
      offersOfApi([SELF_CITY]);
      const { user, router } = await openCar();

      await user.press(
        screen.getByRole('button', { name: `Demander pour ${formatAmount(50000)}` }),
      );

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/');
      expect(requestsTo(requests, 'POST', '/rentals')).toHaveLength(1);
      expect(useToastStore.getState().message).toBe('Demande envoyée');
    });

    it('asks a visitor to sign in, then comes back to the car page', async () => {
      offersOfApi([SELF_CITY]);
      const { user, router } = await openCar();

      await user.press(
        screen.getByRole('button', { name: `Demander pour ${formatAmount(50000)}` }),
      );

      expect(await screen.findByText('Votre numéro')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/phone');
      expect(router.getSearchParams()).toEqual(
        expect.objectContaining({ returnTo: '/cars/vehicle-corolla' }),
      );
    });
  });

  it('says when the car cannot leave Abidjan', async () => {
    offersOfApi([SELF_CITY]);
    await openCar();

    expect(screen.getByText('Pas de sortie de la ville')).toBeOnTheScreen();
    expect(screen.queryByText('Vous sortez de la ville ?')).not.toBeOnTheScreen();
  });

  describe('never lets the owner rent their own car (Shallmar, 5/12)', () => {
    it('says it is their car and offers to see it instead of « Demander »', async () => {
      offersOfApi([SELF_CITY]);
      server.use(
        http.get(api('/vehicles/me'), () => ok([makeMyVehicle({ id: 'vehicle-corolla' })])),
      );
      setSignedIn();
      const user = userEvent.setup();
      const router = await renderRoutes(
        { ...ROUTES, 'vehicles/[id]': () => <Text>Ma voiture</Text> },
        { initialUrl: '/cars/vehicle-corolla' },
      );

      expect(await screen.findByText(/C'est votre voiture/)).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /^Demander/ })).not.toBeOnTheScreen();
      // No days nor « Qui conduit ? » to choose on your own car (Shallmar, 5/12).
      expect(screen.queryByRole('button', { name: 'Choisir les jours' })).not.toBeOnTheScreen();
      expect(screen.queryByText('Qui conduit ?')).not.toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: 'Voir ma voiture' }));
      expect(router).toHavePathname('/vehicles/vehicle-corolla');
    });

    it('never shows « Demander » first, even before « Mes voitures » answers (Shallmar, 6/12)', async () => {
      server.use(
        // « Mes voitures » is slow: the page of the car already says it is theirs.
        http.get(api('/vehicles/me'), async () => {
          await delay('infinite');
          return ok([]);
        }),
        http.get(api('/vehicles/:id'), () =>
          ok(makeVehicleDetail({ offers: [SELF_CITY], listing_state: 'online' })),
        ),
      );
      setSignedIn();
      await renderRoutes(ROUTES, { initialUrl: '/cars/vehicle-corolla' });

      expect(await screen.findByText(/C'est votre voiture/)).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /^Demander/ })).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Choisir les jours' })).not.toBeOnTheScreen();
    });

    it('lets them rent a car of someone else', async () => {
      offersOfApi([SELF_CITY]);
      server.use(http.get(api('/vehicles/me'), () => ok([makeMyVehicle({ id: 'vehicle-other' })])));
      setSignedIn();
      await openCar();

      expect(screen.queryByText(/C'est votre voiture/)).not.toBeOnTheScreen();
    });
  });

  it('names the button "Changer les dates"', async () => {
    offersOfApi([SELF_CITY]);
    await openCar();

    expect(screen.getByRole('button', { name: 'Changer les dates' })).toBeOnTheScreen();
  });

  describe('opens the days sheet over the page with "Changer"; the page changes only after validation', () => {
    it('opens the days of this car with "Changer"', async () => {
      offersOfApi([SELF_CITY]);
      const { user, router } = await openCar();

      await user.press(screen.getByRole('button', { name: /Changer/ }));

      expect(
        await screen.findByRole('header', { name: 'Vous prenez la voiture quel jour ?' }),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search/when');
      expect(router.getSearchParams()).toEqual(
        expect.objectContaining({ vehicleId: 'vehicle-corolla' }),
      );
    });

    it('keeps the days of the page when the sheet is closed', async () => {
      offersOfApi([SELF_CITY]);
      const { user } = await openCar();
      await user.press(screen.getByRole('button', { name: /Changer/ }));
      await screen.findByRole('header', { name: 'Vous prenez la voiture quel jour ?' });

      await user.press(screen.getByRole('button', { name: 'Fermer' }));

      expect(
        await screen.findByRole('button', { name: `Demander pour ${formatAmount(50000)}` }),
      ).toBeOnTheScreen();
      expect(
        requestsTo(requests, 'GET', '/vehicles/vehicle-corolla')
          .filter((request) => request.url.searchParams.has('days'))
          .every((request) => request.url.searchParams.get('days') === '2'),
      ).toBe(true);
    });
  });
});
