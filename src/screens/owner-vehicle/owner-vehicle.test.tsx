import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import OwnerVehicleRoute from '@/app/(private)/vehicles/[id]/index';
import CarEditRoute from '@/app/(private)/vehicles/[id]/details';
import PayoutEditRoute from '@/app/(private)/vehicles/[id]/payout';
import PriceEditRoute from '@/app/(private)/vehicles/[id]/price';
import type {
  UpdateOwnerVehicleDto,
  VehicleDetailResponseDto,
  VehicleDetailResponseDtoListingState,
} from '@/api/generated/model';
import { formatPhone } from '@/lib/phone';
import { api, fail, ok } from '@/test/envelope';
import { makeMyVehicle, makeOwnerVehicleDetail } from '@/test/factories/vehicle';
import { makePayoutAccount, makeUser } from '@/test/factories/user';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const requests = trackRequests();

const ROUTES = {
  'vehicles/index': () => <Text>Mes voitures</Text>,
  'vehicles/[id]/index': OwnerVehicleRoute,
  'vehicles/[id]/price': PriceEditRoute,
  'vehicles/[id]/details': CarEditRoute,
  'vehicles/[id]/payout': PayoutEditRoute,
};

const ID = 'vehicle-corolla';

const CHOICE = /^(button|radio)$/;

const ORANGE = makePayoutAccount({
  id: 'payout-orange',
  operator: 'orange',
  phone: '+2250505060708',
});

function literal(text: string): RegExp {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

function stateOfApi(listingState: VehicleDetailResponseDtoListingState) {
  server.use(
    http.get(api('/vehicles/:id'), () =>
      ok(makeOwnerVehicleDetail({ id: 'vehicle-new', listing_state: listingState })),
    ),
  );
}

/**
 * The car of the owner, online. PUT /vehicles/:id merges the change and answers the owner page,
 * still online: a change does not go through a new review (for now). PUT bodies are kept.
 */
function carOfApi(detail: Partial<VehicleDetailResponseDto> = {}) {
  let current = makeOwnerVehicleDetail({ id: ID, listing_state: 'online', ...detail });
  const bodies: UpdateOwnerVehicleDto[] = [];
  server.use(
    http.get(api('/vehicles/me'), () => ok([makeMyVehicle({ id: ID, listing_state: 'online' })])),
    http.get(api('/vehicles/:id'), () => ok(current)),
    http.put(api('/vehicles/:id'), async ({ request }) => {
      const body = (await request.json()) as UpdateOwnerVehicleDto;
      bodies.push(body);
      if (body.is_paused !== undefined) {
        current = { ...current, listing_state: body.is_paused ? 'paused' : 'online' };
      }
      return ok(current);
    }),
    http.get(api('/users/me'), () => ok(makeUser({ phone: '+2250707123456' }))),
    http.get(api('/users/me/payout-accounts'), () => ok([makePayoutAccount(), ORANGE])),
  );
  return bodies;
}

async function openCar(path = `/vehicles/${ID}`) {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: path });
  return { user, app };
}

function saveButton() {
  return screen.findByRole('button', { name: 'Enregistrer' });
}

/** Back on the car page, still online, without "GoO vérifie votre voiture". */
async function expectStillOnline(app: Awaited<ReturnType<typeof openCar>>['app']) {
  await waitFor(() => expect(app).toHavePathname(`/vehicles/${ID}`));
  expect(await screen.findByText('Les clients la voient')).toBeOnTheScreen();
  expect(screen.queryByText(/GoO vérifie votre voiture/)).not.toBeOnTheScreen();
}

beforeEach(() => {
  setSignedIn();
});

