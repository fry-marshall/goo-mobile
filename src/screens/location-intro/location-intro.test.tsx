import { act, renderHook, screen, userEvent } from '@testing-library/react-native';

import LocationIntroRoute from '@/app/(public)/location-intro';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { useStartup } from '@/features/startup/use-startup';
import { renderRoutes } from '@/test/routes';
import { Text } from '@/components/text';

type Permission = 'granted' | 'denied' | 'undetermined';

type LocationMock = {
  getForegroundPermissionsAsync: jest.Mock;
  requestForegroundPermissionsAsync: jest.Mock;
  getCurrentPositionAsync: jest.Mock;
};

const mockLocationState: { permission: Permission; answer: Permission } = {
  permission: 'undetermined',
  answer: 'granted',
};

// The phone's location permission and position (expo-location, expo-react-native skill §4).
jest.mock(
  'expo-location',
  () => {
    const response = () => ({
      status: mockLocationState.permission,
      granted: mockLocationState.permission === 'granted',
      canAskAgain: true,
      expires: 'never',
    });
    const position = async () => ({
      coords: { latitude: 5.3599, longitude: -3.9877, accuracy: 20 },
      timestamp: 0,
    });
    return {
      getForegroundPermissionsAsync: jest.fn(async () => response()),
      requestForegroundPermissionsAsync: jest.fn(async () => {
        mockLocationState.permission = mockLocationState.answer;
        return response();
      }),
      getCurrentPositionAsync: jest.fn(position),
      getLastKnownPositionAsync: jest.fn(position),
      Accuracy: { Lowest: 1, Low: 2, Balanced: 3, High: 4, Highest: 5, BestForNavigation: 6 },
      PermissionStatus: { GRANTED: 'granted', DENIED: 'denied', UNDETERMINED: 'undetermined' },
    };
  },
  { virtual: true },
);

const Location = jest.requireMock<LocationMock>('expo-location');

const ROUTES = {
  index: () => <Text>Accueil</Text>,
  'location-intro': LocationIntroRoute,
};

beforeEach(() => {
  mockLocationState.permission = 'undetermined';
  mockLocationState.answer = 'granted';
  jest.clearAllMocks();
  usePreferencesStore.getState().reset();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('1. Opening and visitor home — LocationIntroScreen', () => {
  describe('shows the logo for at most 2 s, then this screen on the first opening only', () => {
    it('ends the logo after 2 s at most', async () => {
      jest.useFakeTimers();
      const { result } = await renderHook(() => useStartup());

      await act(() => jest.advanceTimersByTime(2000));

      expect(result.current.splashDone).toBe(true);
    });

    it('shows the location screen on the first opening', async () => {
      const { result } = await renderHook(() => useStartup());

      expect(result.current.showLocationIntro).toBe(true);
    });

    it('does not show the location screen once it was seen', async () => {
      usePreferencesStore.getState().setLocationIntroSeen();

      const { result } = await renderHook(() => useStartup());

      expect(result.current.showLocationIntro).toBe(false);
    });
  });

  it('says "Voir les voitures près de chez vous" with "Autoriser ma position" and "Plus tard"', async () => {
    await renderRoutes(ROUTES, { initialUrl: '/location-intro' });

    expect(
      screen.getByRole('header', { name: 'Voir les voitures près de chez vous' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Autoriser ma position' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Plus tard' })).toBeOnTheScreen();
  });

  describe('"Autoriser ma position" opens the real permission request of the phone', () => {
    it('asks the phone for the location, then goes to the home screen', async () => {
      const user = userEvent.setup();
      const router = await renderRoutes(ROUTES, { initialUrl: '/location-intro' });

      await user.press(screen.getByRole('button', { name: 'Autoriser ma position' }));

      expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/');
    });

    it('goes to the home screen without an error message when the user refuses', async () => {
      mockLocationState.answer = 'denied';
      const user = userEvent.setup();
      const router = await renderRoutes(ROUTES, { initialUrl: '/location-intro' });

      await user.press(screen.getByRole('button', { name: 'Autoriser ma position' }));

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/');
      expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
    });

    it('is not shown again after the answer', async () => {
      const user = userEvent.setup();
      await renderRoutes(ROUTES, { initialUrl: '/location-intro' });

      await user.press(screen.getByRole('button', { name: 'Autoriser ma position' }));
      await screen.findByText('Accueil');

      expect(usePreferencesStore.getState().locationIntroSeen).toBe(true);
    });
  });

  describe('"Plus tard" goes to the home screen', () => {
    it('goes to the home screen without asking the phone', async () => {
      const user = userEvent.setup();
      const router = await renderRoutes(ROUTES, { initialUrl: '/location-intro' });

      await user.press(screen.getByRole('button', { name: 'Plus tard' }));

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/');
      expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    });

    it('is not shown again after "Plus tard"', async () => {
      const user = userEvent.setup();
      await renderRoutes(ROUTES, { initialUrl: '/location-intro' });

      await user.press(screen.getByRole('button', { name: 'Plus tard' }));
      await screen.findByText('Accueil');

      expect(usePreferencesStore.getState().locationIntroSeen).toBe(true);
      const { result } = await renderHook(() => useStartup());
      expect(result.current.showLocationIntro).toBe(false);
    });
  });
});
