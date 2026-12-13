import { act, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { http } from 'msw';
import { Linking } from 'react-native';

import HomeRoute from '@/app/(public)/index';
import type { UserRentalsResponseDto } from '@/api/generated/model';
import { seedNewAccountRentals } from '@/features/home/use-home-rentals';
import { formatAmount, formatSignedAmount } from '@/lib/format';
import { createTestQueryClient } from '@/test/render';
import { api, fail, ok } from '@/test/envelope';
import {
  makeOwnerRental,
  makePaidRenterRental,
  makeRenterRental,
  makeRentals,
} from '@/test/factories/rental';
import { makeLatestVehicle, makeSearch } from '@/test/factories/vehicle';
import { requestsTo, renderRoutes, setSignedIn, setSignedOut, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';
import { lines, rounds } from '@/screens/home/action-rounds';

type Permission = 'granted' | 'denied' | 'undetermined';

type LocationMock = {
  getForegroundPermissionsAsync: jest.Mock;
  requestForegroundPermissionsAsync: jest.Mock;
  getCurrentPositionAsync: jest.Mock;
  getLastKnownPositionAsync: jest.Mock;
};

const mockLocationState: { permission: Permission; answer: Permission } = {
  permission: 'undetermined',
  answer: 'denied',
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
      coords: { latitude: 5.3599, longitude: -3.9877, accuracy: 20 },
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

const Location = jest.requireMock<LocationMock>('expo-location');

const requests = trackRequests();

const HELP = "Besoin d'aide ? Écrire à GoO";

const HOME_ROUTES = {
  index: HomeRoute,
  phone: () => <Text>Votre numéro</Text>,
  'quiz/index': () => <Text>Code de la route</Text>,
  'search/when': () => <Text>Quel jour</Text>,
  'rentals/index': () => <Text>Mes locations</Text>,
  'location-intro': () => <Text>Position</Text>,
  'account/index': () => <Text>Mon compte</Text>,
  'cars/[id]': () => <Text>Fiche voiture</Text>,
};

const SWIFT = {
  id: 'vehicle-swift',
  brand: 'Suzuki',
  model: 'Swift',
  year: 2020,
  main_photo: 'https://cdn.goo.test/swift-front.jpg',
  area: 'Marcory',
};

const PRADO = {
  id: 'vehicle-prado',
  brand: 'Toyota',
  model: 'Prado',
  year: 2019,
  main_photo: 'https://cdn.goo.test/prado-front.jpg',
  area: 'Plateau',
};

function freeCars(total: number, area: string) {
  server.use(
    http.get(api('/vehicles/available'), () => ok(makeSearch({ items: [], total, area }))),
  );
}

function rentalsOfApi(rentals: UserRentalsResponseDto) {
  server.use(http.get(api('/rentals/me'), () => ok(rentals)));
}

function countRequests() {
  return requestsTo(requests, 'GET', '/vehicles/available');
}

beforeEach(() => {
  mockLocationState.permission = 'undetermined';
  mockLocationState.answer = 'denied';
  jest.clearAllMocks();
});

afterEach(() => {
  setSignedOut();
  jest.restoreAllMocks();
});

describe('1. Opening and visitor home — HomeScreen', () => {
  describe('without the location', () => {
    it('says "Des voitures à Abidjan" without the number of cars nor an error message (Shallmar, 2/12)', async () => {
      mockLocationState.permission = 'denied';
      freeCars(480, 'Plateau');

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Des voitures à Abidjan')).toBeOnTheScreen();
      await waitFor(() => expect(countRequests()).not.toHaveLength(0));
      expect(screen.queryByText('480')).not.toBeOnTheScreen();
      expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
      expect(
        screen.getByRole('button', { name: 'Voir les plus proches de moi' }),
      ).toBeOnTheScreen();
    });

    it('counts the free cars around the Abidjan centre: no point is sent to the API', async () => {
      mockLocationState.permission = 'denied';
      freeCars(480, 'Plateau');

      await renderRoutes(HOME_ROUTES);
      await waitFor(() => expect(countRequests()).not.toHaveLength(0));

      const [count] = countRequests();
      expect(count?.url.searchParams.get('limit')).toBe('0');
      expect(count?.url.searchParams.has('lat')).toBe(false);
      expect(count?.url.searchParams.has('lng')).toBe(false);
    });

    it('"Voir les plus proches de moi" asks for the location again, then shows the cars near the user', async () => {
      mockLocationState.permission = 'denied';
      mockLocationState.answer = 'granted';
      server.use(
        http.get(api('/vehicles/available'), ({ request }) => {
          const near = new URL(request.url).searchParams.has('lat');
          return ok(
            makeSearch({ items: [], total: near ? 124 : 480, area: near ? 'Cocody' : 'Plateau' }),
          );
        }),
      );
      const user = userEvent.setup();
      await renderRoutes(HOME_ROUTES);

      await user.press(await screen.findByRole('button', { name: 'Voir les plus proches de moi' }));

      expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled();
      expect(await screen.findByText('Des voitures près de vous')).toBeOnTheScreen();
      expect(await screen.findByText('Cocody')).toBeOnTheScreen();
      expect(screen.queryByText('124')).not.toBeOnTheScreen();
      expect(screen.getByText('Cocody')).toBeOnTheScreen();
    });
  });

  describe('with the location', () => {
    it('shows the area of the cars (50 km), never their number (Shallmar, 2/12)', async () => {
      mockLocationState.permission = 'granted';
      freeCars(124, 'Cocody');

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Des voitures près de vous')).toBeOnTheScreen();
      expect(await screen.findByText('Cocody')).toBeOnTheScreen();
      expect(screen.queryByText('124')).not.toBeOnTheScreen();
      expect(screen.getByText('Cocody')).toBeOnTheScreen();
      expect(
        screen.queryByRole('button', { name: 'Voir les plus proches de moi' }),
      ).not.toBeOnTheScreen();
    });

    it('asks the API for the count around the phone, the same point as the list (50 km radius)', async () => {
      mockLocationState.permission = 'granted';
      freeCars(124, 'Cocody');

      await renderRoutes(HOME_ROUTES);
      await screen.findByText('Cocody');

      const count = countRequests().find((request) => request.url.searchParams.has('lat'));
      expect(count?.url.searchParams.get('lat')).toBe('5.3599');
      expect(count?.url.searchParams.get('lng')).toBe('-3.9877');
      expect(count?.url.searchParams.get('limit')).toBe('0');
    });

    it('shows "Trouver une voiture" at once while the phone is still finding its position (Shallmar, 13/12)', async () => {
      mockLocationState.permission = 'granted';
      Location.getCurrentPositionAsync.mockImplementationOnce(() => new Promise(() => undefined));
      Location.getLastKnownPositionAsync.mockResolvedValueOnce(null);

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByRole('button', { name: 'Trouver une voiture' })).toBeOnTheScreen();
      expect(screen.getByText('Des voitures près de vous')).toBeOnTheScreen();
      expect(
        screen.queryByRole('button', { name: 'Voir les plus proches de moi' }),
      ).not.toBeOnTheScreen();
    });

    it('starts from the last known position of the phone, without waiting for a new one', async () => {
      mockLocationState.permission = 'granted';
      freeCars(124, 'Cocody');
      Location.getCurrentPositionAsync.mockImplementationOnce(() => new Promise(() => undefined));

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Cocody')).toBeOnTheScreen();
      const count = countRequests().find((request) => request.url.searchParams.has('lat'));
      expect(count?.url.searchParams.get('lat')).toBe('5.3599');
    });

    it('"Trouver une voiture" opens the choice of the day', async () => {
      mockLocationState.permission = 'granted';
      const user = userEvent.setup();
      const router = await renderRoutes(HOME_ROUTES);

      await user.press(await screen.findByRole('button', { name: 'Trouver une voiture' }));

      expect(await screen.findByText('Quel jour')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search/when');
    });
  });

  describe('for a visitor, shows the rounds Se connecter and Code de la route', () => {
    it('shows Se connecter and Code de la route, no "Aide" round (Shallmar, 6/12)', async () => {
      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Code de la route' })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Aide' })).not.toBeOnTheScreen();
    });

    it('offers "Besoin d\'aide ? Écrire à GoO" at the bottom instead', async () => {
      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByRole('button', { name: HELP })).toBeOnTheScreen();
    });

    it('never shows a visitor a button that needs an account', async () => {
      await renderRoutes(HOME_ROUTES);
      await screen.findByRole('button', { name: 'Se connecter' });

      for (const name of [/Mettre ma voiture/, /^Locations/, /Mes voitures/, /Mes gains/]) {
        expect(screen.queryByRole('button', { name })).not.toBeOnTheScreen();
      }
    });

    it('never asks the API for the rentals of a visitor', async () => {
      await renderRoutes(HOME_ROUTES);
      await screen.findByRole('button', { name: 'Se connecter' });

      expect(requestsTo(requests, 'GET', '/rentals/me')).toEqual([]);
    });

    it('"Se connecter" opens "Votre numéro"', async () => {
      const user = userEvent.setup();
      const router = await renderRoutes(HOME_ROUTES);

      await user.press(await screen.findByRole('button', { name: 'Se connecter' }));

      expect(await screen.findByText('Votre numéro')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/phone');
    });

    it('"Code de la route" opens the game', async () => {
      const user = userEvent.setup();
      const router = await renderRoutes(HOME_ROUTES);

      await user.press(await screen.findByRole('button', { name: 'Code de la route' }));

      expect(router.getPathname()).toBe('/quiz');
    });
  });

  describe('"Écrire à GoO" opens WhatsApp, or the browser when WhatsApp is not installed', () => {
    it('opens WhatsApp when it is installed', async () => {
      jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
      const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      const user = userEvent.setup();
      await renderRoutes(HOME_ROUTES);

      await user.press(await screen.findByRole('button', { name: HELP }));

      expect(openURL).toHaveBeenCalledTimes(1);
      expect(openURL.mock.calls[0]?.[0]).toBe('whatsapp://send?phone=2250715367084');
    });

    it('opens the browser on wa.me when WhatsApp is not installed', async () => {
      jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(false);
      const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      const user = userEvent.setup();
      await renderRoutes(HOME_ROUTES);

      await user.press(await screen.findByRole('button', { name: HELP }));

      expect(openURL).toHaveBeenCalledTimes(1);
      expect(openURL.mock.calls[0]?.[0]).toBe('https://wa.me/2250715367084');
    });
  });

  describe('signed in, the banner shows the most urgent thing', () => {
    beforeEach(() => {
      setSignedIn();
      mockLocationState.permission = 'granted';
    });

    it('shows the keys to hand over today before everything else', async () => {
      const keys = makeOwnerRental({ id: 'owner-keys', status: 'paid' });
      rentalsOfApi(
        makeRentals({
          as_owner: [keys, makeOwnerRental({ id: 'owner-request', status: 'pending' })],
          as_renter: [makeRenterRental({ id: 'renter-to-pay', status: 'approved' })],
          summary: {
            to_pay: { count: 1, total: 25000 },
            to_answer: { count: 1, owner_amount_total: 63750 },
            keys_today: [{ id: keys.id, start_date: keys.start_date, vehicle: keys.vehicle }],
          },
        }),
      );

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText("Remise des clés aujourd'hui")).toBeOnTheScreen();
      expect(screen.getByText('Koffi')).toBeOnTheScreen();
      expect(screen.queryByText(/a dit oui · à payer/)).not.toBeOnTheScreen();
      expect(screen.queryByText('Des voitures près de vous')).not.toBeOnTheScreen();
    });

    it('shows the requests to answer with the most the owner gets, from the API', async () => {
      rentalsOfApi(
        makeRentals({
          as_owner: [makeOwnerRental({ status: 'pending' })],
          summary: {
            to_pay: { count: 0, total: 0 },
            to_answer: { count: 1, owner_amount_total: 63750 },
            keys_today: [],
          },
        }),
      );

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Demande de location')).toBeOnTheScreen();
      expect(screen.getByText(`Jusqu'à ${formatAmount(63750)} pour vous`)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Répondre' })).toBeOnTheScreen();
    });

    it('shows the rental to pay with its amount from the API', async () => {
      rentalsOfApi(
        makeRentals({
          as_renter: [makeRenterRental({ status: 'approved', total_price: 25000 })],
          summary: {
            to_pay: { count: 1, total: 25000 },
            to_answer: { count: 0, owner_amount_total: 0 },
            keys_today: [],
          },
        }),
      );

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Kouassi a dit oui · à payer')).toBeOnTheScreen();
      expect(screen.getAllByText(formatAmount(25000)).length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: 'Payer' })).toBeOnTheScreen();
    });

    it('shows the paid rental with "Montrer mon code"', async () => {
      rentalsOfApi(makeRentals({ as_renter: [makePaidRenterRental()] }));

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Prochaine location')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Montrer mon code' })).toBeOnTheScreen();
    });

    it('shows the rental in progress with "J\'ai rendu la voiture"', async () => {
      rentalsOfApi(makeRentals({ as_renter: [makePaidRenterRental({ status: 'in_progress' })] }));

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Bonne route · à rendre')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: "J'ai rendu la voiture" })).toBeOnTheScreen();
    });

    it('shows the request sent, waiting for the owner', async () => {
      rentalsOfApi(makeRentals({ as_renter: [makeRenterRental({ status: 'pending' })] }));

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Demande envoyée')).toBeOnTheScreen();
      expect(screen.getByText('En attente de réponse du propriétaire')).toBeOnTheScreen();
    });

    it('shows the free cars when there is nothing to do', async () => {
      freeCars(124, 'Cocody');
      rentalsOfApi(makeRentals());

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Des voitures près de vous')).toBeOnTheScreen();
      expect(await screen.findByText('Cocody')).toBeOnTheScreen();
      expect(screen.queryByText('124')).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Trouver une voiture' })).toBeOnTheScreen();
    });

    it('shows "Trouver une voiture" at once after a sign up, while the rentals are asked again (Shallmar, 13/12)', async () => {
      server.use(http.get(api('/rentals/me'), () => new Promise<Response>(() => undefined)));
      const queryClient = createTestQueryClient();
      seedNewAccountRentals(queryClient);

      await renderRoutes(HOME_ROUTES, { queryClient });

      expect(await screen.findByRole('button', { name: 'Trouver une voiture' })).toBeOnTheScreen();
    });
  });

  describe('signed in, the round with the first letter opens « Mon compte »', () => {
    it('opens « Mon compte »', async () => {
      setSignedIn();
      const user = userEvent.setup();
      const router = await renderRoutes(HOME_ROUTES);

      await user.press(await screen.findByRole('button', { name: 'Mon compte' }));

      expect(await screen.findByText('Mon compte')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/account');
    });

    it('is not shown to a visitor', async () => {
      await renderRoutes(HOME_ROUTES);
      await screen.findByRole('button', { name: 'Se connecter' });

      expect(screen.queryByRole('button', { name: 'Mon compte' })).not.toBeOnTheScreen();
    });
  });

  describe('shows "+ 2 autres locations · Voir" when there are other rentals', () => {
    beforeEach(() => {
      setSignedIn();
      mockLocationState.permission = 'granted';
    });

    it('counts the other rentals and opens them with "Voir"', async () => {
      rentalsOfApi(
        makeRentals({
          as_renter: [
            makeRenterRental({ id: 'renter-to-pay', status: 'approved' }),
            makePaidRenterRental({ id: 'renter-paid', vehicle: SWIFT }),
            makeRenterRental({ id: 'renter-request', status: 'pending', vehicle: PRADO }),
          ],
          summary: {
            to_pay: { count: 1, total: 25000 },
            to_answer: { count: 0, owner_amount_total: 0 },
            keys_today: [],
          },
        }),
      );
      const user = userEvent.setup();
      const router = await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('+ 2 autres locations')).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: /\+ 2 autres locations/ }));

      expect(await screen.findByText('Mes locations')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/rentals');
    });

    it('names each other rental with its state under the count, as in the prototype', async () => {
      rentalsOfApi(
        makeRentals({
          as_renter: [
            makeRenterRental({ id: 'renter-to-pay', status: 'approved' }),
            makePaidRenterRental({ id: 'renter-paid', vehicle: SWIFT }),
            makeRenterRental({ id: 'renter-request', status: 'pending', vehicle: PRADO }),
          ],
        }),
      );

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('Swift · payée, Prado · en attente')).toBeOnTheScreen();
    });

    it('says "+ 1 autre location" for one other rental', async () => {
      rentalsOfApi(
        makeRentals({
          as_renter: [
            makePaidRenterRental({ id: 'renter-paid' }),
            makeRenterRental({ id: 'renter-request', status: 'pending', vehicle: SWIFT }),
          ],
        }),
      );

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText('+ 1 autre location')).toBeOnTheScreen();
    });

    it('shows no "autres locations" line with a single rental', async () => {
      rentalsOfApi(makeRentals({ as_renter: [makePaidRenterRental()] }));

      await renderRoutes(HOME_ROUTES);

      await screen.findByText('Prochaine location');
      expect(screen.queryByText(/autres? locations?$/)).not.toBeOnTheScreen();
    });
  });

  describe('the Locations round shows to pay + to answer, from the API (F5, D-021)', () => {
    it('shows the count of the API summary on the Locations round', async () => {
      setSignedIn();
      rentalsOfApi(
        makeRentals({
          as_renter: [makeRenterRental({ status: 'approved' })],
          as_owner: [
            makeOwnerRental({ id: 'owner-request-1', status: 'pending' }),
            makeOwnerRental({ id: 'owner-request-2', status: 'pending' }),
          ],
          summary: {
            to_pay: { count: 1, total: 25000 },
            to_answer: { count: 2, owner_amount_total: 127500 },
            keys_today: [],
          },
        }),
      );

      await renderRoutes(HOME_ROUTES);

      const round = await screen.findByRole('button', { name: /^Locations/ });
      expect(round).toHaveTextContent(/3/);
    });
  });

  describe('groups the rentals into "À faire", "À venir" and "Terminées"', () => {
    beforeEach(() => {
      setSignedIn();
      mockLocationState.permission = 'granted';
    });

    it('shows the three groups in this order', async () => {
      rentalsOfApi(
        makeRentals({
          as_renter: [
            makeRenterRental({ id: 'renter-to-pay', status: 'approved' }),
            makePaidRenterRental({ id: 'renter-paid', vehicle: SWIFT }),
            makeRenterRental({ id: 'renter-done', status: 'completed', vehicle: PRADO }),
          ],
          summary: {
            to_pay: { count: 1, total: 25000 },
            to_answer: { count: 0, owner_amount_total: 0 },
            keys_today: [],
          },
        }),
      );

      await renderRoutes(HOME_ROUTES);

      const toDo = await screen.findByRole('header', { name: 'À faire' });
      const upcoming = screen.getByRole('header', { name: 'À venir' });
      const done = screen.getByRole('header', { name: 'Terminées' });
      const headers = screen.getAllByRole('header');
      expect(headers.indexOf(toDo)).toBeLessThan(headers.indexOf(upcoming));
      expect(headers.indexOf(upcoming)).toBeLessThan(headers.indexOf(done));
    });

    it('shows each rental with its sentence, its state and the amount of the API', async () => {
      rentalsOfApi(
        makeRentals({
          as_renter: [
            makeRenterRental({ id: 'renter-to-pay', status: 'approved', total_price: 25000 }),
            makePaidRenterRental({ id: 'renter-paid', vehicle: SWIFT, total_price: 36000 }),
          ],
          as_owner: [
            makeOwnerRental({
              id: 'owner-paid',
              status: 'paid',
              vehicle: PRADO,
              owner_amount: 63750,
            }),
          ],
          summary: {
            to_pay: { count: 1, total: 25000 },
            to_answer: { count: 0, owner_amount_total: 0 },
            keys_today: [],
          },
        }),
      );

      await renderRoutes(HOME_ROUTES);

      const toPay = await screen.findByRole('button', { name: /Vous louez la Toyota Corolla/ });
      expect(within(toPay).getByText('À payer')).toHaveStyle({ color: '#B3261E' });
      expect(within(toPay).getByText(formatSignedAmount(-25000))).toBeOnTheScreen();

      const paid = screen.getByRole('button', { name: /Vous louez la Suzuki Swift/ });
      expect(within(paid).getByText(/^Payée/)).toHaveStyle({ color: '#0A6B26' });
      expect(within(paid).getByText(formatSignedAmount(-36000))).toBeOnTheScreen();

      const rented = screen.getByRole('button', { name: /Koffi loue votre Prado/ });
      // Prototype: what comes in is green, what goes out stays black.
      expect(within(rented).getByText(formatSignedAmount(63750))).toHaveStyle({ color: '#0A6B26' });
      expect(within(toPay).getByText(formatSignedAmount(-25000))).toHaveStyle({ color: '#14110D' });
    });

    it('shows the requests to answer in "À faire"', async () => {
      rentalsOfApi(
        makeRentals({
          as_owner: [makeOwnerRental({ id: 'owner-request', status: 'pending' })],
          summary: {
            to_pay: { count: 0, total: 0 },
            to_answer: { count: 1, owner_amount_total: 63750 },
            keys_today: [],
          },
        }),
      );

      await renderRoutes(HOME_ROUTES);

      const request = await screen.findByRole('button', { name: /1 demande pour votre Corolla/ });
      expect(within(request).getByText('À répondre')).toHaveStyle({ color: '#B3261E' });
    });

    it('shows no "Aide" round nor help line: help is in Mon compte (Shallmar, 6/12)', async () => {
      rentalsOfApi(makeRentals());

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByRole('button', { name: /^Locations/ })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Aide' })).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: HELP })).not.toBeOnTheScreen();
    });

    it('says "Vos locations s\'afficheront ici." without any rental', async () => {
      rentalsOfApi(makeRentals());

      await renderRoutes(HOME_ROUTES);

      expect(await screen.findByText("Vos locations s'afficheront ici.")).toBeOnTheScreen();
      expect(screen.queryByRole('header', { name: 'À faire' })).not.toBeOnTheScreen();
    });
  });
});

