import { act, screen, userEvent } from '@testing-library/react-native';
import { router as appRouter } from 'expo-router';

import NotificationsIntroRoute from '@/app/(private)/notifications-intro';
import { useNotificationsOfferStore } from '@/features/notifications/notifications-offer-store';
import { requestPushPermission } from '@/features/notifications/push';
import { useNotificationsOffer } from '@/features/notifications/use-notifications-offer';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { Text } from '@/components/text';

jest.mock('@/features/notifications/push', () => ({
  getPushToken: jest.fn(async () => 'fcm-token-awa'),
  getPushPermissionState: jest.fn(async () => 'ask'),
  requestPushPermission: jest.fn(async () => true),
  onPushTokenRefresh: jest.fn(() => () => undefined),
}));

const mockRequestPushPermission = jest.mocked(requestPushPermission);

function Home() {
  useNotificationsOffer();
  return <Text>Accueil</Text>;
}

function Photos() {
  useNotificationsOffer();
  return <Text>Photos</Text>;
}

const ROUTES = {
  index: Home,
  'vehicles/new/photos': Photos,
  'notifications-intro': NotificationsIntroRoute,
};

beforeEach(() => {
  setSignedIn();
  usePreferencesStore.getState().reset();
  useNotificationsOfferStore.getState().clear();
});

describe('12. Notifications and badge — NotificationsIntroScreen', () => {
  it('opens over the home screen once the rental request has landed there', async () => {
    const router = await renderRoutes(ROUTES, { initialUrl: '/' });

    await act(async () => useNotificationsOfferStore.getState().offer('rental'));

    expect(
      await screen.findByRole('header', { name: 'Soyez prévenu tout de suite' }),
    ).toBeOnTheScreen();
    expect(router.getPathname()).toBe('/notifications-intro');
    expect(useNotificationsOfferStore.getState().pending).toBeNull();
  });

  it('waits for the photos step before opening after a new car', async () => {
    const router = await renderRoutes(ROUTES, { initialUrl: '/' });

    await act(async () => useNotificationsOfferStore.getState().offer('vehicle'));
    expect(router.getPathname()).toBe('/');

    await act(async () => appRouter.push('/vehicles/new/photos'));

    expect(await screen.findByText('Une nouvelle demande pour votre voiture.')).toBeOnTheScreen();
  });

  it('tells the renter why: the owner answer, the payment, the reminder', async () => {
    await renderRoutes(ROUTES, { initialUrl: '/notifications-intro?for=rental' });

    expect(screen.getByText('Le propriétaire a dit oui : vous pouvez payer.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Activer les notifications' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Plus tard' })).toBeOnTheScreen();
  });

  it('tells the owner a request is cancelled without an answer in 24 h', async () => {
    await renderRoutes(ROUTES, { initialUrl: '/notifications-intro?for=vehicle' });

    expect(screen.getByText(/Sans réponse en 24 h, sa demande est annulée/)).toBeOnTheScreen();
  });

  it('"Activer les notifications" opens the phone prompt, then closes for good', async () => {
    const user = userEvent.setup();
    await renderRoutes(ROUTES, { initialUrl: '/' });
    await act(async () => useNotificationsOfferStore.getState().offer('rental'));
    await screen.findByRole('header', { name: 'Soyez prévenu tout de suite' });

    await user.press(screen.getByRole('button', { name: 'Activer les notifications' }));

    expect(mockRequestPushPermission).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Accueil')).toBeOnTheScreen();
    expect(usePreferencesStore.getState().notificationsIntroSeen).toBe(true);
  });

  it('"Plus tard" closes without the phone prompt and is not offered again', async () => {
    const user = userEvent.setup();
    await renderRoutes(ROUTES, { initialUrl: '/' });
    await act(async () => useNotificationsOfferStore.getState().offer('rental'));
    await screen.findByRole('header', { name: 'Soyez prévenu tout de suite' });

    await user.press(screen.getByRole('button', { name: 'Plus tard' }));

    expect(await screen.findByText('Accueil')).toBeOnTheScreen();
    expect(mockRequestPushPermission).not.toHaveBeenCalled();
    expect(usePreferencesStore.getState().notificationsIntroSeen).toBe(true);
  });
});
