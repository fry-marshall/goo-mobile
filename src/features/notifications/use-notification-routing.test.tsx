import { act, renderHook } from '@testing-library/react-native';

import { onRealtimeEvent, type RealtimeEvent } from '@/api/socket';
import { onForegroundPush, type PushMessage } from '@/features/notifications/push';
import { useNotificationRouting } from '@/features/notifications/use-notification-routing';

jest.mock('@/features/notifications/push', () => ({
  getInitialPush: jest.fn(async () => null),
  onPushOpened: jest.fn(() => () => undefined),
  onForegroundPush: jest.fn(() => () => undefined),
}));

jest.mock('@/api/socket', () => ({
  onRealtimeEvent: jest.fn(() => () => undefined),
}));

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/features/notifications/use-navigation-ready', () => ({
  useNavigationReady: () => true,
}));

const PAID: RealtimeEvent = {
  type: 'RENTAL_PAID',
  title: 'Awa a payé',
  body: 'Votre RAV4 est réservé du 3 au 5 déc.',
  data: { screen: 'rental', rental_id: 'rental-1' },
};

function socketListener(): (event: RealtimeEvent) => void {
  const listener = jest.mocked(onRealtimeEvent).mock.calls.at(-1)?.[0];
  if (!listener) throw new Error('No socket listener');
  return listener;
}

describe('in-app banner from the socket (Shallmar, 2/12: "ça ne pop pas dans l\'app de l\'autre")', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows the news of the socket, as a push in the foreground would', async () => {
    const { result } = await renderHook(() => useNotificationRouting());

    await act(() => socketListener()(PAID));

    expect(result.current.notification).toEqual(
      expect.objectContaining({ title: 'Awa a payé', body: PAID.body }),
    );
    expect(result.current.notification?.href).toEqual(expect.stringContaining('rental-1'));
  });

  it('shows the same news once when the push and the socket both bring it', async () => {
    const { result } = await renderHook(() => useNotificationRouting());
    const push = jest.mocked(onForegroundPush).mock.calls.at(-1)?.[0];
    const message: PushMessage = {
      title: PAID.title ?? null,
      body: PAID.body ?? null,
      data: { type: PAID.type, screen: 'rental', rental_id: 'rental-1' },
    };

    await act(() => socketListener()(PAID));
    await act(() => result.current.onDismiss());
    await act(() => push?.(message));

    expect(result.current.notification).toBeNull();
  });
});
