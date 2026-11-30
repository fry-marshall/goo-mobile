import { waitFor } from '@testing-library/react-native';

type PreferencesModule = typeof import('@/features/preferences/preferences-store');

// What the phone keeps between two launches, in memory. Outside the factories so a new
// launch (a fresh module registry) finds what the previous one saved. The store may use
// either storage (builder's choice); both are mocked.
const mockSecureValues = new Map<string, string>();
const mockAsyncValues = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockSecureValues.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockSecureValues.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockSecureValues.delete(key);
  }),
}));

jest.mock(
  '@react-native-async-storage/async-storage',
  () => {
    const storage = {
      getItem: jest.fn(async (key: string) => mockAsyncValues.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        mockAsyncValues.set(key, value);
      }),
      removeItem: jest.fn(async (key: string) => {
        mockAsyncValues.delete(key);
      }),
      clear: jest.fn(async () => mockAsyncValues.clear()),
    };
    return { __esModule: true, default: storage, ...storage };
  },
  { virtual: true },
);

/** Loads the store as a new launch of the app would. */
function launch(): PreferencesModule['usePreferencesStore'] {
  let store: PreferencesModule['usePreferencesStore'] | undefined;
  jest.isolateModules(() => {
    store = jest.requireActual<PreferencesModule>(
      '@/features/preferences/preferences-store',
    ).usePreferencesStore;
  });
  if (!store) throw new Error('preferences store not loaded');
  return store;
}

/** Lets the store write to the phone storage. */
async function settle() {
  for (let i = 0; i < 5; i += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

beforeEach(() => {
  mockSecureValues.clear();
  mockAsyncValues.clear();
});

describe('Common rules — preferences', () => {
  it('starts with nothing seen or offered on a first launch', async () => {
    const store = launch();
    await settle();

    expect(store.getState()).toEqual(
      expect.objectContaining({
        locationIntroSeen: false,
        biometricsOffered: false,
        identityOffered: false,
        reminderShownFor: null,
      }),
    );
  });

  it('keeps the preferences between two launches of the app', async () => {
    const first = launch();
    first.getState().setLocationIntroSeen();
    first.getState().setBiometricsOffered();
    first.getState().setIdentityOffered();
    first.getState().setReminderShownFor('rental-1:approved');
    await settle();

    const second = launch();

    await waitFor(() =>
      expect(second.getState()).toEqual(
        expect.objectContaining({
          locationIntroSeen: true,
          biometricsOffered: true,
          identityOffered: true,
          reminderShownFor: 'rental-1:approved',
        }),
      ),
    );
  });

  it('keeps one preference set alone, leaving the others at their default', async () => {
    const first = launch();
    first.getState().setLocationIntroSeen();
    await settle();

    const second = launch();

    await waitFor(() => expect(second.getState().locationIntroSeen).toBe(true));
    expect(second.getState().biometricsOffered).toBe(false);
  });
});
