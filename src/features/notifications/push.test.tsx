import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { http } from 'msw';
import type { ReactNode } from 'react';

import type { CreateRentalDto, CreateVehicleDto } from '@/api/generated/model';
import { useAppBadge } from '@/features/notifications/badge';
import { useNotificationsOfferStore } from '@/features/notifications/notifications-offer-store';
import {
  getPushPermissionState,
  getPushToken,
  onPushTokenRefresh,
  requestPushPermission,
} from '@/features/notifications/push';
import { useNotificationRouting } from '@/features/notifications/use-notification-routing';
import { usePendingReminder } from '@/features/notifications/use-pending-reminder';
import { allowNotifications, usePushToken } from '@/features/notifications/use-push-token';
import { useRealtime } from '@/features/realtime/use-realtime';
import { useRequestRental } from '@/features/rentals/use-request-rental';
import { useSignOut } from '@/features/session/use-sign-out';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { useSessionStore } from '@/features/session/session-store';
import { useCreateVehicle } from '@/features/vehicles/use-create-vehicle';
import { api, fail, ok } from '@/test/envelope';
import { createTestQueryClient } from '@/test/render';
import { requestsTo, setSignedIn, setSignedOut, trackRequests } from '@/test/routes';
import { server } from '@/test/server';

// Firebase messaging is native: the app sees it through push.ts.
jest.mock('@/features/notifications/push', () => ({
  getInitialPush: jest.fn(async () => null),
  onPushOpened: jest.fn(() => () => undefined),
  onForegroundPush: jest.fn(() => () => undefined),
  onPushTokenRefresh: jest.fn(() => () => undefined),
  getPushToken: jest.fn(async () => 'fcm-token-awa'),
  requestPushPermission: jest.fn(async () => true),
  getPushPermissionState: jest.fn(async () => 'ask'),
  setIconBadge: jest.fn(async () => undefined),
}));

// The socket is native to the app: realtime is checked in its own tests.
jest.mock('@/api/socket', () => ({
  connectSocket: jest.fn(),
  disconnectSocket: jest.fn(),
  ensureSocketConnected: jest.fn(),
  onRealtimeEvent: jest.fn(() => () => undefined),
  onSocketConnect: jest.fn(() => () => undefined),
}));

// The router is not under test here: the hooks only need to be mounted.
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));

const mockRequestPushPermission = jest.mocked(requestPushPermission);
const mockGetPushToken = jest.mocked(getPushToken);
const mockGetPushPermissionState = jest.mocked(getPushPermissionState);
const mockOnPushTokenRefresh = jest.mocked(onPushTokenRefresh);

const requests = trackRequests();

const RENTAL_REQUEST: CreateRentalDto = {
  vehicle_id: 'vehicle-corolla',
  start_date: '2026-12-02T09:00:00.000Z',
  days: 1,
  with_driver: false,
  is_outside_city: false,
};

const NEW_CAR: CreateVehicleDto = {
  brand: 'Toyota',
  model: 'Corolla',
  year: 2018,
  transmission: 'automatic',
  nb_seats: 5,
  vehicle_type: 'berline',
  daily_price: 25000,
  location: 'Rue des Jardins, Cocody, Abidjan',
  location_latitude: 5.3599,
  location_longitude: -3.9877,
  area: 'Cocody',
  payout_account_id: 'payout-wave',
  license_plate: '1234 AB 01',
};

