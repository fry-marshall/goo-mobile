import { screen, userEvent } from '@testing-library/react-native';
import { http } from 'msw';

import VehiclesRoute from '@/app/(private)/vehicles/index';
import type {
  VehicleMyListItemResponseDto,
  VehicleMyListItemResponseDtoListingState,
} from '@/api/generated/model';
import { formatAmount } from '@/lib/format';
import { api, ok } from '@/test/envelope';
import { makeMyVehicle } from '@/test/factories/vehicle';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const ROUTES = {
  'vehicles/index': VehiclesRoute,
  'vehicles/[id]/index': () => <Text>Fiche voiture</Text>,
  'vehicles/new/car': () => <Text>Quelle voiture ?</Text>,
};

function literal(text: string): RegExp {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return new RegExp(text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

function car(
  id: string,
  model: string,
  listingState: VehicleMyListItemResponseDtoListingState = 'online',
  overrides: Partial<VehicleMyListItemResponseDto> = {},
) {
  return makeMyVehicle({ id, brand: 'Toyota', model, listing_state: listingState, ...overrides });
}

function carsOfApi(cars: VehicleMyListItemResponseDto[]) {
  server.use(http.get(api('/vehicles/me'), () => ok(cars)));
}

/** 6 cars: 3 online, 1 in review, 1 paused, 1 without photos. */
const SIX_CARS = [
  car('v-1', 'Corolla'),
  car('v-2', 'Yaris'),
  car('v-3', 'Camry'),
  car('v-4', 'RAV4', 'in_review'),
  car('v-5', 'Hilux', 'paused'),
  car('v-6', 'Prado', 'photos_missing'),
];

function manyCars(count: number) {
  return Array.from({ length: count }, (_, index) =>
    car(`v-${index + 1}`, `Modèle ${index + 1}`, index % 2 === 0 ? 'online' : 'paused'),
  );
}

async function openVehicles() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/vehicles' });
  return { user, app };
}

beforeEach(() => {
  setSignedIn();
});

describe('7. Manage your cars — MyVehiclesScreen', () => {
  describe('says "2 voitures · 1 en ligne" and shows each car with its state from the API (En ligne, En vérification, En pause, Photos à ajouter)', () => {
    it('says "2 voitures · 1 en ligne"', async () => {
      carsOfApi([car('v-1', 'Corolla'), car('v-2', 'Yaris', 'in_review')]);
      await openVehicles();

      expect(await screen.findByText('2 voitures · 1 en ligne')).toBeOnTheScreen();
    });

    it.each([
      ['online', 'En ligne'],
      ['in_review', 'En vérification'],
      ['paused', 'En pause'],
      ['photos_missing', 'Photos à ajouter'],
    ] as const)('shows the state %s as "%s"', async (listingState, label) => {
      carsOfApi([car('v-1', 'Corolla', listingState)]);
      await openVehicles();

      expect(await screen.findByText(label)).toBeOnTheScreen();
    });

    it('shows the name, the year and the price per day of each car', async () => {
      carsOfApi([car('v-1', 'Corolla', 'online', { year: 2019, daily_price: 27500 })]);
      await openVehicles();

      expect(await screen.findByText(/Toyota Corolla/)).toBeOnTheScreen();
      expect(screen.getByText(/2019/)).toBeOnTheScreen();
      expect(screen.getByText(literal(formatAmount(27500)))).toBeOnTheScreen();
    });

    it('a touched car opens its page', async () => {
      carsOfApi([car('v-1', 'Corolla')]);
      const { user, app } = await openVehicles();

      await user.press(await screen.findByText(/Toyota Corolla/));

      expect(await screen.findByText('Fiche voiture')).toBeOnTheScreen();
      expect(app).toHavePathname('/vehicles/v-1');
    });
  });

  describe('always shows "+ Ajouter une voiture"', () => {
    it.each([1, 6, 22])('shows it with %i cars', async (count) => {
      carsOfApi(manyCars(count));
      await openVehicles();

      expect(
        await screen.findByRole('button', { name: '+ Ajouter une voiture' }),
      ).toBeOnTheScreen();
    });

    it('opens the first step of a new car', async () => {
      carsOfApi([car('v-1', 'Corolla')]);
      const { user, app } = await openVehicles();

      await user.press(await screen.findByRole('button', { name: '+ Ajouter une voiture' }));

      expect(await screen.findByText('Quelle voiture ?')).toBeOnTheScreen();
      expect(app).toHavePathname('/vehicles/new/car');
    });
  });

  describe('without any car, shows "Gagnez de l\'argent avec votre voiture" and "Ajouter ma voiture"', () => {
    it('invites to add a first car', async () => {
      carsOfApi([]);
      const { user, app } = await openVehicles();

      expect(await screen.findByText("Gagnez de l'argent avec votre voiture")).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Ajouter ma voiture' }));

      expect(await screen.findByText('Quelle voiture ?')).toBeOnTheScreen();
      expect(app).toHavePathname('/vehicles/new/car');
    });
  });

  describe('above 5 cars, shows "Chercher une voiture" and state pills with their count', () => {
    it('shows neither the search nor the pills with 5 cars', async () => {
      carsOfApi(SIX_CARS.slice(0, 5));
      await openVehicles();

      await screen.findByText(/Toyota Corolla/);
      expect(screen.queryByPlaceholderText('Chercher une voiture')).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /^En ligne · / })).not.toBeOnTheScreen();
    });

    it('shows "Chercher une voiture" with 6 cars', async () => {
      carsOfApi(SIX_CARS);
      await openVehicles();

      expect(await screen.findByPlaceholderText('Chercher une voiture')).toBeOnTheScreen();
    });

    it('shows a pill per state with its count', async () => {
      carsOfApi(SIX_CARS);
      await openVehicles();

      expect(await screen.findByRole('button', { name: 'En ligne · 3' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'En vérification · 1' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'En pause · 1' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Photos à ajouter · 1' })).toBeOnTheScreen();
    });

    it('a pill shows only the cars in its state', async () => {
      carsOfApi(SIX_CARS);
      const { user } = await openVehicles();

      await user.press(await screen.findByRole('button', { name: 'En pause · 1' }));

      expect(await screen.findByText(/Toyota Hilux/)).toBeOnTheScreen();
      expect(screen.queryByText(/Toyota Corolla/)).not.toBeOnTheScreen();
    });

    it('finds a car from the typed letters', async () => {
      carsOfApi(SIX_CARS);
      const { user } = await openVehicles();

      await user.type(await screen.findByPlaceholderText('Chercher une voiture'), 'yar');

      expect(await screen.findByText(/Toyota Yaris/)).toBeOnTheScreen();
      expect(screen.queryByText(/Toyota Corolla/)).not.toBeOnTheScreen();
    });
  });

  // Smoothness itself is checked on a phone at the acceptance; here, the same screen works at 22.
  describe('stays smooth with 22 cars and more', () => {
    it('counts the 22 cars', async () => {
      carsOfApi(manyCars(22));
      await openVehicles();

      expect(await screen.findByText('22 voitures · 11 en ligne')).toBeOnTheScreen();
    });

    it('finds the 22nd car', async () => {
      carsOfApi(manyCars(22));
      const { user } = await openVehicles();

      await user.type(await screen.findByPlaceholderText('Chercher une voiture'), 'Modèle 22');

      expect(await screen.findByText(/Modèle 22/)).toBeOnTheScreen();
      expect(screen.queryByText(/Modèle 21/)).not.toBeOnTheScreen();
    });
  });
});
