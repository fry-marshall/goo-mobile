// No native Firebase module under Jest: Crashlytics records nothing.
export const getCrashlytics = () => ({});
export const log = () => undefined;
export const recordError = () => undefined;
export const setUserId = async () => null;
