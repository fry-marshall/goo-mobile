import { configureFetcher, type ApiError } from '@/api/fetcher';
import { getAccessToken, useSessionStore } from '@/features/session/session-store';

// A wrong PIN (sign-in, PIN change) is a 401 too, but the session it answers stays valid.
const SESSION_KEPT_CODES = new Set(['WRONG_PIN']);

function onUnauthorized(error: ApiError): void {
  if (SESSION_KEPT_CODES.has(error.code)) return;
  useSessionStore.getState().lock();
}

/** Gives the fetcher the session token and clears the session on a 401. */
export function connectSessionToApi(): void {
  configureFetcher({ getToken: getAccessToken, onUnauthorized });
}
