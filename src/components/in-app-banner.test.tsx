import { render, screen, userEvent } from '@testing-library/react-native';

import { InAppBanner, type InAppNotification } from '@/components/in-app-banner';

const APPROVED: InAppNotification = {
  title: 'Kouassi a dit oui !',
  body: 'Payez 25 000 F pour garder la voiture',
  href: '/rentals/rental-7',
};

describe('12. Notifications and badge — InAppBanner', () => {
  describe('shows a notification as a small black banner on top while the app is open, without a phone notification', () => {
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

      await userEvent.setup().press(screen.getByRole('button', { name: /Kouassi a dit oui !/ }));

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

      await userEvent.setup().press(screen.getByRole('button', { name: /Kouassi a dit oui !/ }));

      expect(onPress).not.toHaveBeenCalled();
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });
  });
});
