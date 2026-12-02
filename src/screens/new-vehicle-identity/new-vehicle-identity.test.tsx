import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import IdentityRoute from '@/app/(private)/vehicles/new/identity';
import type { UserMeResponseDto } from '@/api/generated/model';
import type { PickedImage } from '@/features/images/compress-image';
import { useNewVehicleStore, type NewVehicleDraft } from '@/features/vehicles/new-vehicle-store';
import { api, ok } from '@/test/envelope';
import { makeVehicleMutation } from '@/test/factories/vehicle';
import { makeCompany, makeUser } from '@/test/factories/user';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

jest.mock('@/features/images/compress-image', () => ({
  IMAGE_MAX_SIZE: 1600,
  IMAGE_QUALITY: 0.7,
  pickAndCompressImage: jest.fn(),
  pickPhoto: jest.fn(),
}));

const Images = jest.requireMock<{ pickAndCompressImage: jest.Mock; pickPhoto: jest.Mock }>(
  '@/features/images/compress-image',
);

const requests = trackRequests();

const ROUTES = {
  'vehicles/new/identity': IdentityRoute,
  'vehicles/new/photos': () => <Text>Les photos</Text>,
};

const DRAFT: NewVehicleDraft = {
  brand: 'Toyota',
  model: 'Corolla',
  year: 2018,
  transmission: 'automatic',
  seats: 5,
  vehicleType: 'berline',
  licensePlate: '1234 AB 01',
  prices: {
    dailyPrice: 30000,
    dailyPriceOutside: null,
    dailyPriceDriver: 40000,
    dailyPriceDriverOutside: null,
  },
  location: {
    address: 'Rue des Jardins, Cocody, Abidjan',
    area: 'Cocody',
    latitude: 5.3599,
    longitude: -3.9877,
  },
  payoutAccountId: 'payout-wave',
};

const IDENTITY_HEADER = /pièce d'identité/i;
const REGISTER_HEADER = /registre de commerce/i;

function picked(name: string): PickedImage {
  return { uri: `file:///cache/${name}`, name, type: 'image/jpeg' };
}

/** GET /users/me answers this user; PUT /users/me form fields and POST /vehicles bodies are kept. */
function apiWith(user: UserMeResponseDto) {
  const sentDocuments: string[][] = [];
  const createdVehicles: unknown[] = [];
  server.use(
    http.get(api('/users/me'), () => ok(user)),
    http.put(api('/users/me'), async ({ request }) => {
      const form = await request.formData();
      // Node's FormData (MSW) is not the React Native type the app compiles against.
      const fields = form as unknown as { keys: () => IterableIterator<string> };
      sentDocuments.push([...fields.keys()].sort());
      return ok({ id: user.id, picture: null, rccm: null, rccm_document: null });
    }),
    http.post(api('/vehicles'), async ({ request }) => {
      createdVehicles.push(await request.json());
      return ok(makeVehicleMutation({ id: 'vehicle-new' }), 201);
    }),
  );
  return { sentDocuments, createdVehicles };
}

async function openIdentity() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/vehicles/new/identity' });
  return { user, app };
}

beforeEach(() => {
  jest.clearAllMocks();
  Images.pickPhoto.mockImplementation(async () => picked('document.jpg'));
  setSignedIn();
  useNewVehicleStore.getState().reset();
  useNewVehicleStore.getState().update(DRAFT);
});

describe('6. Put your car on GoO — NewVehicleIdentityScreen', () => {
  describe('is mandatory for an individual who never sent a document; a company can skip the register with "Plus tard"', () => {
    it('asks an individual for the front and the back, without "Plus tard"', async () => {
      apiWith(makeUser({ identity_status: 'missing' }));
      await openIdentity();

      expect(await screen.findByRole('header', { name: IDENTITY_HEADER })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: /Recto/ })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: /Verso/ })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Plus tard' })).not.toBeOnTheScreen();
    });

    it('keeps "Continuer" grey until both sides are taken', async () => {
      apiWith(makeUser({ identity_status: 'missing' }));
      const { user } = await openIdentity();

      await user.press(await screen.findByRole('button', { name: /Recto/ }));

      expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled();
    });

    it('sends both sides, then the car, then opens the photos', async () => {
      const { sentDocuments, createdVehicles } = apiWith(makeUser({ identity_status: 'missing' }));
      const { user, app } = await openIdentity();

      await user.press(await screen.findByRole('button', { name: /Recto/ }));
      await user.press(screen.getByRole('button', { name: /Verso/ }));
      await user.press(screen.getByRole('button', { name: 'Continuer' }));

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/new/photos'));
      expect(sentDocuments).toEqual([['identity_document_back', 'identity_document_front']]);
      expect(createdVehicles).toHaveLength(1);
      expect(app.getSearchParams()).toEqual(expect.objectContaining({ vehicleId: 'vehicle-new' }));
    });

    it('lets a company skip the trade register with "Plus tard"', async () => {
      const { sentDocuments, createdVehicles } = apiWith(makeCompany({ rccm_status: 'missing' }));
      const { user, app } = await openIdentity();

      expect(await screen.findByRole('header', { name: REGISTER_HEADER })).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Plus tard' }));

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/new/photos'));
      expect(sentDocuments).toEqual([]);
      expect(createdVehicles).toHaveLength(1);
    });

    it('is not shown when the document was already sent: the car is sent at once', async () => {
      const { createdVehicles } = apiWith(makeUser({ identity_status: 'sent' }));
      const { app } = await openIdentity();

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/new/photos'));
      expect(createdVehicles).toHaveLength(1);
      expect(requestsTo(requests, 'PUT', '/users/me')).toEqual([]);
    });

    it('sends the car of the 5 steps, without photos (POST /vehicles, JSON)', async () => {
      const { createdVehicles } = apiWith(makeUser({ identity_status: 'verified' }));
      const { app } = await openIdentity();

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/new/photos'));
      expect(createdVehicles[0]).toEqual(
        expect.objectContaining({
          brand: 'Toyota',
          model: 'Corolla',
          year: 2018,
          transmission: 'automatic',
          nb_seats: 5,
          daily_price: 30000,
          daily_price_driver: 40000,
          location: 'Rue des Jardins, Cocody, Abidjan',
          location_latitude: 5.3599,
          location_longitude: -3.9877,
          area: 'Cocody',
          payout_account_id: 'payout-wave',
          license_plate: '1234 AB 01',
        }),
      );
    });
  });
});
