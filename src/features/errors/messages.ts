import { notImplemented } from '@/lib/not-implemented';

// Key: ApiError.code, i.e. the API's ErrorMessages key (WRONG_PIN, DAY_RENTED…) or the app
// codes NETWORK_ERROR, TIMEOUT and UNKNOWN_ERROR. Never keyed on the server message.
export type ErrorMessages = Readonly<Record<string, string>>;

export const COMMON_ERROR_MESSAGES: ErrorMessages = {};

/** A simple French message for any error, never the raw server text. */
export function getErrorMessage(_error: unknown, _messages?: ErrorMessages): string {
  return notImplemented('getErrorMessage');
}
