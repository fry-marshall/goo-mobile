import {
  connectSocket,
  disconnectSocket,
  ensureSocketConnected,
  onRealtimeEvent,
  onSocketConnect,
} from '@/api/socket';
import { TEST_API_URL } from '@/test/envelope';

type Listener = (payload: unknown) => void;

const mockListeners = new Map<string, Listener[]>();
type FakeSocket = {
  on: jest.Mock<FakeSocket, [string, Listener]>;
  off: jest.Mock<FakeSocket, [string, Listener?]>;
  disconnect: jest.Mock;
  connected: boolean;
};

const mockSocket: FakeSocket = {
  on: jest.fn((event: string, listener: Listener): FakeSocket => {
    mockListeners.set(event, [...(mockListeners.get(event) ?? []), listener]);
    return mockSocket;
  }),
  off: jest.fn((event: string, listener?: Listener): FakeSocket => {
    mockListeners.set(
      event,
      (mockListeners.get(event) ?? []).filter((item) => listener && item !== listener),
    );
    return mockSocket;
  }),
  disconnect: jest.fn(),
  connected: true,
};
const mockIo = jest.fn((..._args: unknown[]) => mockSocket);

// socket.io-client talks to the API gateway (notifications.gateway.ts); its transport is not
// under test.
jest.mock(
  'socket.io-client',
  () => ({
    __esModule: true,
    io: (...args: unknown[]) => mockIo(...args),
    default: (...args: unknown[]) => mockIo(...args),
  }),
  {
    virtual: true,
  },
);

function serverEmits(event: string, payload: unknown) {
  (mockListeners.get(event) ?? []).forEach((listener) => listener(payload));
}

beforeEach(() => {
  mockListeners.clear();
});

afterEach(() => {
  try {
    disconnectSocket();
  } catch {
    // Not connected.
  }
});

describe('12. Notifications and badge — socket', () => {
  describe('joins the private room of the user on the API gateway', () => {
    it('connects to the API with the access token in handshake.auth.token', () => {
      connectSocket('access-token');

      expect(mockIo).toHaveBeenCalledTimes(1);
      const [url, options] = mockIo.mock.calls[0] ?? [];
      // The gateway listens on the root namespace of the API host.
      expect(new URL(String(url)).origin).toBe(new URL(TEST_API_URL).origin);
      expect(options).toEqual(expect.objectContaining({ auth: { token: 'access-token' } }));
    });

    it('disconnects on request', () => {
      connectSocket('access-token');

      disconnectSocket();

      expect(mockSocket.disconnect).toHaveBeenCalled();
    });
  });

  describe('gives the rental events of the socket (rental_notification) to the app', () => {
    it('calls the handler with the payload of rental_notification', () => {
      const handler = jest.fn();
      connectSocket('access-token');
      onRealtimeEvent(handler);

      serverEmits('rental_notification', {
        type: 'RENTAL_PAID',
        title: 'Koffi a payé',
        body: 'Vous recevez 63 750 F',
        data: { rental_id: 'rental-2' },
      });

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'RENTAL_PAID', data: { rental_id: 'rental-2' } }),
      );
    });

    it('stops calling the handler once unsubscribed', () => {
      const handler = jest.fn();
      connectSocket('access-token');
      const unsubscribe = onRealtimeEvent(handler);

      unsubscribe();
      serverEmits('rental_notification', { type: 'RENTAL_PAID' });

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('says when it (re)connects, and reconnects on demand', () => {
    it('calls the connect handlers on every connection', () => {
      const handler = jest.fn();
      connectSocket('access-token');
      onSocketConnect(handler);

      serverEmits('connect', undefined);

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('opens a new socket with the given token when it is down', () => {
      connectSocket('old-token');
      mockSocket.connected = false;
      mockIo.mockClear();

      ensureSocketConnected('new-token');

      expect(mockIo).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ auth: { token: 'new-token' } }),
      );
      mockSocket.connected = true;
    });

    it('keeps the socket when it is up', () => {
      connectSocket('access-token');
      mockIo.mockClear();

      ensureSocketConnected('access-token');

      expect(mockIo).not.toHaveBeenCalled();
    });
  });
});
