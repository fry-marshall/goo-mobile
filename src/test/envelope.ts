import { HttpResponse } from 'msw';

import type { ErrorResponse } from '@/api/generated/model';

export const TEST_API_URL = 'https://api.goo.test';

export function api(path: string): string {
  return `${TEST_API_URL}${path}`;
}

/** Success envelope of the contract: {is_error, data, statusCode}. */
export function ok<T>(data: T, statusCode = 200) {
  return HttpResponse.json({ is_error: false, statusCode, data }, { status: statusCode });
}

// `code` was approved after openapi.json was generated: drop the intersection once
// ErrorResponse declares it.
type ErrorEnvelope = ErrorResponse & { code: string };

// The API sends a code with every error (D-041): the ErrorMessages key of the message
// (goo-api common/errors/error-code.ts), VALIDATION_ERROR for a DTO validation failure,
// otherwise a code named after the status. Mirrored here so handlers only give a message.
const CODE_BY_MESSAGE = new Map<string, string>([
  ['A closed day cannot be in the past', 'DAY_IN_PAST'],
  ['A note has already been given for this rental', 'NOTE_ALREADY_GIVEN'],
  [
    'A price outside the city needs a price in the city for the same offer',
    'OUTSIDE_WITHOUT_CITY_PRICE',
  ],
  ['Account is suspended', 'ACCOUNT_SUSPENDED'],
  ['At least one daily price is required', 'NO_OFFER'],
  ['Can only add a note to completed rentals', 'ONLY_COMPLETED_ADD_NOTE'],
  ['Can only cancel pending or approved rentals', 'ONLY_PENDING_OR_APPROVED_CANCEL'],
  ['Can only validate code for paid rentals', 'ONLY_PAID_VALIDATE_CODE'],
  [
    'Cannot approve rental: vehicle is already rented for these dates',
    'CANNOT_APPROVE_VEHICLE_ALREADY_RENTED',
  ],
  ['Code has expired', 'CODE_EXPIRED'],
  [
    'Company name and RCCM can only be updated by professional accounts',
    'COMPANY_FIELDS_PROFESSIONAL_ONLY',
  ],
  ['Invalid code', 'INVALID_CODE'],
  ['Invalid coordinates', 'INVALID_COORDINATES'],
  ['Invalid dates', 'INVALID_DATES'],
  ['Invalid or expired code token', 'INVALID_OTP_TOKEN'],
  ['Invalid phone number', 'INVALID_PHONE'],
  ['Invalid refresh token', 'INVALID_REFRESH_TOKEN'],
  ['Invalid status transition', 'INVALID_STATUS_TRANSITION'],
  ['Invalid validation code', 'INVALID_VALIDATION_CODE'],
  ['Le code ne peut être validé que 30 minutes avant le début de la location', 'CODE_TOO_EARLY'],
  ['No receipt is available until the money is sent to the owner', 'RECEIPT_PAYOUT_NOT_SENT'],
  ['No receipt is available until the payment succeeds', 'RECEIPT_PAYMENT_NOT_SUCCESSFUL'],
  ['Only the renter can pay this rental', 'ONLY_RENTER_PAY'],
  ['Only the renter who paid can download this receipt', 'NOT_PAYER'],
  ['Only the vehicle owner can download this receipt', 'NOT_PAYOUT_OWNER'],
  ['Owner payment not found', 'OWNER_PAYMENT_NOT_FOUND'],
  ['Payment not found', 'NOT_FOUND'],
  ['Payout number not found', 'PAYOUT_ACCOUNT_NOT_FOUND'],
  ['Phone already exists', 'PHONE_ALREADY_EXISTS'],
  ['Place not found', 'PLACE_NOT_FOUND'],
  ['Prices cannot be negative', 'NEGATIVE_PRICE'],
  ['Rental is already paid', 'ALREADY_PAID'],
  ['Rental is not awaiting payment', 'RENTAL_NOT_AWAITING_PAYMENT'],
  ['Rental not found', 'NOT_FOUND'],
  ['Send your identity document before adding a vehicle', 'IDENTITY_REQUIRED'],
  ['Some of these days are already rented', 'DAY_RENTED'],
  ['Start date cannot be in the past', 'START_NOT_IN_PAST'],
  [
    'The account has ongoing rentals: cancel or complete them before deleting it',
    'ONGOING_RENTALS',
  ],
  ['The payout number must be an Ivorian number', 'PAYOUT_PHONE_NOT_IVORIAN'],
  ['The vehicle has accepted, paid or ongoing rentals', 'VEHICLE_HAS_UPCOMING_RENTALS'],
  ['The vehicle is closed on some of these days', 'VEHICLE_CLOSED_ON_DATES'],
  ['These days are already requested or rented', 'ALREADY_REQUESTED'],
  ['This PIN is too easy to guess', 'PIN_TOO_SIMPLE'],
  ['This license plate is already in use', 'LICENSE_PLATE_IN_USE'],
  ['This offer is not proposed for this vehicle', 'OFFER_NOT_AVAILABLE'],
  ['This payout number belongs to another account', 'NOT_PAYOUT_ACCOUNT_OWNER'],
  ['This payout number is already registered', 'PAYOUT_ACCOUNT_EXISTS'],
  ['This payout number is linked to a vehicle: change the vehicle first', 'PAYOUT_ACCOUNT_IN_USE'],
  ['Too many requests', 'TOO_MANY_REQUESTS'],
  ["Trop d'essais, réessayez dans quelques minutes", 'TOO_MANY_ATTEMPTS'],
  ['User not found', 'NOT_FOUND'],
  ['Vehicle is not available for rental', 'NOT_AVAILABLE'],
  ['Vehicle not found', 'NOT_FOUND'],
  ['Wrong PIN', 'WRONG_PIN'],
  ['You are not authorized to delete this vehicle', 'NOT_AUTHORIZED_DELETE'],
  ['You are not authorized to update this vehicle', 'NOT_AUTHORIZED_UPDATE'],
  ['You are not the owner of this vehicle', 'NOT_VEHICLE_OWNER'],
  ['You cannot rent your own vehicle', 'CANNOT_RENT_OWN_VEHICLE'],
  ['days must be a whole number of at least 1', 'INVALID_DAYS'],
  ['Invalid input data', 'VALIDATION_ERROR'],
]);

const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'TOO_MANY_REQUESTS',
  501: 'NOT_IMPLEMENTED',
};

export function errorCodeFor(statusCode: number, message: string): string {
  if (statusCode < 500) {
    const known = CODE_BY_MESSAGE.get(message);
    if (known) return known;
  }
  return CODE_BY_STATUS[statusCode] ?? (statusCode >= 500 ? 'INTERNAL_ERROR' : 'UNKNOWN_ERROR');
}

/** Error envelope of the contract: {is_error, statusCode, message, code}. */
export function fail(
  statusCode: number,
  message: string,
  code = errorCodeFor(statusCode, message),
) {
  const body: ErrorEnvelope = { is_error: true, statusCode, message, code };
  return HttpResponse.json(body, { status: statusCode });
}

export function pdf(name = 'receipt.pdf') {
  return new HttpResponse(new Blob(['%PDF-1.4'], { type: 'application/pdf' }), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${name}"`,
    },
  });
}
