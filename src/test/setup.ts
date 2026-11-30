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

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
