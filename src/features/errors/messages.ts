import { ApiError, NETWORK_ERROR, TIMEOUT, UNKNOWN_ERROR } from '@/api/fetcher';

// Key: ApiError.code, i.e. the API's ErrorMessages key (WRONG_PIN, DAY_RENTED…) or the app
// codes NETWORK_ERROR, TIMEOUT and UNKNOWN_ERROR. Never keyed on the server message (D-041).
export type ErrorMessages = Readonly<Record<string, string>>;

export const COMMON_ERROR_MESSAGES: ErrorMessages = {
  [NETWORK_ERROR]: 'Pas de connexion. Vérifiez votre réseau, puis réessayez.',
  [TIMEOUT]: 'Le réseau est trop lent. Réessayez dans un instant.',
  [UNKNOWN_ERROR]: 'Un problème est survenu. Réessayez dans un instant.',
};

const FALLBACK = COMMON_ERROR_MESSAGES[UNKNOWN_ERROR] ?? '';

/** A simple French message for any error, never the raw server text. */
export function getErrorMessage(error: unknown, messages: ErrorMessages = {}): string {
  if (!(error instanceof ApiError)) return FALLBACK;
  return messages[error.code] ?? COMMON_ERROR_MESSAGES[error.code] ?? FALLBACK;
}
