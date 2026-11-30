import { http } from 'msw';

import { api, fail, ok } from '@/test/envelope';
import { makePayoutAccount, makeUser } from '@/test/factories/user';

const UNAUTHORIZED = 'Missing or invalid token';
const FORBIDDEN = 'Insufficient permissions';

export const usersHandlers = [
  http.get(api('/users/me'), () => ok(makeUser())),
  http.put(api('/users/me'), () =>
    ok({
      id: 'user-awa',
      picture: null,
      identity_document_front: null,
      identity_document_back: null,
      rccm: null,
      rccm_document: null,
    }),
  ),
  http.delete(api('/users/me'), () => ok({ message: 'Successfully deleted user' })),
  http.put(api('/users/me/pin'), () => ok({ message: 'PIN changed' })),
  http.get(api('/users/me/payout-accounts'), () => ok([makePayoutAccount()])),
  http.post(api('/users/me/payout-accounts'), () =>
    ok({ id: 'payout-orange', operator: 'orange', phone: '+2250505060708' }, 201),
  ),
  http.delete(api('/users/me/payout-accounts/:id'), () => ok({ message: 'Payout number removed' })),
  http.post(api('/users/devicetokens'), () =>
    ok({ message: 'Successfully registered device token' }),
  ),
];

export const usersErrors = {
  getMe: {
    unauthorized: http.get(api('/users/me'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.get(api('/users/me'), () => fail(403, FORBIDDEN)),
    notFound: http.get(api('/users/me'), () => fail(404, 'User not found')),
  },
  updateMe: {
    wrongAccountType: http.put(api('/users/me'), () =>
      fail(400, 'Company name and RCCM can only be updated by professional accounts'),
    ),
    unauthorized: http.put(api('/users/me'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.put(api('/users/me'), () => fail(403, FORBIDDEN)),
    notFound: http.put(api('/users/me'), () => fail(404, 'User not found')),
  },
  deleteMe: {
    unauthorized: http.delete(api('/users/me'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.delete(api('/users/me'), () => fail(403, FORBIDDEN)),
    notFound: http.delete(api('/users/me'), () => fail(404, 'User not found')),
    ongoingRentals: http.delete(api('/users/me'), () =>
      fail(409, 'The account has ongoing rentals: cancel or complete them before deleting it'),
    ),
  },
  updatePin: {
    pinTooSimple: http.put(api('/users/me/pin'), () =>
      fail(400, 'This PIN is too easy to guess', 'PIN_TOO_SIMPLE'),
    ),
    wrongPin: http.put(api('/users/me/pin'), () => fail(401, 'Wrong PIN', 'WRONG_PIN')),
    forbidden: http.put(api('/users/me/pin'), () => fail(403, FORBIDDEN)),
  },
  findPayoutAccounts: {
    unauthorized: http.get(api('/users/me/payout-accounts'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.get(api('/users/me/payout-accounts'), () => fail(403, FORBIDDEN)),
  },
  createPayoutAccount: {
    notIvorian: http.post(api('/users/me/payout-accounts'), () =>
      fail(400, 'The payout number must be an Ivorian number'),
    ),
    unauthorized: http.post(api('/users/me/payout-accounts'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.post(api('/users/me/payout-accounts'), () => fail(403, FORBIDDEN)),
    alreadyExists: http.post(api('/users/me/payout-accounts'), () =>
      fail(409, 'This payout number is already registered', 'PAYOUT_ACCOUNT_EXISTS'),
    ),
  },
  deletePayoutAccount: {
    unauthorized: http.delete(api('/users/me/payout-accounts/:id'), () => fail(401, UNAUTHORIZED)),
    notOwner: http.delete(api('/users/me/payout-accounts/:id'), () =>
      fail(403, 'This payout number belongs to another account'),
    ),
    notFound: http.delete(api('/users/me/payout-accounts/:id'), () =>
      fail(404, 'Payout number not found'),
    ),
    inUse: http.delete(api('/users/me/payout-accounts/:id'), () =>
      fail(
        409,
        'This payout number is linked to a vehicle: change the vehicle first',
        'PAYOUT_ACCOUNT_IN_USE',
      ),
    ),
  },
  addDeviceToken: {
    unauthorized: http.post(api('/users/devicetokens'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.post(api('/users/devicetokens'), () => fail(403, FORBIDDEN)),
    notFound: http.post(api('/users/devicetokens'), () => fail(404, 'User not found')),
  },
};