describe('7. Manage your cars — OwnerVehicleScreen', () => {
  describe('sends is_paused = true when "Elle peut être louée" is switched off and shows "En pause"', () => {
    it('shows "Elle peut être louée · Les clients la voient" switched on for an online car', async () => {
      carOfApi();
      await openCar();

      const toggle = await screen.findByRole('switch', { name: /Elle peut être louée/ });
      expect(toggle).toBeChecked();
      expect(screen.getByText(/Les clients la voient/)).toBeOnTheScreen();
    });

    it('sends is_paused = true and shows "En pause"', async () => {
      const bodies = carOfApi();
      const { user } = await openCar();

      await user.press(await screen.findByRole('switch', { name: /Elle peut être louée/ }));

      await waitFor(() => expect(bodies).toEqual([{ is_paused: true }]));
      expect(await screen.findByText('En pause')).toBeOnTheScreen();
      expect(screen.getByRole('switch', { name: /Elle peut être louée/ })).not.toBeChecked();
    });

    it('sends is_paused = false for a paused car switched on', async () => {
      const bodies = carOfApi({ listing_state: 'paused' });
      const { user } = await openCar();

      const toggle = await screen.findByRole('switch', { name: /Elle peut être louée/ });
      expect(toggle).not.toBeChecked();
      await user.press(toggle);

      await waitFor(() => expect(bodies).toEqual([{ is_paused: false }]));
      expect(await screen.findByText('Les clients la voient')).toBeOnTheScreen();
    });
  });

  it('lays each row out in a line: icon, texts, then « Changer » on the right', async () => {
    carOfApi();
    await openCar();

    const row = await screen.findByRole('button', { name: 'Photos, changer' });
    expect(row).toHaveStyle({ flexDirection: 'row' });
  });

  describe('applies a change (prices, photos, car, place, earnings) at once, without a new review', () => {
    it('saves a new price on this car, never as a new car', async () => {
      const bodies = carOfApi();
      const { user, app } = await openCar(`/vehicles/${ID}/price`);

      const field = await screen.findByLabelText('Prix par jour sans chauffeur');
      await user.clear(field);
      await user.type(field, '30000');
      await user.press(await saveButton());

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(bodies[0]).toMatchObject({ daily_price: 30000 });
      expect(requestsTo(requests, 'POST', '/vehicles')).toEqual([]);
      await expectStillOnline(app);
    });

    it('saves a new plate on this car', async () => {
      const bodies = carOfApi();
      const { user, app } = await openCar(`/vehicles/${ID}/details`);

      const plate = await screen.findByLabelText("Plaque d'immatriculation");
      await user.clear(plate);
      await user.type(plate, '5678 CD 01');
      await user.press(await saveButton());

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(bodies[0]).toMatchObject({ license_plate: '5678 CD 01' });
      expect(requestsTo(requests, 'POST', '/vehicles')).toEqual([]);
      await expectStillOnline(app);
    });

    it('sends the earnings of this car to another number of the account', async () => {
      const bodies = carOfApi();
      const { user, app } = await openCar(`/vehicles/${ID}/payout`);

      await user.press(
        await screen.findByRole(CHOICE, { name: literal(formatPhone(ORANGE.phone)) }),
      );
      await user.press(await saveButton());

      await waitFor(() => expect(bodies).toEqual([{ payout_account_id: 'payout-orange' }]));
      await expectStillOnline(app);
    });
  });

  describe('asks "Les clients ne la verront plus…" before deleting', () => {
    it('asks for a confirmation and deletes nothing before it', async () => {
      carOfApi();
      const { user } = await openCar();

      await user.press(await screen.findByRole('button', { name: 'Supprimer cette voiture' }));

      expect(
        await screen.findByText(
          'Les clients ne la verront plus. Vos gains déjà reçus restent sur votre Wave.',
        ),
      ).toBeOnTheScreen();
      expect(requestsTo(requests, 'DELETE', `/vehicles/${ID}`)).toEqual([]);
    });

    it('deletes the car once confirmed and goes back to "Mes voitures"', async () => {
      carOfApi();
      const { user, app } = await openCar();

      await user.press(await screen.findByRole('button', { name: 'Supprimer cette voiture' }));
      await user.press(await screen.findByRole('button', { name: 'Oui, supprimer' }));

      await waitFor(() =>
        expect(requestsTo(requests, 'DELETE', `/vehicles/${ID}`)).toHaveLength(1),
      );
      expect(await screen.findByText('Mes voitures')).toBeOnTheScreen();
      expect(app).toHavePathname('/vehicles');
    });
  });

  describe('on a 409, says "Pas possible pour l\'instant" and offers "La mettre en pause"', () => {
    function deleteRefused() {
      server.use(
        http.delete(api('/vehicles/:id'), () =>
          fail(
            409,
            'The vehicle has accepted, paid or ongoing rentals',
            'VEHICLE_HAS_UPCOMING_RENTALS',
          ),
        ),
      );
    }

    it('says "Pas possible pour l\'instant" and offers "La mettre en pause"', async () => {
      carOfApi();
      deleteRefused();
      const { user } = await openCar();

      await user.press(await screen.findByRole('button', { name: 'Supprimer cette voiture' }));
      await user.press(await screen.findByRole('button', { name: 'Oui, supprimer' }));

      expect(await screen.findByText(/Pas possible pour l'instant/)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'La mettre en pause' })).toBeOnTheScreen();
      expect(screen.queryByText(/accepted, paid or ongoing/)).not.toBeOnTheScreen();
    });

    it('"La mettre en pause" sends is_paused = true', async () => {
      const bodies = carOfApi();
      deleteRefused();
      const { user } = await openCar();

      await user.press(await screen.findByRole('button', { name: 'Supprimer cette voiture' }));
      await user.press(await screen.findByRole('button', { name: 'Oui, supprimer' }));
      await user.press(await screen.findByRole('button', { name: 'La mettre en pause' }));

      await waitFor(() => expect(bodies).toEqual([{ is_paused: true }]));
      expect(await screen.findByText('En pause')).toBeOnTheScreen();
    });
  });

  // Criterion of MOB-9 (section 6): the car page right after "Mettre ma voiture en ligne" or "Plus tard".
  describe('after the car is sent, says "GoO vérifie votre voiture · En général moins de 24 h"; without photos, "Photos à ajouter"', () => {
    it('says "GoO vérifie votre voiture · En général moins de 24 h" while in review', async () => {
      stateOfApi('in_review');
      await renderRoutes(ROUTES, { initialUrl: '/vehicles/vehicle-new' });

      expect(await screen.findByText(/GoO vérifie votre voiture/)).toBeOnTheScreen();
      expect(screen.getByText(/En général moins de 24 h/)).toBeOnTheScreen();
    });

    it.each(['in_review', 'photos_missing'] as const)(
      'hides "Elle peut être louée" while the car is %s',
      async (state) => {
        stateOfApi(state);
        await renderRoutes(ROUTES, { initialUrl: '/vehicles/vehicle-new' });

        expect(await screen.findByRole('header')).toBeOnTheScreen();
        expect(
          screen.queryByRole('switch', { name: /Elle peut être louée/ }),
        ).not.toBeOnTheScreen();
      },
    );

    it('says "Photos à ajouter" for a car without its 4 photos', async () => {
      stateOfApi('photos_missing');
      await renderRoutes(ROUTES, { initialUrl: '/vehicles/vehicle-new' });

      expect(await screen.findByText(/Photos à ajouter/)).toBeOnTheScreen();
      expect(screen.queryByText(/GoO vérifie votre voiture/)).not.toBeOnTheScreen();
    });
  });
});
