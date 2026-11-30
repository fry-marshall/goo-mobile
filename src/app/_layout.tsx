import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { queryClient } from '@/api/query-client';
import { useSessionStore } from '@/features/session/session-store';

// The splash stays until the session is read, so no wrong screen flashes and deep links wait.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const status = useSessionStore((state) => state.status);
  const hydrate = useSessionStore((state) => state.hydrate);

  useEffect(() => {
    hydrate().catch(() => useSessionStore.setState({ status: 'signedOut' }));
  }, [hydrate]);

  useEffect(() => {
    if (status !== 'hydrating') void SplashScreen.hideAsync();
  }, [status]);

  if (status === 'hydrating') return null;

  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={status !== 'locked'}>
          <Stack.Screen name="(public)" />
          <Stack.Protected guard={status === 'signedOut'}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={status === 'signedIn'}>
            <Stack.Screen name="(private)" />
          </Stack.Protected>
        </Stack.Protected>
        <Stack.Protected guard={status === 'locked'}>
          <Stack.Screen name="unlock" />
        </Stack.Protected>
        <Stack.Screen name="+not-found" />
      </Stack>
    </QueryClientProvider>
  );
}