describe('« Nouvelles voitures »: the 5 latest cars of GoO (Shallmar, 6/12, variante A)', () => {
  afterEach(() => setSignedOut());

  function latest(cars: ReturnType<typeof makeLatestVehicle>[]) {
    server.use(http.get(api('/vehicles/latest'), () => ok(cars)));
  }

  const CARS = [
    makeLatestVehicle({
      id: 'v1',
      brand: 'Toyota',
      model: 'Corolla',
      area: 'Cocody',
      daily_price: 25000,
    }),
    makeLatestVehicle({
      id: 'v2',
      brand: 'Hyundai',
      model: 'Tucson',
      area: 'Marcory',
      daily_price: 35000,
    }),
    makeLatestVehicle({
      id: 'v3',
      brand: 'Kia',
      model: 'Picanto',
      area: 'Yopougon',
      daily_price: 15000,
    }),
    makeLatestVehicle({
      id: 'v4',
      brand: 'Toyota',
      model: 'Prado',
      area: 'Plateau',
      daily_price: 60000,
    }),
    makeLatestVehicle({
      id: 'v5',
      brand: 'Suzuki',
      model: 'Swift',
      area: 'Riviera',
      daily_price: 20000,
    }),
  ];

  it('shows the 5 cars to a visitor: name, area and price per day', async () => {
    latest(CARS);

    await renderRoutes(HOME_ROUTES);

    expect(await screen.findByRole('header', { name: 'Nouvelles voitures' })).toBeOnTheScreen();
    expect(requestsTo(requests, 'GET', '/vehicles/latest')).not.toHaveLength(0);
    const corolla = screen.getByRole('button', { name: /Toyota Corolla/ });
    expect(within(corolla).getByText('Cocody')).toBeOnTheScreen();
    expect(within(corolla).getByText(`${formatAmount(25000)} / jour`)).toBeOnTheScreen();
    for (const name of [/Hyundai Tucson/, /Kia Picanto/, /Toyota Prado/, /Suzuki Swift/]) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }
  });

  it('shows them to a signed-in user too', async () => {
    setSignedIn();
    rentalsOfApi(makeRentals());
    latest(CARS);

    await renderRoutes(HOME_ROUTES);

    expect(await screen.findByRole('header', { name: 'Nouvelles voitures' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Suzuki Swift/ })).toBeOnTheScreen();
  });

  it('asks again when the visitor signs in, so their own cars go away', async () => {
    latest(CARS);
    rentalsOfApi(makeRentals());
    await renderRoutes(HOME_ROUTES);
    await screen.findByRole('header', { name: 'Nouvelles voitures' });
    expect(requestsTo(requests, 'GET', '/vehicles/latest')).toHaveLength(1);

    await act(async () => {
      setSignedIn();
    });

    await waitFor(() => expect(requestsTo(requests, 'GET', '/vehicles/latest')).toHaveLength(2));
  });

  it('shows 5 cars at most', async () => {
    latest([...CARS, makeLatestVehicle({ id: 'v6', brand: 'Renault', model: 'Duster' })]);

    await renderRoutes(HOME_ROUTES);

    await screen.findByRole('header', { name: 'Nouvelles voitures' });
    expect(screen.queryByRole('button', { name: /Renault Duster/ })).not.toBeOnTheScreen();
  });

  it('shows the price with driver when the car has no price without driver', async () => {
    latest([makeLatestVehicle({ id: 'v1', daily_price: null, daily_price_driver: 45000 })]);

    await renderRoutes(HOME_ROUTES);

    const car = await screen.findByRole('button', { name: /Toyota Corolla/ });
    expect(within(car).getByText(`${formatAmount(45000)} / jour`)).toBeOnTheScreen();
  });

  it('touching a car opens its page', async () => {
    latest(CARS);
    const user = userEvent.setup();
    const router = await renderRoutes(HOME_ROUTES);

    await user.press(await screen.findByRole('button', { name: /Hyundai Tucson/ }));

    expect(await screen.findByText('Fiche voiture')).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/cars/v2');
  });

  it('"Tout voir" opens the choice of the day, as "Trouver une voiture"', async () => {
    latest(CARS);
    const user = userEvent.setup();
    const router = await renderRoutes(HOME_ROUTES);

    await user.press(await screen.findByRole('button', { name: 'Tout voir' }));

    expect(router.getPathname()).toBe('/search/when');
  });

  it('shows nothing when GoO has no car yet', async () => {
    latest([]);

    await renderRoutes(HOME_ROUTES);

    await screen.findByRole('button', { name: 'Se connecter' });
    await waitFor(() =>
      expect(requestsTo(requests, 'GET', '/vehicles/latest')).not.toHaveLength(0),
    );
    expect(screen.queryByRole('header', { name: 'Nouvelles voitures' })).not.toBeOnTheScreen();
  });

  it('shows no error when the cars cannot be loaded: the rest of the home stays', async () => {
    server.use(http.get(api('/vehicles/latest'), () => fail(500, 'Erreur')));

    await renderRoutes(HOME_ROUTES);

    await screen.findByRole('button', { name: 'Se connecter' });
    await waitFor(() =>
      expect(requestsTo(requests, 'GET', '/vehicles/latest')).not.toHaveLength(0),
    );
    expect(screen.queryByRole('header', { name: 'Nouvelles voitures' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });
});

describe('the rounds of the home screen, 4 per line as in the prototype', () => {
  it('puts 6 rounds on 4 + 2', () => {
    expect(lines([1, 2, 3, 4, 5, 6]).map((line) => line.length)).toEqual([4, 2]);
  });

  it('shows a renter « Locations » before « Mes voitures », an owner the other way round', () => {
    const labels = (hasVehicles: boolean) =>
      rounds({ isSignedIn: true, rentalsCount: 0, showRent: true, hasVehicles }).map(
        (round) => round.label,
      );

    expect(labels(false)).toEqual(['Louer', 'Locations', 'Mes voitures', 'Code de la route']);
    expect(labels(true)).toEqual([
      'Louer',
      'Mes voitures',
      'Locations',
      'Mes gains',
      'Code de la route',
    ]);
  });

  it('keeps 4 rounds or fewer on one line', () => {
    expect(lines([1, 2, 3, 4]).map((line) => line.length)).toEqual([4]);
    expect(lines([1, 2, 3]).map((line) => line.length)).toEqual([3]);
  });
});
