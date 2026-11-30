import { act, render, screen } from '@testing-library/react-native';

import { Toast, showToast, useToastStore } from '@/components/toast';

beforeEach(() => {
  jest.useFakeTimers();
  useToastStore.setState({ message: null });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Common rules — Toast', () => {
  describe('shows a small message at the bottom for 2 s after a successful action', () => {
    it('shows the message of the action', async () => {
      await render(<Toast />);

      await act(() => showToast('Demande envoyée'));

      expect(screen.getByText('Demande envoyée')).toBeOnTheScreen();
    });

    it('shows nothing when no action succeeded', async () => {
      await render(<Toast />);

      expect(screen.queryByText('Demande envoyée')).not.toBeOnTheScreen();
    });

    it('hides the message after 2 s', async () => {
      await render(<Toast />);
      await act(() => showToast('Numéro ajouté'));

      await act(() => jest.advanceTimersByTime(1900));
      expect(screen.getByText('Numéro ajouté')).toBeOnTheScreen();

      await act(() => jest.advanceTimersByTime(200));
      expect(screen.queryByText('Numéro ajouté')).not.toBeOnTheScreen();
    });

    it('gives a new message its own 2 s', async () => {
      await render(<Toast />);
      await act(() => showToast('Demande envoyée'));
      await act(() => jest.advanceTimersByTime(1500));

      await act(() => showToast('Numéro ajouté'));
      await act(() => jest.advanceTimersByTime(1500));

      expect(screen.queryByText('Demande envoyée')).not.toBeOnTheScreen();
      expect(screen.getByText('Numéro ajouté')).toBeOnTheScreen();
    });
  });
});
