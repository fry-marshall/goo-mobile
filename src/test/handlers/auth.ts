import { http } from 'msw';

import { api, fail, ok } from '@/test/envelope';
import { makeOtp, makePhoneStatus, makeSignup, makeTokens } from '@/test/factories/user';

export const authHandlers = [
  http.post(api('/auth/phone-status'), () => ok(makePhoneStatus())),
  http.post(api('/auth/otp'), () => ok(makeOtp())),
  http.post(api('/auth/otp/verify'), () => ok({ otp_token: 'otp-token' })),
  http.post(api('/auth/signup'), () => ok(makeSignup(), 201)),
  http.post(api('/auth/pin'), () => ok(makeTokens())),
  http.post(api('/auth/signin'), () => ok(makeTokens())),
  http.post(api('/auth/logout'), () => ok({ message: 'Successfully logged out' })),
  http.post(api('/auth/refreshtoken'), () => ok(makeTokens())),
];

export const authErrors = {
  phoneStatus: {
    invalidPhone: http.post(api('/auth/phone-status'), () => fail(400, 'Invalid phone number')),
    tooManyRequests: http.post(api('/auth/phone-status'), () => fail(429, 'Too many requests')),
  },
  requestOtp: {
    invalidPhone: http.post(api('/auth/otp'), () => fail(400, 'Invalid phone number')),
    suspended: http.post(api('/auth/otp'), () => fail(403, 'Account is suspended')),
    tooManyCodes: http.post(api('/auth/otp'), () =>
      fail(429, "Trop d'essais, réessayez dans quelques minutes"),
    ),
  },
  verifyOtp: {
    invalid: http.post(api('/auth/otp/verify'), () => fail(400, 'Invalid input data')),
    wrongCode: http.post(api('/auth/otp/verify'), () => fail(401, 'Invalid code')),
    expiredCode: http.post(api('/auth/otp/verify'), () => fail(401, 'Code has expired')),
    tooManyAttempts: http.post(api('/auth/otp/verify'), () =>
      fail(429, "Trop d'essais, réessayez dans quelques minutes"),
    ),
  },
  signup: {
    pinTooSimple: http.post(api('/auth/signup'), () =>
      fail(400, 'This PIN is too easy to guess', 'PIN_TOO_SIMPLE'),
    ),
    invalidToken: http.post(api('/auth/signup'), () => fail(401, 'Invalid or expired code token')),
    phoneExists: http.post(api('/auth/signup'), () =>
      fail(409, 'Phone already exists', 'PHONE_ALREADY_EXISTS'),
    ),
  },
  setPin: {
    pinTooSimple: http.post(api('/auth/pin'), () =>
      fail(400, 'This PIN is too easy to guess', 'PIN_TOO_SIMPLE'),
    ),
    invalidToken: http.post(api('/auth/pin'), () => fail(401, 'Invalid or expired code token')),
  },
  signin: {
    invalid: http.post(api('/auth/signin'), () => fail(400, 'Invalid input data')),
    wrongPin: http.post(api('/auth/signin'), () => fail(401, 'Wrong PIN', 'WRONG_PIN')),
    suspended: http.post(api('/auth/signin'), () => fail(403, 'Account is suspended')),
    tooManyAttempts: http.post(api('/auth/signin'), () =>
      fail(429, "Trop d'essais, réessayez dans quelques minutes"),
    ),
  },
  logout: {
    unauthorized: http.post(api('/auth/logout'), () => fail(401, 'Missing or invalid token')),
    forbidden: http.post(api('/auth/logout'), () => fail(403, 'Insufficient permissions')),
  },
  refreshToken: {
    invalid: http.post(api('/auth/refreshtoken'), () => fail(401, 'Invalid refresh token')),
  },
};
