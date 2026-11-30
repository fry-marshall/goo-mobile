import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { http } from 'msw';
import type { ReactNode } from 'react';

import { getRentalsFindUserRentalsQueryKey } from '@/api/generated/rentals/rentals';
import { useAppBadge } from '@/features/notifications/badge';
import { onForegroundPush, setIconBadge, type PushMessage } from '@/features/notifications/push';
import { api, ok } from '@/test/envelope';
import { makeOwnerRental, makeRentals } from '@/test/factories/rental';
import { createTestQueryClient } from '@/test/render';
import { requestsTo, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';

// Firebase messaging and the icon badge are native: the app sees them through push.ts.
jest.mock('@/features/notifications/push', () => ({
  getInitialPush: jest.fn(async () => null),
  onPushOpened: jest.fn(() => () => undefined),
  onForegroundPush: jest.fn(() => () => undefined),
  onPushTokenRefresh: jest.fn(() => () => undefined),
  getPushToken: jest.fn(async () => null),
  requestPushPermission: jest.fn(async () => true),
  setIconBadge: jest.fn(async () => undefined),
}));

const mockSetIconBadge = jest.mocked(setIconBadge);
const mockOnForegroundPush = jest.mocked(onForegroundPush);

const requests = trackRequests();

function summaryOfApi(toPay: number, toAnswer: number) {
  server.use(
    http.get(api('/rentals/me'), () =>
      ok(
        makeRentals({
          summary: {
            to_pay: { count: toPay, total: toPay * 25000 },
            to_answer: { count: toAnswer, owner_amount_total: toAnswer * 63750 },
            keys_today: [],
          },
        }),
      ),
    ),
  );
}

async function renderBadge() {
  const queryClient = createTestQueryClient();
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  await renderHook(() => useAppBadge(), { wrapper: Wrapper });
  return queryClient;
}

/** Every foreground listener the app registered receives the push. */
async function receiveForegroundPush(message: PushMessage) {
  const listeners = mockOnForegroundPush.mock.calls.map(([listener]) => listener);
  expect(listeners.length).toBeGreaterThan(0);
  await act(async () => listeners.forEach((listener) => listener(message)));
}

function lastBadge() {
  return mockSetIconBadge.mock.calls.at(-1)?.[0];
}

beforeEach(() => {
  setSignedIn();
});

describe('12. Notifications and badge — badge', () => {
  describe('shows the number of the API on the icon, never counted in the app', () => {
    it('puts to pay + to answer of the summary of GET /rentals/me on the icon', async () => {
      summaryOfApi(2, 1);
      await renderBadge();

      await waitFor(() => expect(lastBadge()).toBe(3));
    });

    it('takes the counts of the API, never the rentals it counts itself', async () => {
      // Two pending requests in the list, but the API says one is to answer: the icon says 1.
      server.use(
        http.get(api('/rentals/me'), () =>
          ok(
            makeRentals({
              as_owner: [makeOwnerRental({ id: 'r-a' }), makeOwnerRental({ id: 'r-b' })],
              summary: {
                to_pay: { count: 0, total: 0 },
                to_answer: { count: 1, owner_amount_total: 63750 },
                keys_today: [],
              },
            }),
          ),
        ),
      );
      await renderBadge();

      await waitFor(() => expect(lastBadge()).toBe(1));
      expect(mockSetIconBadge).not.toHaveBeenCalledWith(2);
    });

    it('puts data.badge of a push on the icon', async () => {
      summaryOfApi(1, 0);
      await renderBadge();
      await waitFor(() => expect(lastBadge()).toBe(1));

      await receiveForegroundPush({
        title: 'Nouvelle demande',
        body: 'Koffi demande votre Corolla',
        data: { type: 'RENTAL_REQUEST_CREATED', screen: 'requests', rental_id: 'r-1', badge: '4' },
      });

      await waitFor(() => expect(lastBadge()).toBe(4));
    });

    it('never adds one to the number by itself when a push has no badge', async () => {
      summaryOfApi(1, 0);
      await renderBadge();
      await waitFor(() => expect(lastBadge()).toBe(1));

      await receiveForegroundPush({
        title: 'Argent envoyé',
        body: '63 750 F envoyés sur votre Wave',
        data: { type: 'PAYOUT_SENT', screen: 'rental', rental_id: 'r-1' },
      });

      expect(mockSetIconBadge).not.toHaveBeenCalledWith(2);
    });
  });

  describe('lowers the number when the action is done, even on another phone (D-020)', () => {
    it('lowers the number when GET /rentals/me says the action is done', async () => {
      summaryOfApi(0, 1);
      const queryClient = await renderBadge();
      await waitFor(() => expect(lastBadge()).toBe(1));

      // The request was answered here: the action invalidates the rentals.
      summaryOfApi(0, 0);
      await act(() =>
        queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() }),
      );

      await waitFor(() => expect(lastBadge()).toBe(0));
    });

    it('lowers the number on a silent BADGE_UPDATE sent after an action on another phone', async () => {
      summaryOfApi(0, 1);
      await renderBadge();
      await waitFor(() => expect(lastBadge()).toBe(1));

      await receiveForegroundPush({
        title: null,
        body: null,
        data: { type: 'BADGE_UPDATE', badge: '0' },
      });

      await waitFor(() => expect(lastBadge()).toBe(0));
    });

    it('reloads the rentals on a BADGE_UPDATE, so the Locations round follows', async () => {
      summaryOfApi(0, 1);
      await renderBadge();
      await waitFor(() => expect(lastBadge()).toBe(1));
      const before = requestsTo(requests, 'GET', '/rentals/me').length;

      summaryOfApi(0, 0);
      await receiveForegroundPush({
        title: null,
        body: null,
        data: { type: 'BADGE_UPDATE', badge: '0' },
      });

      await waitFor(() =>
        expect(requestsTo(requests, 'GET', '/rentals/me').length).toBeGreaterThan(before),
      );
    });
  });
});
