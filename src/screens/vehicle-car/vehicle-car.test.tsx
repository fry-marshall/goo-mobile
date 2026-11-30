import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import CarRoute from '@/app/(private)/vehicles/new/car';
import PriceRoute from '@/app/(private)/vehicles/new/price';
import { BRAND_MODELS, BRAND_SHORTCUTS } from '@/features/vehicles/brands';
import { useNewVehicleStore } from '@/features/vehicles/new-vehicle-store';
import { renderRoutes, setSignedIn } from '@/test/routes';

const ROUTES = {
  'vehicles/new/car': CarRoute,
  'vehicles/new/price': PriceRoute,
};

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

/** Brand and model through the search, gearbox, seats and plate. */
async function fillCar(user: User) {
  await user.type(screen.getByPlaceholderText('Cherchez la marque'), 'Toyo');
  await user.press(await screen.findByRole(CHOICE, { name: 'Toyota' }));
  await user.type(await screen.findByPlaceholderText('Cherchez le modèle'), 'Coro');
  await user.press(await screen.findByRole(CHOICE, { name: 'Corolla' }));
  await user.press(choice('Automatique'));
  await user.press(choice('5'));
  await user.type(screen.getByLabelText(/plaque/i), '1234 AB 01');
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

    it('asks for the plate', async () => {
      await openCar();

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
          licensePlate: '1234 AB 01',
        }),
      );
    });
  });
});
