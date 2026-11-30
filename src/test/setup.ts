type FetchGlobals = Record<string, unknown>;

const nodeGlobals = (globalThis as { __NODE_FETCH_GLOBALS__?: FetchGlobals })
  .__NODE_FETCH_GLOBALS__;
for (const [name, value] of Object.entries(nodeGlobals ?? {})) {
  if (value !== undefined) {
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
}

/* eslint-disable import/first -- MSW must load after Node's fetch is put back. */
import { server } from '@/test/server';
import { TEST_API_URL } from '@/test/envelope';

process.env.EXPO_PUBLIC_API_URL = TEST_API_URL;

// The first fetch sets up state that later fetches reuse. Made under the fake timers of a test
// (expo-router's renderRouter turns them on), that state waits on a clock the next test drops,
// and every later fetch of the file hangs. One fetch under real timers avoids it.
beforeAll(async () => {
  server.listen({ onUnhandledFrame: 'error' });
  await fetch(`${TEST_API_URL}/vehicles/latest`).then((response) => response.text());
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