function wrapper() {
  const queryClient = createTestQueryClient();
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

type DeviceTokenBody = { token: string; device_type?: string };

function deviceTokenBodies() {
  const bodies: DeviceTokenBody[] = [];
  server.use(
    http.post(api('/users/devicetokens'), async ({ request }) => {
      bodies.push((await request.json()) as DeviceTokenBody);
      return ok({ message: 'Successfully registered device token' });
    }),
  );
  return bodies;
}

/** Everything the app mounts for notifications, as at launch. */
function useNotificationsAtLaunch() {
  useNotificationRouting();
  usePushToken();
  useAppBadge();
  useRealtime();
  usePendingReminder();
}

beforeEach(() => {
  useNotificationsOfferStore.getState().clear();
  usePreferencesStore.getState().reset();
});

describe('12. Notifications and badge — push', () => {
  describe('asks the notification permission after the first rental request or the first car, never at launch', () => {
    it('does not ask at launch', async () => {
      setSignedIn();
      await renderHook(() => useNotificationsAtLaunch(), { wrapper: wrapper() });

      await waitFor(() =>
        expect(requestsTo(requests, 'GET', '/rentals/me').length).toBeGreaterThan(0),
      );
      expect(mockRequestPushPermission).not.toHaveBeenCalled();
    });

    it('does not ask at sign-in', async () => {
      setSignedOut();
      await renderHook(() => usePushToken(), { wrapper: wrapper() });

      await act(async () => setSignedIn());

      await waitFor(() => expect(mockGetPushToken).toHaveBeenCalled());
      expect(mockRequestPushPermission).not.toHaveBeenCalled();
    });

    it('offers the notifications screen once the rental request is sent, without the phone prompt', async () => {
      setSignedIn();
      const { result } = await renderHook(() => useRequestRental(), { wrapper: wrapper() });

      await act(() => result.current.mutateAsync({ data: RENTAL_REQUEST }));

      await waitFor(() => expect(useNotificationsOfferStore.getState().pending).toBe('rental'));
      expect(mockRequestPushPermission).not.toHaveBeenCalled();
    });

    it('does not offer it when the rental request fails', async () => {
      setSignedIn();
      server.use(
        http.post(api('/rentals'), () =>
          fail(409, 'These days are already requested or rented', 'ALREADY_REQUESTED'),
        ),
      );
      const { result } = await renderHook(() => useRequestRental(), { wrapper: wrapper() });

      await act(() => result.current.mutateAsync({ data: RENTAL_REQUEST }).catch(() => undefined));

      expect(useNotificationsOfferStore.getState().pending).toBeNull();
      expect(mockRequestPushPermission).not.toHaveBeenCalled();
    });

    it('offers it once the car is put on GoO', async () => {
      setSignedIn();
      const { result } = await renderHook(() => useCreateVehicle(), { wrapper: wrapper() });

      await act(() => result.current.mutateAsync({ data: NEW_CAR }));

      await waitFor(() => expect(useNotificationsOfferStore.getState().pending).toBe('vehicle'));
    });

    it('does not offer it again once it was seen', async () => {
      setSignedIn();
      usePreferencesStore.getState().setNotificationsIntroSeen();
      const { result } = await renderHook(() => useRequestRental(), { wrapper: wrapper() });

      await act(() => result.current.mutateAsync({ data: RENTAL_REQUEST }));

      await waitFor(() => expect(mockGetPushPermissionState).toHaveBeenCalled());
      expect(useNotificationsOfferStore.getState().pending).toBeNull();
    });

    it('does not offer it when the phone can no longer ask (refused in the settings)', async () => {
      setSignedIn();
      mockGetPushPermissionState.mockResolvedValueOnce('blocked');
      const { result } = await renderHook(() => useRequestRental(), { wrapper: wrapper() });

      await act(() => result.current.mutateAsync({ data: RENTAL_REQUEST }));

      await waitFor(() => expect(mockGetPushPermissionState).toHaveBeenCalled());
      expect(useNotificationsOfferStore.getState().pending).toBeNull();
    });

    it('sends the token without offering the screen when notifications are already allowed', async () => {
      setSignedIn();
      mockGetPushPermissionState.mockResolvedValueOnce('allowed');
      const bodies = deviceTokenBodies();
      const { result } = await renderHook(() => useRequestRental(), { wrapper: wrapper() });

      await act(() => result.current.mutateAsync({ data: RENTAL_REQUEST }));

      await waitFor(() =>
        expect(bodies).toContainEqual(expect.objectContaining({ token: 'fcm-token-awa' })),
      );
      expect(useNotificationsOfferStore.getState().pending).toBeNull();
    });

    it('sends the FCM token to the API once the permission is given', async () => {
      setSignedIn();
      const bodies = deviceTokenBodies();

      await act(() => allowNotifications());

      expect(mockRequestPushPermission).toHaveBeenCalledTimes(1);
      await waitFor(() =>
        expect(bodies).toContainEqual(expect.objectContaining({ token: 'fcm-token-awa' })),
      );
    });
  });

  describe('sends the FCM token to the API at sign-in and when it changes, and removes it at sign-out (D-026)', () => {
    it('sends the token to POST /users/devicetokens at sign-in', async () => {
      setSignedOut();
      const bodies = deviceTokenBodies();
      await renderHook(() => usePushToken(), { wrapper: wrapper() });
      expect(bodies).toHaveLength(0);

      await act(async () => setSignedIn());

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(bodies[0]).toEqual(expect.objectContaining({ token: 'fcm-token-awa' }));
    });

    it('sends the token when the app opens on a signed-in account', async () => {
      setSignedIn();
      const bodies = deviceTokenBodies();
      await renderHook(() => usePushToken(), { wrapper: wrapper() });

      await waitFor(() => expect(bodies).toHaveLength(1));
    });

    it('sends nothing without an account', async () => {
      setSignedOut();
      const bodies = deviceTokenBodies();
      await renderHook(() => usePushToken(), { wrapper: wrapper() });

      await act(async () => undefined);
      expect(bodies).toHaveLength(0);
      expect(requestsTo(requests, 'POST', '/users/devicetokens')).toHaveLength(0);
    });

    it('sends nothing while the phone has no token', async () => {
      mockGetPushToken.mockResolvedValueOnce(null);
      setSignedIn();
      const bodies = deviceTokenBodies();
      await renderHook(() => usePushToken(), { wrapper: wrapper() });

      await waitFor(() => expect(mockGetPushToken).toHaveBeenCalled());
      expect(bodies).toHaveLength(0);
    });

    it('sends the new token when Firebase changes it', async () => {
      setSignedIn();
      const bodies = deviceTokenBodies();
      await renderHook(() => usePushToken(), { wrapper: wrapper() });
      await waitFor(() => expect(bodies).toHaveLength(1));
      const refreshed = mockOnPushTokenRefresh.mock.calls.at(-1)?.[0];
      expect(refreshed).toBeDefined();

      await act(async () => refreshed?.('fcm-token-new'));

      await waitFor(() =>
        expect(bodies).toContainEqual(expect.objectContaining({ token: 'fcm-token-new' })),
      );
    });

    it('removes the token from the API at sign-out (POST /auth/logout)', async () => {
      setSignedIn();
      const logoutBodies: unknown[] = [];
      server.use(
        http.post(api('/auth/logout'), async ({ request }) => {
          logoutBodies.push(await request.json());
          return ok({ message: 'Successfully logged out' });
        }),
      );
      const { result } = await renderHook(() => useSignOut(), { wrapper: wrapper() });

      await act(() => result.current.signOut());

      expect(logoutBodies).toEqual([{ device_token: 'fcm-token-awa' }]);
      expect(useSessionStore.getState().status).toBe('signedOut');
    });
  });
});
