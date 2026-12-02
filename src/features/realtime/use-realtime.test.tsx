import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { AppState, type AppStateStatus } from 'react-native';

import {
  connectSocket,
  disconnectSocket,
  ensureSocketConnected,
  onRealtimeEvent,
  onSocketConnect,
  type RealtimeEvent,
} from '@/api/socket';
import { usePaymentsGetOwnerPayments } from '@/api/generated/payments/payments';
import { useRentalsFindUserRentals } from '@/api/generated/rentals/rentals';
import { onForegroundPush } from '@/features/notifications/push';
import { useRealtime } from '@/features/realtime/use-realtime';
import { createTestQueryClient } from '@/test/render';
import { requestsTo, setSignedIn, setSignedOut, trackRequests } from '@/test/routes';

// socket.io is reached through src/api/socket.ts, checked in its own tests.
jest.mock('@/api/socket', () => ({
  connectSocket: jest.fn(),
  disconnectSocket: jest.fn(),
  ensureSocketConnected: jest.fn(),
  onRealtimeEvent: jest.fn(() => () => undefined),
  onSocketConnect: jest.fn(() => () => undefined),
}));

// Firebase messaging is native: the app sees it through push.ts.
jest.mock('@/features/notifications/push', () => ({
  getInitialPush: jest.fn(async () => null),
  onPushOpened: jest.fn(() => () => undefined),
  onForegroundPush: jest.fn(() => () => undefined),
  onPushTokenRefresh: jest.fn(() => () => undefined),
  getPushToken: jest.fn(async () => null),
  requestPushPermission: jest.fn(async () => true),
  setIconBadge: jest.fn(async () => undefined),
}));

const mockConnectSocket = jest.mocked(connectSocket);
const mockDisconnectSocket = jest.mocked(disconnectSocket);
const mockOnRealtimeEvent = jest.mocked(onRealtimeEvent);
const mockOnForegroundPush = jest.mocked(onForegroundPush);
const mockEnsureSocketConnected = jest.mocked(ensureSocketConnected);
const mockOnSocketConnect = jest.mocked(onSocketConnect);

const requests = trackRequests();

const PAID: RealtimeEvent = {
  type: 'RENTAL_PAID',
  title: 'Koffi a payé',
  body: 'Vous recevez 63 750 F à la remise des clés',
  data: { rental_id: 'rental-2', vehicle_id: 'vehicle-corolla', screen: 'rental' },
  badge: 0,
};

/** The home screen: the rentals of GET /rentals/me, kept on screen, and realtime. */
function useHomeWithRealtime() {
  useRealtime();
  useRentalsFindUserRentals();
  return useQuery({ queryKey: ['unrelated'], queryFn: () => 'kept' });
}

async function renderHome() {
  const queryClient = createTestQueryClient();
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  const hook = await renderHook(() => useHomeWithRealtime(), { wrapper: Wrapper });
  await waitFor(() => expect(requestsTo(requests, 'GET', '/rentals/me')).toHaveLength(1));
  return { queryClient, ...hook };
}

async function emit(event: RealtimeEvent) {
  const handlers = mockOnRealtimeEvent.mock.calls.map(([handler]) => handler);
  expect(handlers.length).toBeGreaterThan(0);
  await act(async () => handlers.forEach((handler) => handler(event)));
}

describe('12. Notifications and badge — realtime', () => {
  describe('updates the home screen by itself while the app is open', () => {
    it('connects the socket with the access token of the session', async () => {
      setSignedIn();
      await renderHome();

      expect(mockConnectSocket).toHaveBeenCalledWith('access-token');
    });

    it('does not connect without an account', async () => {
      setSignedOut();
      const queryClient = createTestQueryClient();
      function Wrapper({ children }: { children: ReactNode }) {
        return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
      }
      await renderHook(() => useRealtime(), { wrapper: Wrapper });

      expect(mockConnectSocket).not.toHaveBeenCalled();
    });

    it('disconnects the socket when the session ends', async () => {
      setSignedIn();
      await renderHome();

      await act(async () => setSignedOut());

      expect(mockDisconnectSocket).toHaveBeenCalled();
    });

    it('reloads GET /rentals/me on a rental event of the socket', async () => {
      setSignedIn();
      await renderHome();

      await emit(PAID);

      await waitFor(() => expect(requestsTo(requests, 'GET', '/rentals/me')).toHaveLength(2));
    });

    it('reloads the earnings on a rental event, so a sent payout shows', async () => {
      setSignedIn();
      const queryClient = createTestQueryClient();
      function Wrapper({ children }: { children: ReactNode }) {
        return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
      }
      await renderHook(
        () => {
          useRealtime();
          usePaymentsGetOwnerPayments();
        },
        { wrapper: Wrapper },
      );
      await waitFor(() => expect(requestsTo(requests, 'GET', '/payments/owner')).toHaveLength(1));

      await emit({ ...PAID, type: 'PAYOUT_SENT' });

      await waitFor(() => expect(requestsTo(requests, 'GET', '/payments/owner')).toHaveLength(2));
    });

    it('reloads GET /rentals/me on a push received while the app is open', async () => {
      setSignedIn();
      await renderHome();
      const listeners = mockOnForegroundPush.mock.calls.map(([listener]) => listener);
      expect(listeners.length).toBeGreaterThan(0);

      await act(async () =>
        listeners.forEach((listener) =>
          listener({
            title: 'Kouassi a dit oui !',
            body: 'Payez 25 000 F pour garder la voiture',
            data: { type: 'RENTAL_REQUEST_APPROVED', screen: 'rental', rental_id: 'rental-1' },
          }),
        ),
      );

      await waitFor(() => expect(requestsTo(requests, 'GET', '/rentals/me')).toHaveLength(2));
    });

    it('invalidates queries and never writes in the cache by hand', async () => {
      setSignedIn();
      const { queryClient } = await renderHome();
      const setQueryData = jest.spyOn(queryClient, 'setQueryData');

      await emit(PAID);

      await waitFor(() => expect(requestsTo(requests, 'GET', '/rentals/me')).toHaveLength(2));
      expect(setQueryData).not.toHaveBeenCalled();
    });
  });

  describe('catches up on what happened while the socket was down', () => {
    it('reloads GET /rentals/me when the socket (re)connects', async () => {
      setSignedIn();
      await renderHome();
      const handlers = mockOnSocketConnect.mock.calls.map(([handler]) => handler);
      expect(handlers.length).toBeGreaterThan(0);

      await act(async () => handlers.forEach((handler) => handler()));

      await waitFor(() => expect(requestsTo(requests, 'GET', '/rentals/me')).toHaveLength(2));
    });

    it('reconnects the socket when the app comes back to the foreground', async () => {
      setSignedIn();
      let listener: ((status: AppStateStatus) => void) | undefined;
      const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
        listener = handler as (status: AppStateStatus) => void;
        return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
      });
      await renderHome();

      await act(async () => listener?.('active'));

      expect(mockEnsureSocketConnected).toHaveBeenCalledWith('access-token');
      spy.mockRestore();
    });
  });
});
