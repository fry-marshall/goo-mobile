import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { http } from 'msw';

import CarRoute from '@/app/(private)/vehicles/new/car';
import IdentityRoute from '@/app/(private)/vehicles/new/identity';
import PriceRoute from '@/app/(private)/vehicles/new/price';
import { BRAND_MODELS, BRAND_SHORTCUTS } from '@/features/vehicles/brands';
import { useNewVehicleStore } from '@/features/vehicles/new-vehicle-store';
import { api, ok } from '@/test/envelope';
import { makeVehicleMutation } from '@/test/factories/vehicle';
import { makeUser } from '@/test/factories/user';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const ROUTES = {
  'vehicles/new/car': CarRoute,
  'vehicles/new/price': PriceRoute,
  'vehicles/new/identity': IdentityRoute,
  'vehicles/new/photos': () => <Text>Les photos</Text>,
};

// The types of the API, in this order (decision of 30/11).
const VEHICLE_TYPES = ['Berline', 'SUV', '4x4', 'Monospace', 'Van', 'Pick-up', 'Camion'];

// A choice may be a button or a radio button.
const CHOICE = /^(button|radio)$/;

type User = ReturnType<typeof userEvent.setup>;

async function openCar() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/vehicles/new/car' });
  await screen.findByPlaceholderText('Cherchez la marque');
  return { user, app };
}

function choice(name: string | RegExp) {
  return screen.getByRole(CHOICE, { name });
}

/** Brand and model through the search, type, gearbox, seats and plate. */
async function fillCar(user: User) {
  await user.type(screen.getByPlaceholderText('Cherchez la marque'), 'Toyo');
  await user.press(await screen.findByRole(CHOICE, { name: 'Toyota' }));
  await user.type(await screen.findByPlaceholderText('Cherchez le modèle'), 'Coro');
  await user.press(await screen.findByRole(CHOICE, { name: 'Corolla' }));
  await user.press(choice('Automatique'));
  await user.press(choice('5'));
  await user.press(choice('SUV'));
  await user.type(screen.getByLabelText(/plaque/i), '1234 AB 01');
}

/** The other fields appear once the brand and the model are picked. */
async function pickCorolla(user: User) {
  await user.press(choice('Toyota'));
  await user.press(await screen.findByRole(CHOICE, { name: 'Corolla' }));
}

/** The gearbox, then the seats: the type of car shows after them. */
async function pickGearAndSeats(user: User) {
  await user.press(choice('Automatique'));
  await user.press(choice('5'));
}

function continueButton() {
  return screen.getByRole('button', { name: 'Continuer' });
}

beforeEach(() => {
  setSignedIn();
  useNewVehicleStore.getState().reset();
});

