import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { renderRouter, type MockContextConfig } from 'expo-router/testing-library';
import type { ReactNode } from 'react';

import { useSessionStore, type SessionProfile } from '@/features/session/session-store';
import { createTestQueryClient } from '@/test/render';
import { server } from '@/test/server';

type RenderRoutesOptions = { initialUrl?: string; queryClient?: QueryClient };

/** Renders these routes (path → component) with the providers, starting at initialUrl. */
export async function renderRoutes(
  routes: MockContextConfig,
  { initialUrl = '/', queryClient = createTestQueryClient() }: RenderRoutesOptions = {},
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  const result = await renderRouter(routes, { initialUrl, wrapper: Wrapper });
  return { queryClient, ...result };
}

export const AWA_PROFILE: SessionProfile = { phone: '+2250707123456', displayName: 'Awa' };

export function setSignedIn(profile: SessionProfile = AWA_PROFILE): void {
  useSessionStore.setState({
    status: 'signedIn',
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    profile,
  });
}

export function setSignedOut(): void {
  useSessionStore.setState({
    status: 'signedOut',
    accessToken: null,
    refreshToken: null,
    profile: null,
  });
}

export type TrackedRequest = { method: string; url: URL };

/** Every request the app sends during each test, in order. Call it at the top of a test file. */
export function trackRequests(): TrackedRequest[] {
  const requests: TrackedRequest[] = [];
  const listener = ({ request }: { request: Request }) => {
    requests.push({ method: request.method, url: new URL(request.url) });
  };
  beforeAll(() => server.events.on('request:start', listener));
  beforeEach(() => {
    requests.length = 0;
  });
  afterAll(() => server.events.removeListener('request:start', listener));
  return requests;
}

export function requestsTo(requests: readonly TrackedRequest[], method: string, path: string) {
  return requests.filter((request) => request.method === method && request.url.pathname === path);
}
