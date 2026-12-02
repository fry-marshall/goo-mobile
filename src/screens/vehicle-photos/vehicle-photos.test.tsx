import { onlineManager } from '@tanstack/react-query';
import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';

import PhotosRoute from '@/app/(private)/vehicles/new/photos';
import EditPhotosRoute from '@/app/(private)/vehicles/[id]/photos';
import type { VehiclePhotoItemDtoSlot } from '@/api/generated/model';
import { useToastStore } from '@/components/toast';
import type { PickedImage } from '@/features/images/compress-image';
import { api, ok } from '@/test/envelope';
import { makePhotoUpload } from '@/test/factories/vehicle';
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
  'vehicles/new/photos': PhotosRoute,
  'vehicles/[id]/photos': EditPhotosRoute,
  'vehicles/[id]/index': () => <Text>Fiche voiture</Text>,
};

const SLOTS: readonly { slot: VehiclePhotoItemDtoSlot; label: string }[] = [
  { slot: 'front', label: 'Devant' },
  { slot: 'back', label: 'Derrière' },
  { slot: 'side', label: 'Côté' },
  { slot: 'interior', label: 'Intérieur' },
];

type User = ReturnType<typeof userEvent.setup>;

function picked(slot: string): PickedImage {
  return { uri: `file:///cache/reduced-${slot}.jpg`, name: `${slot}.jpg`, type: 'image/jpeg' };
}

/** Each slot answers after a short wait; the most uploads running at once is kept. */
function uploadsOfApi({ failFirst }: { failFirst?: VehiclePhotoItemDtoSlot } = {}) {
  const sent: string[] = [];
  const state = { running: 0, mostAtOnce: 0, failed: false };
  server.use(
    http.put(api('/vehicles/:id/photos/:slot'), async ({ params }) => {
      const slot = String(params.slot) as VehiclePhotoItemDtoSlot;
      if (slot === failFirst && !state.failed) {
        state.failed = true;
        return HttpResponse.error();
      }
      state.running += 1;
      state.mostAtOnce = Math.max(state.mostAtOnce, state.running);
      await new Promise((resolve) => setTimeout(resolve, 20));
      state.running -= 1;
      sent.push(`${String(params.id)}/${slot}`);
      return ok(
        makePhotoUpload({
          slot,
          url: `https://cdn.goo.test/${slot}.jpg`,
          listing_state: sent.length >= 4 ? 'in_review' : 'photos_missing',
        }),
      );
    }),
  );
  return { sent, state };
}

async function openPhotos() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, {
    initialUrl: '/vehicles/new/photos?vehicleId=vehicle-new',
  });
  await screen.findByRole('button', { name: /^Devant/ });
  return { user, app };
}

async function takeAll(user: User) {
  for (const { label } of SLOTS) {
    await user.press(screen.getByRole('button', { name: new RegExp(`^${label}`) }));
  }
}

beforeEach(() => {
  jest.clearAllMocks();
  Images.pickPhoto.mockImplementation(async () => picked('photo'));
  useToastStore.getState().hide();
  onlineManager.setOnline(true);
  setSignedIn();
});

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('6. Put your car on GoO — VehiclePhotosScreen', () => {
  describe('sends the 4 photos (Devant, Derrière, Côté, Intérieur) reduced, one by one, and resumes when the network cuts', () => {
    it('is step 5 of 5', async () => {
      await openPhotos();

      expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ min: 0, max: 5, now: 5 });
    });

    it.each(SLOTS)('asks for the photo "$label"', async ({ label }) => {
      await openPhotos();

      expect(screen.getByRole('button', { name: new RegExp(`^${label}`) })).toBeOnTheScreen();
    });

    it('reduces the photo before sending it to its slot', async () => {
      const { sent } = uploadsOfApi();
      Images.pickPhoto.mockResolvedValueOnce(picked('front'));
      const { user } = await openPhotos();

      await user.press(screen.getByRole('button', { name: /^Devant/ }));

      await waitFor(() => expect(sent).toEqual(['vehicle-new/front']));
      expect(Images.pickPhoto).toHaveBeenCalledTimes(1);
    });

    it('sends the 4 photos one by one', async () => {
      const { sent, state } = uploadsOfApi();
      const { user } = await openPhotos();

      await takeAll(user);

      await waitFor(() => expect(sent).toHaveLength(4));
      expect([...sent].sort()).toEqual([
        'vehicle-new/back',
        'vehicle-new/front',
        'vehicle-new/interior',
        'vehicle-new/side',
      ]);
      expect(state.mostAtOnce).toBe(1);
    });

    it('sends a photo again when the network comes back, without taking it again', async () => {
      const { sent } = uploadsOfApi({ failFirst: 'back' });
      const { user } = await openPhotos();

      await takeAll(user);
      await waitFor(() =>
        expect(
          requestsTo(requests, 'PUT', '/vehicles/vehicle-new/photos/back').length,
        ).toBeGreaterThanOrEqual(1),
      );
      await act(() => onlineManager.setOnline(false));
      await act(() => onlineManager.setOnline(true));

      await waitFor(() => expect(sent).toContain('vehicle-new/back'), { timeout: 8000 });
      expect(sent).toHaveLength(4);
      expect(Images.pickPhoto).toHaveBeenCalledTimes(4);
    }, 15000);
  });

  describe('says "Envoyée ! GoO la vérifie" once sent; with "Plus tard" and no photos, the car stays "Photos à ajouter"', () => {
    it('keeps "Mettre ma voiture en ligne" grey until the 4 photos are sent', async () => {
      uploadsOfApi();
      const { user } = await openPhotos();

      await user.press(screen.getByRole('button', { name: /^Devant/ }));

      expect(screen.getByRole('button', { name: 'Mettre ma voiture en ligne' })).toBeDisabled();
    });

    it('says "Envoyée ! GoO la vérifie" and opens the car page', async () => {
      const { sent } = uploadsOfApi();
      const { user, app } = await openPhotos();

      await takeAll(user);
      await waitFor(() => expect(sent).toHaveLength(4));
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Mettre ma voiture en ligne' })).toBeEnabled(),
      );
      await user.press(screen.getByRole('button', { name: 'Mettre ma voiture en ligne' }));

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/vehicle-new'));
      expect(useToastStore.getState().message).toBe('Envoyée ! GoO la vérifie');
    });

    it('"Plus tard" opens the car page without sending any photo', async () => {
      const { sent } = uploadsOfApi();
      const { user, app } = await openPhotos();

      await user.press(screen.getByRole('button', { name: 'Plus tard' }));

      await waitFor(() => expect(app.getPathname()).toBe('/vehicles/vehicle-new'));
      expect(sent).toEqual([]);
      expect(useToastStore.getState().message).not.toBe('Envoyée ! GoO la vérifie');
    });
  });

  describe('from the car page, the photos are saved with "Enregistrer", as in the prototype', () => {
    it('says "Enregistrer", grey until the 4 photos are sent', async () => {
      await renderRoutes(ROUTES, { initialUrl: '/vehicles/vehicle-new/photos' });
      await screen.findByRole('button', { name: /^Devant/ });

      expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
      expect(screen.queryByRole('button', { name: 'Terminé' })).not.toBeOnTheScreen();
    });
  });
});