describe('6. Put your car on GoO — VehicleCarScreen', () => {
  describe('has 5 steps with a progress bar, keeps "Continuer" grey until the step is complete, and keeps what was typed when going back', () => {
    it('shows step 1 of 5', async () => {
      await openCar();

      expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ min: 0, max: 5, now: 1 });
    });

    it('shows step 2 of 5 on the price', async () => {
      await renderRoutes(ROUTES, { initialUrl: '/vehicles/new/price' });

      expect(await screen.findByRole('progressbar')).toHaveAccessibilityValue({
        min: 0,
        max: 5,
        now: 2,
      });
    });

    it('keeps "Continuer" grey while the car is not complete', async () => {
      const { user } = await openCar();

      expect(continueButton()).toBeDisabled();
      await user.type(screen.getByPlaceholderText('Cherchez la marque'), 'Toyo');
      await user.press(await screen.findByRole(CHOICE, { name: 'Toyota' }));
      await user.type(await screen.findByPlaceholderText('Cherchez le modèle'), 'Coro');
      await user.press(await screen.findByRole(CHOICE, { name: 'Corolla' }));
      await user.press(choice('Automatique'));
      await user.press(choice('5'));
      await user.press(choice('SUV'));

      expect(continueButton()).toBeDisabled();
    });

    it('keeps "Continuer" grey while the type of car is not chosen', async () => {
      const { user } = await openCar();

      await user.press(choice('Toyota'));
      await user.press(await screen.findByRole(CHOICE, { name: 'Corolla' }));
      await user.press(choice('Automatique'));
      await user.press(choice('5'));

      expect(screen.queryByLabelText(/plaque/i)).not.toBeOnTheScreen();
      expect(continueButton()).toBeDisabled();
    });

    it('turns "Continuer" on once the car is complete, then opens the price', async () => {
      const { user, app } = await openCar();

      await fillCar(user);
      expect(continueButton()).toBeEnabled();
      await user.press(continueButton());

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/new/price'));
    });

    it('keeps the car and the plate when coming back from the price', async () => {
      const { user, app } = await openCar();
      await fillCar(user);
      await user.press(continueButton());
      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/new/price'));

      await act(() => router.back());

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/new/car'));
      expect(await screen.findByLabelText(/plaque/i)).toHaveDisplayValue('1234 AB 01');
      expect(continueButton()).toBeEnabled();
    });
  });

  describe('searches the brand then the model, with 6 shortcuts and "Utiliser « X »"; asks for the plate (Q11)', () => {
    it('offers the 6 most common brands before any search', async () => {
      await openCar();

      expect(BRAND_SHORTCUTS).toHaveLength(6);
      for (const brand of BRAND_SHORTCUTS) {
        expect(choice(brand)).toBeOnTheScreen();
      }
    });

    it('finds the brand from the typed letters', async () => {
      const { user } = await openCar();

      await user.type(screen.getByPlaceholderText('Cherchez la marque'), 'mits');

      expect(await screen.findByRole(CHOICE, { name: 'Mitsubishi' })).toBeOnTheScreen();
    });

    it('shows the seats only after the gearbox, as the prototype', async () => {
      const { user } = await openCar();
      await pickCorolla(user);

      expect(choice('Automatique')).toBeOnTheScreen();
      expect(screen.queryByRole(CHOICE, { name: '5' })).not.toBeOnTheScreen();
      await user.press(choice('Manuelle'));
      expect(choice('5')).toBeOnTheScreen();
      expect(screen.queryByRole(CHOICE, { name: 'SUV' })).not.toBeOnTheScreen();
    });

    it('offers "Utiliser « Lada »" for a brand that is not in the list', async () => {
      const { user } = await openCar();

      await user.type(screen.getByPlaceholderText('Cherchez la marque'), 'Lada');

      expect(await screen.findByRole('button', { name: 'Utiliser « Lada »' })).toBeOnTheScreen();
    });

    it('then offers the 6 most common models of the brand', async () => {
      const { user } = await openCar();

      await user.press(choice('Hyundai'));

      await screen.findByPlaceholderText('Cherchez le modèle');
      for (const model of (BRAND_MODELS.Hyundai ?? []).slice(0, 6)) {
        expect(choice(model)).toBeOnTheScreen();
      }
    });

    it('offers "Utiliser « X »" for a model that is not in the list', async () => {
      const { user } = await openCar();
      await user.press(choice('Toyota'));

      await user.type(await screen.findByPlaceholderText('Cherchez le modèle'), 'Vitz');

      expect(await screen.findByRole('button', { name: 'Utiliser « Vitz »' })).toBeOnTheScreen();
    });

    it('asks for the plate once the car is picked', async () => {
      const { user } = await openCar();
      expect(screen.queryByLabelText(/plaque/i)).not.toBeOnTheScreen();

      await pickCorolla(user);
      await pickGearAndSeats(user);
      await user.press(choice('Berline'));

      expect(screen.getByLabelText(/plaque/i)).toBeOnTheScreen();
    });

    it('keeps the car in the draft of the 5 steps', async () => {
      const { user } = await openCar();

      await fillCar(user);

      expect(useNewVehicleStore.getState()).toEqual(
        expect.objectContaining({
          brand: 'Toyota',
          model: 'Corolla',
          transmission: 'automatic',
          seats: 5,
          vehicleType: 'suv',
          licensePlate: '1234 AB 01',
        }),
      );
    });
  });

  describe('asks for the type of car, with the types of the API in pills (decision of 30/11)', () => {
    it('offers the 7 types of the API', async () => {
      const { user } = await openCar();
      await pickCorolla(user);
      await pickGearAndSeats(user);

      for (const type of VEHICLE_TYPES) {
        expect(choice(type)).toBeOnTheScreen();
      }
    });

    it('sends the chosen type as vehicle_type with POST /vehicles', async () => {
      const createdVehicles: unknown[] = [];
      server.use(
        http.get(api('/users/me'), () => ok(makeUser({ identity_status: 'verified' }))),
        http.post(api('/vehicles'), async ({ request }) => {
          createdVehicles.push(await request.json());
          return ok(makeVehicleMutation({ id: 'vehicle-new' }), 201);
        }),
      );
      const { user, app } = await openCar();
      await fillCar(user);
      await act(() =>
        useNewVehicleStore.getState().update({
          prices: {
            dailyPrice: 30000,
            dailyPriceOutside: null,
            dailyPriceDriver: null,
            dailyPriceDriverOutside: null,
          },
          location: {
            address: 'Rue des Jardins, Cocody, Abidjan',
            area: 'Cocody',
            latitude: 5.3599,
            longitude: -3.9877,
          },
          payoutAccountId: 'payout-wave',
        }),
      );

      await act(() => router.push('/vehicles/new/identity'));

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/new/photos'));
      expect(createdVehicles).toEqual([expect.objectContaining({ vehicle_type: 'suv' })]);
    });
  });
});
