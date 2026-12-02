// No native Firebase module under Jest: Analytics records nothing.
export const getAnalytics = () => ({});
export const logEvent = async () => undefined;
export const logScreenView = async () => undefined;
export const setUserId = async () => undefined;
