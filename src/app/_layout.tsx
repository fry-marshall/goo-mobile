import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { type ErrorBoundaryProps, Stack, useRootNavigationState, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { queryClient } from '@/api/query-client';
import { ErrorState } from '@/components/error-state';
import { InAppBanner } from '@/components/in-app-banner';
import { OfflineBanner } from '@/components/offline-banner';
import { StagingBadge } from '@/components/staging-badge';
import { Toast } from '@/components/toast';
import { reportError } from '@/features/monitoring/monitoring';
import { useScreenTracking } from '@/features/monitoring/use-screen-tracking';
import { setupAppFocus } from '@/features/network/app-focus';
import { setupOnlineManager } from '@/features/network/online-manager';
import { useAppBadge } from '@/features/notifications/badge';
import { useNotificationsOffer } from '@/features/notifications/use-notifications-offer';
import { useNotificationRouting } from '@/features/notifications/use-notification-routing';
import { usePendingReminder } from '@/features/notifications/use-pending-reminder';
import { usePushToken } from '@/features/notifications/use-push-token';
import { useRealtime } from '@/features/realtime/use-realtime';
import { connectSessionToApi } from '@/features/session/session-api';
import { useSessionStore } from '@/features/session/session-store';
import { useStartup } from '@/features/startup/use-startup';
import { fontFamily } from '@/theme';

// The splash stays until the session is read, so no wrong screen flashes and deep links wait.
void SplashScreen.preventAutoHideAsync();
connectSessionToApi();
setupOnlineManager();
setupAppFocus();

// Instrument Sans, one file per weight (see components/text.tsx).
const FONTS = {
  [fontFamily.regular]: require('../../assets/fonts/InstrumentSans_400Regular.ttf'),
  [fontFamily.medium]: require('../../assets/fonts/InstrumentSans_500Medium.ttf'),
  [fontFamily.semibold]: require('../../assets/fonts/InstrumentSans_600SemiBold.ttf'),
  [fontFamily.bold]: require('../../assets/fonts/InstrumentSans_700Bold.ttf'),
};

/** Push, icon badge, realtime and the reminder: mounted under the query client. */
function Notifications() {
  const banner = useNotificationRouting();
  usePushToken();
  useAppBadge();
  useRealtime();
  usePendingReminder();
  useNotificationsOffer();
  return <InAppBanner {...banner} />;
}

/** A screen that crashes: the error goes to Crashlytics and the person can try again. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    reportError(error, 'render');
  }, [error]);
  return (
    <SafeAreaView style={styles.crashed}>
      <ErrorState
        message="Un problème est survenu. Réessayez dans un instant."
        onRetry={() => void retry()}
      />
    </SafeAreaView>
  );
}

export default function RootLayout() {
  const status = useSessionStore((state) => state.status);
  // A font that fails to load falls back to the system font: never block the app on it.
  const [fontsLoaded, fontError] = useFonts(FONTS);
  const fontsReady = fontsLoaded || !!fontError;
  const hydrate = useSessionStore((state) => state.hydrate);

  useEffect(() => {
    hydrate().catch(() => useSessionStore.setState({ status: 'signedOut' }));
  }, [hydrate]);

  const { splashDone, showLocationIntro } = useStartup();
  const router = useRouter();
  const navigationReady = !!useRootNavigationState()?.key;
  useScreenTracking();
  const introShown = useRef(false);

  // The logo stays until the session is read, and 2 s at most.
  useEffect(() => {
    if (fontsReady && (status !== 'hydrating' || splashDone)) void SplashScreen.hideAsync();
  }, [fontsReady, status, splashDone]);

  // First opening only: the location screen over the home screen (a locked account unlocks first).
  useEffect(() => {
    if (!navigationReady || introShown.current) return;
    if (status === 'hydrating' || status === 'locked' || !showLocationIntro) return;
    introShown.current = true;
    router.push('/location-intro');
  }, [navigationReady, status, showLocationIntro, router]);

  if (status === 'hydrating' || !fontsReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <KeyboardProvider>
        <View style={styles.root}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={status === 'locked'}>
              <Stack.Screen name="unlock" />
            </Stack.Protected>
            <Stack.Protected guard={status !== 'locked'}>
              <Stack.Screen name="(public)" />
              <Stack.Protected guard={status === 'signedIn'}>
                <Stack.Screen name="(private)" />
              </Stack.Protected>
            </Stack.Protected>
            {/* Locked, "Code oublié ?" goes through the SMS code and the new PIN screens. */}
            <Stack.Protected guard={status === 'signedOut' || status === 'locked'}>
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
            <Stack.Screen name="+not-found" />
          </Stack>
          <SafeAreaView edges={['top']} pointerEvents="none" style={styles.banner}>
            <OfflineBanner />
          </SafeAreaView>
          <Notifications />
          <Toast />
          <StagingBadge />
        </View>
      </KeyboardProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  crashed: { flex: 1, justifyContent: 'center', padding: 24 },
  banner: { position: 'absolute', top: 0, left: 0, right: 0 },
});
