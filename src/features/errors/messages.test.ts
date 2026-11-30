import { http } from 'msw';

import { ApiError, NETWORK_ERROR, TIMEOUT, UNKNOWN_ERROR } from '@/api/fetcher';
import { authSignin } from '@/api/generated/auth/auth';
import { usersGetMe } from '@/api/generated/users/users';
import { COMMON_ERROR_MESSAGES, getErrorMessage } from '@/features/errors/messages';
import { connectSessionToApi } from '@/features/session/session-api';
import { useSessionStore } from '@/features/session/session-store';
import { api, fail, ok } from '@/test/envelope';
import { makeUser } from '@/test/factories/user';
import { authErrors } from '@/test/handlers/auth';
import { usersErrors } from '@/test/handlers/users';
import { server } from '@/test/server';

jest.mock('@/lib/secure-storage', () => ({
  ...jest.requireActual<typeof import('@/lib/secure-storage')>('@/lib/secure-storage'),
  getSecureItem: jest.fn(async () => null),
  setSecureItem: jest.fn(async () => undefined),
  deleteSecureItem: jest.fn(async () => undefined),
  clearSecureItems: jest.fn(async () => undefined),
}));

const RENTAL_MESSAGES = { DAY_RENTED: 'Ces jours sont déjà loués.' };

const AWA = { phone: '+2250707123456', displayName: 'Awa' };

function rejection(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error('expected the call to fail');
    },
    (error: unknown) => error,
  );
}

describe('Common rules — error messages', () => {
  describe('shows a simple French message for an API error, never the raw server text', () => {
    it('has a message for a network failure, a timeout and an unknown error', () => {
      for (const code of [NETWORK_ERROR, TIMEOUT, UNKNOWN_ERROR]) {
        expect(COMMON_ERROR_MESSAGES[code]).toEqual(expect.stringMatching(/\S/));
      }
    });

    it('shows the message of the error code', () => {
      const error = new ApiError(409, 'Some of these days are already rented', 'DAY_RENTED');

      expect(getErrorMessage(error, RENTAL_MESSAGES)).toBe('Ces jours sont déjà loués.');
    });

    it('reacts on the code, never on the server message', () => {
      const first = new ApiError(409, 'Some of these days are already rented', 'DAY_RENTED');
      const second = new ApiError(409, 'Autre texte du serveur', 'DAY_RENTED');

      expect(getErrorMessage(second, RENTAL_MESSAGES)).toBe(
        getErrorMessage(first, RENTAL_MESSAGES),
      );
    });

    it('shows the common message when the code is unknown, never the server text', () => {
      const error = new ApiError(400, 'Texte brut du serveur', 'SOMETHING_NEW');

      const message = getErrorMessage(error, RENTAL_MESSAGES);

      expect(message).toBe(COMMON_ERROR_MESSAGES[UNKNOWN_ERROR]);
      expect(message).not.toContain('Texte brut du serveur');
    });

    it('falls back on the common messages for a network failure or a timeout', () => {
      expect(getErrorMessage(new ApiError(0, '', NETWORK_ERROR), RENTAL_MESSAGES)).toBe(
        COMMON_ERROR_MESSAGES[NETWORK_ERROR],
      );
      expect(getErrorMessage(new ApiError(0, '', TIMEOUT))).toBe(COMMON_ERROR_MESSAGES[TIMEOUT]);
    });

    it('shows the unknown error message for an error that does not come from the API', () => {
      expect(getErrorMessage(new Error('Cannot read properties of undefined'))).toBe(
        COMMON_ERROR_MESSAGES[UNKNOWN_ERROR],
      );
      expect(getErrorMessage(undefined)).toBe(COMMON_ERROR_MESSAGES[UNKNOWN_ERROR]);
    });

    it('never shows the text of an API error response', async () => {
      server.use(usersErrors.getMe.notFound);

      const error = await rejection(usersGetMe());

      expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND' });
      expect(getErrorMessage(error)).not.toBe('User not found');
      expect(getErrorMessage(error)).toEqual(expect.stringMatching(/\S/));
    });
  });

  describe('sends the user back to sign-in on a 401', () => {
    beforeEach(() => {
      useSessionStore.setState({
        status: 'signedIn',
        accessToken: 'token-awa',
        refreshToken: 'refresh-awa',
        profile: AWA,
      });
    });

    it('sends the session token with every call', async () => {
      server.use(
        http.get(api('/users/me'), ({ request }) =>
          request.headers.get('Authorization') === 'Bearer token-awa'
            ? ok(makeUser())
            : fail(401, 'Missing or invalid token'),
        ),
      );
      connectSessionToApi();

      await expect(usersGetMe()).resolves.toMatchObject({ first_name: 'Awa' });
    });

    it('leaves the signed-in area when the API answers 401', async () => {
      server.use(usersErrors.getMe.unauthorized);
      connectSessionToApi();

      await expect(usersGetMe()).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });

      const session = useSessionStore.getState();
      expect(session.status).not.toBe('signedIn');
      expect(['signedOut', 'locked']).toContain(session.status);
      expect(session.accessToken).toBeNull();
    });

    it('keeps the user on the code screen after a wrong code (401 WRONG_PIN)', async () => {
      useSessionStore.setState({ status: 'locked', accessToken: null });
      server.use(authErrors.signin.wrongPin);
      connectSessionToApi();

      await expect(authSignin({ phone: AWA.phone, pin: '1111' })).rejects.toMatchObject({
        status: 401,
        code: 'WRONG_PIN',
      });

      expect(useSessionStore.getState()).toMatchObject({
        status: 'locked',
        refreshToken: 'refresh-awa',
        profile: AWA,
      });
    });
  });
});
