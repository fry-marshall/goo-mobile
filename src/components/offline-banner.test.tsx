import { onlineManager } from '@tanstack/react-query';
import { act, screen, userEvent } from '@testing-library/react-native';
import { View } from 'react-native';

import { useUsersGetMe } from '@/api/generated/users/users';
import { Button } from '@/components/button';
import { OfflineBanner } from '@/components/offline-banner';
import { QueryState } from '@/components/query-state';
import { setupOnlineManager } from '@/features/network/online-manager';
import { renderWithProviders } from '@/test/render';
import { Text } from '@/components/text';

type NetInfoState = { isConnected: boolean | null; isInternetReachable: boolean | null };

const mockNetInfoListeners: ((state: NetInfoState) => void)[] = [];

// The device network status comes from NetInfo (expo-react-native skill, §4 and §7).
jest.mock(
  '@react-native-community/netinfo',
  () => {
    const addEventListener = jest.fn((listener: (state: NetInfoState) => void) => {
      mockNetInfoListeners.push(listener);
      return () => {
        const index = mockNetInfoListeners.indexOf(listener);
        if (index >= 0) mockNetInfoListeners.splice(index, 1);
      };
    });
    const fetch = jest.fn(async () => ({ isConnected: true, isInternetReachable: true }));
    return { __esModule: true, default: { addEventListener, fetch }, addEventListener, fetch };
  },
  { virtual: true },
);

function emitNetwork(state: NetInfoState) {
  mockNetInfoListeners.forEach((listener) => listener(state));
}

async function goOffline() {
  await act(() => onlineManager.setOnline(false));
}

async function goOnline() {
  await act(() => onlineManager.setOnline(true));
}

function Me() {
  const me = useUsersGetMe();
  return (
    <View>
      <OfflineBanner />
      <QueryState query={me} skeleton="header">
        {(user) => <Text>Bonjour {user.first_name}</Text>}
      </QueryState>
    </View>
  );
}

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('Common rules — OfflineBanner', () => {
  describe('shows the "Pas de connexion" banner when the network drops', () => {
    it('shows no banner while the phone is online', async () => {
      await renderWithProviders(<OfflineBanner />);

      expect(screen.queryByText('Pas de connexion')).not.toBeOnTheScreen();
    });

    it('shows the banner when the network drops, and hides it when it comes back', async () => {
      await renderWithProviders(<OfflineBanner />);

      await goOffline();
      expect(screen.getByText('Pas de connexion')).toBeOnTheScreen();

      await goOnline();
      expect(screen.queryByText('Pas de connexion')).not.toBeOnTheScreen();
    });

    it('follows the phone network status', async () => {
      const cleanup = setupOnlineManager();

      emitNetwork({ isConnected: false, isInternetReachable: false });
      expect(onlineManager.isOnline()).toBe(false);

      emitNetwork({ isConnected: true, isInternetReachable: true });
      expect(onlineManager.isOnline()).toBe(true);

      cleanup();
    });
  });

  describe('keeps the screens already loaded visible', () => {
    it('keeps the loaded content when the network drops and a refresh is asked', async () => {
      const { queryClient } = await renderWithProviders(<Me />);
      expect(await screen.findByText('Bonjour Awa')).toBeOnTheScreen();

      await goOffline();
      await act(() => queryClient.invalidateQueries());

      expect(screen.getByText('Pas de connexion')).toBeOnTheScreen();
      expect(screen.getByText('Bonjour Awa')).toBeOnTheScreen();
      expect(screen.queryByLabelText('Chargement')).not.toBeOnTheScreen();
    });
  });

  describe('makes the buttons that send something wait for the network', () => {
    it('disables a sending button while offline and enables it again when back online', async () => {
      await renderWithProviders(
        <Button label="Envoyer la demande" needsNetwork onPress={jest.fn()} />,
      );
      expect(screen.getByRole('button', { name: 'Envoyer la demande' })).toBeEnabled();

      await goOffline();
      expect(screen.getByRole('button', { name: 'Envoyer la demande' })).toBeDisabled();

      await goOnline();
      expect(screen.getByRole('button', { name: 'Envoyer la demande' })).toBeEnabled();
    });

    it('sends nothing when a sending button is pressed offline', async () => {
      const user = userEvent.setup();
      const onPress = jest.fn();
      await renderWithProviders(
        <Button label="Envoyer la demande" needsNetwork onPress={onPress} />,
      );

      await goOffline();
      await user.press(screen.getByRole('button', { name: 'Envoyer la demande' }));

      expect(onPress).not.toHaveBeenCalled();
    });

    it('sends when a sending button is pressed online', async () => {
      const user = userEvent.setup();
      const onPress = jest.fn();
      await renderWithProviders(
        <Button label="Envoyer la demande" needsNetwork onPress={onPress} />,
      );

      await user.press(screen.getByRole('button', { name: 'Envoyer la demande' }));

      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('keeps a button that sends nothing usable offline', async () => {
      await renderWithProviders(<Button label="Voir les voitures" onPress={jest.fn()} />);

      await goOffline();

      expect(screen.getByRole('button', { name: 'Voir les voitures' })).toBeEnabled();
    });
  });
});
