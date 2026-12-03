import { act, screen, userEvent } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { View } from 'react-native';

import { InAppBanner } from '@/components/in-app-banner';
import { notificationHref } from '@/features/notifications/notification-routes';
import {
  getInitialPush,
  onForegroundPush,
  onPushOpened,
  type PushMessage,
} from '@/features/notifications/push';
import { useNotificationRouting } from '@/features/notifications/use-notification-routing';
import { useSessionStore } from '@/features/session/session-store';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { Text } from '@/components/text';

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

const mockGetInitialPush = jest.mocked(getInitialPush);
const mockOnPushOpened = jest.mocked(onPushOpened);
const mockOnForegroundPush = jest.mocked(onForegroundPush);

function NotificationsLayout() {
  const banner = useNotificationRouting();
  return (
    <View style={{ flex: 1 }}>
      <Slot />
      <InAppBanner {...banner} />
    </View>
  );
}

const ROUTES = {
  _layout: NotificationsLayout,
  index: () => <Text>Accueil</Text>,
  'rentals/[id]/index': () => <Text>Ma location</Text>,
  'owner-rentals/[id]/index': () => <Text>Location de ma voiture</Text>,
  'requests/index': () => <Text>Demandes</Text>,
  'vehicles/[id]/index': () => <Text>Fiche voiture</Text>,
};

const APPROVED: PushMessage = {
  title: 'Kouassi a dit oui !',
  body: 'Payez 25 000 F pour garder la voiture',
  data: {
    type: 'RENTAL_REQUEST_APPROVED',
    screen: 'rental',
    rental_id: 'rental-7',
    vehicle_id: 'vehicle-corolla',
  },
};

function setSessionStatus(status: 'hydrating' | 'locked') {
  useSessionStore.setState({
    status,
    accessToken: null,
    refreshToken: status === 'locked' ? 'refresh-token' : null,
    profile: status === 'locked' ? { phone: '+2250707123456', displayName: 'Awa' } : null,
  });
}

describe('12. Notifications and badge — notification routes', () => {
  describe('opens the screen given by data.screen (the rental, the requests, the car page)', () => {
    it('opens the rental of the renter for screen rental', () => {
      expect(notificationHref(APPROVED.data)).toBe('/rentals/rental-7');
    });

    it.each(['RENTAL_PAYMENT_REMINDER', 'RENTAL_START_REMINDER', 'RENTAL_REQUEST_REJECTED'])(
      'opens the rental of the renter for %s',
      (type) => {
        expect(notificationHref({ type, screen: 'rental', rental_id: 'rental-7' })).toBe(
          '/rentals/rental-7',
        );
      },
    );

    it.each(['RENTAL_PAID', 'PAYOUT_SENT'])(
      'opens the rental of the owner for %s, a push sent to the owner',
      (type) => {
        expect(notificationHref({ type, screen: 'rental', rental_id: 'rental-7' })).toBe(
          '/owner-rentals/rental-7',
        );
      },
    );

    it('opens the requests for screen requests', () => {
      expect(
        notificationHref({ type: 'RENTAL_REQUEST_CREATED', screen: 'requests', rental_id: 'r-1' }),
      ).toBe('/requests');
    });

    it('opens the car page for screen vehicle', () => {
      expect(
        notificationHref({
          type: 'VEHICLE_APPROVED',
          screen: 'vehicle',
          vehicle_id: 'vehicle-corolla',
        }),
      ).toBe('/vehicles/vehicle-corolla');
    });

    it('opens nothing without a screen, or without the id it needs', () => {
      expect(notificationHref({ type: 'BADGE_UPDATE' })).toBeNull();
      expect(notificationHref({ type: 'RENTAL_REQUEST_APPROVED', screen: 'rental' })).toBeNull();
      expect(notificationHref({ type: 'VEHICLE_APPROVED', screen: 'vehicle' })).toBeNull();
    });
  });

  describe('opens it after the session is read, app killed, in the background or open', () => {
    it('app killed: opens the screen of the touched notification', async () => {
      setSignedIn();
      mockGetInitialPush.mockResolvedValueOnce(APPROVED);
      const app = await renderRoutes(ROUTES, { initialUrl: '/' });

      expect(await screen.findByText('Ma location')).toBeOnTheScreen();
      expect(app).toHavePathname('/rentals/rental-7');
    });

    it('app killed: waits for the session to be read before opening it', async () => {
      setSessionStatus('hydrating');
      mockGetInitialPush.mockResolvedValueOnce(APPROVED);
      const app = await renderRoutes(ROUTES, { initialUrl: '/' });

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(mockGetInitialPush).toHaveBeenCalled();
      expect(app).toHavePathname('/');

      await act(async () => setSignedIn());

      expect(await screen.findByText('Ma location')).toBeOnTheScreen();
      expect(app).toHavePathname('/rentals/rental-7');
    });

    it('app killed on a locked account: opens it once the account is unlocked', async () => {
      setSessionStatus('locked');
      mockGetInitialPush.mockResolvedValueOnce(APPROVED);
      const app = await renderRoutes(ROUTES, { initialUrl: '/' });

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(app).toHavePathname('/');

      await act(async () => setSignedIn());

      expect(await screen.findByText('Ma location')).toBeOnTheScreen();
    });

    it('in the background: opens the screen of the touched notification', async () => {
      setSignedIn();
      const app = await renderRoutes(ROUTES, { initialUrl: '/' });
      await screen.findByText('Accueil');
      const opened = mockOnPushOpened.mock.calls[0]?.[0];
      expect(opened).toBeDefined();

      await act(async () =>
        opened?.({
          title: 'Nouvelle demande',
          body: 'Koffi demande votre Corolla',
          data: { type: 'RENTAL_REQUEST_CREATED', screen: 'requests', rental_id: 'rental-2' },
        }),
      );

      expect(await screen.findByText('Demandes')).toBeOnTheScreen();
      expect(app).toHavePathname('/requests');
    });

    it('open: shows the card from the bottom, and « Voir » opens its screen', async () => {
      setSignedIn();
      const app = await renderRoutes(ROUTES, { initialUrl: '/' });
      await screen.findByText('Accueil');
      const received = mockOnForegroundPush.mock.calls[0]?.[0];
      expect(received).toBeDefined();

      await act(async () => received?.(APPROVED));

      expect(await screen.findByText(/Kouassi a dit oui !/)).toBeOnTheScreen();
      expect(screen.getByText(/Payez 25 000 F pour garder la voiture/)).toBeOnTheScreen();
      expect(app).toHavePathname('/');

      await userEvent.setup().press(screen.getByRole('button', { name: 'Voir' }));

      expect(await screen.findByText('Ma location')).toBeOnTheScreen();
      expect(app).toHavePathname('/rentals/rental-7');
    });

    it('open: a silent BADGE_UPDATE shows no banner', async () => {
      setSignedIn();
      await renderRoutes(ROUTES, { initialUrl: '/' });
      await screen.findByText('Accueil');
      const received = mockOnForegroundPush.mock.calls[0]?.[0];

      await act(async () =>
        received?.({ title: null, body: null, data: { type: 'BADGE_UPDATE', badge: '0' } }),
      );

      expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
      expect(screen.queryByText(/BADGE_UPDATE/)).not.toBeOnTheScreen();
    });
  });
});
