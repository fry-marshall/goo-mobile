// No native Firebase module under Jest: messaging answers as a phone where notifications were
// never allowed. Tests of push behavior mock src/features/notifications/push.ts instead.
const noop = () => undefined;

export const AuthorizationStatus = {
  NOT_DETERMINED: -1,
  DENIED: 0,
  AUTHORIZED: 1,
  PROVISIONAL: 2,
  EPHEMERAL: 3,
} as const;

export const getMessaging = () => ({});
export const hasPermission = async () => AuthorizationStatus.NOT_DETERMINED;
export const requestPermission = async () => AuthorizationStatus.DENIED;
export const getToken = async () => '';
export const onTokenRefresh = () => noop;
export const onMessage = () => noop;
export const onNotificationOpenedApp = () => noop;
export const getInitialNotification = async () => null;
