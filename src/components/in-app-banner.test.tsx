import { render as renderRaw, screen, userEvent } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { InAppBanner, type InAppNotification } from '@/components/in-app-banner';

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

/** The card reads the safe area, as under the root layout. */
function render(ui: ReactElement) {
  return renderRaw(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);
}

const APPROVED: InAppNotification = {
  title: 'Kouassi a dit oui !',
  body: 'Payez 25 000 F pour garder la voiture',
  href: '/rentals/rental-7',
};

describe('12. Notifications and badge — InAppBanner', () => {
  describe('shows a notification as the card from the bottom while the app is open, without a phone notification', () => {
    it('shows the title and the text of the notification', async () => {
      await render(
        <InAppBanner notification={APPROVED} onPress={jest.fn()} onDismiss={jest.fn()} />,
      );

      expect(screen.getByText(/Kouassi a dit oui !/)).toBeOnTheScreen();
      expect(screen.getByText(/Payez 25 000 F pour garder la voiture/)).toBeOnTheScreen();
    });

    it('shows nothing without a notification', async () => {
      await render(<InAppBanner notification={null} onPress={jest.fn()} onDismiss={jest.fn()} />);

      expect(screen.queryByText(/Kouassi/)).not.toBeOnTheScreen();
      expect(screen.queryByRole('button')).not.toBeOnTheScreen();
      expect(screen.queryByText('InAppBanner')).not.toBeOnTheScreen();
    });
  });

  describe('opens the screen of the notification when touched', () => {
    it('gives the screen of the notification when touched', async () => {
      const onPress = jest.fn();
      await render(<InAppBanner notification={APPROVED} onPress={onPress} onDismiss={jest.fn()} />);

      await userEvent.setup().press(screen.getByRole('button', { name: 'Voir' }));

      expect(onPress).toHaveBeenCalledWith('/rentals/rental-7');
    });

    it('closes a notification that opens no screen when touched', async () => {
      const onPress = jest.fn();
      const onDismiss = jest.fn();
      await render(
        <InAppBanner
          notification={{ ...APPROVED, href: null }}
          onPress={onPress}
          onDismiss={onDismiss}
        />,
      );

      await userEvent.setup().press(screen.getByRole('button', { name: "D'accord" }));

      expect(onPress).not.toHaveBeenCalled();
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('closes with « Plus tard » without opening the screen', async () => {
      const onPress = jest.fn();
      const onDismiss = jest.fn();
      await render(<InAppBanner notification={APPROVED} onPress={onPress} onDismiss={onDismiss} />);

      await userEvent.setup().press(screen.getByRole('button', { name: 'Plus tard' }));

      expect(onPress).not.toHaveBeenCalled();
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });
  });
});
