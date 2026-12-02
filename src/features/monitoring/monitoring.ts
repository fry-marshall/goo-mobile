import type * as AnalyticsModule from '@react-native-firebase/analytics';
import type * as CrashlyticsModule from '@react-native-firebase/crashlytics';

import { ApiError } from '@/api/fetcher';

// Firebase Crashlytics (crashes and errors) and Analytics (screens and the main steps).
// Nothing personal is sent: no name, no phone number, no amount, only the account id.
// A build without the Firebase files must still work, so every call is guarded.

type Params = Readonly<Record<string, string | number>>;

// Loaded on first use: a development build made before these modules still opens.
function analytics(): typeof AnalyticsModule {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy native module
  return require('@react-native-firebase/analytics') as typeof AnalyticsModule;
}

function crashlytics(): typeof CrashlyticsModule {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy native module
  return require('@react-native-firebase/crashlytics') as typeof CrashlyticsModule;
}

function safely(run: () => unknown) {
  try {
    const result = run();
    if (result instanceof Promise) result.catch(() => undefined);
  } catch {
    // No Firebase in this build (or under Jest): nothing to send.
  }
}

// A developer's phone does not count in the figures.
const ANALYTICS_ON = !__DEV__;

export function trackEvent(name: string, params?: Params) {
  if (!ANALYTICS_ON) return;
  safely(() => {
    const { getAnalytics, logEvent } = analytics();
    return logEvent(getAnalytics(), name, params);
  });
}

/** "/rentals/[id]": the route, never the ids in it. */
export function trackScreen(route: string) {
  if (!ANALYTICS_ON) return;
  safely(() => {
    const { getAnalytics, logScreenView } = analytics();
    return logScreenView(getAnalytics(), { screen_name: route, screen_class: route });
  });
}

/** The account id on the crash reports and the events; null after sign-out. */
export function identify(userId: string | null) {
  safely(() => {
    const { getAnalytics, setUserId } = analytics();
    return setUserId(getAnalytics(), userId);
  });
  safely(() => {
    const { getCrashlytics, setUserId } = crashlytics();
    return setUserId(getCrashlytics(), userId ?? '');
  });
}

export function reportError(error: unknown, where: string) {
  safely(() => {
    const { getCrashlytics, log, recordError } = crashlytics();
    const instance = getCrashlytics();
    log(instance, where);
    recordError(instance, error instanceof Error ? error : new Error(String(error)), where);
  });
}

/** Server errors and unknown errors are worth a report; a wrong PIN or a busy day are not. */
export function isReportable(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  return error.status >= 500;
}
