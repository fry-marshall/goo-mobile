import { http } from 'msw';

import { api, fail, ok } from '@/test/envelope';
import { makeCodeValidation, makeCreatedRental, makeRentals } from '@/test/factories/rental';

const UNAUTHORIZED = 'Missing or invalid token';

export const rentalsHandlers = [
  http.post(api('/rentals'), () => ok(makeCreatedRental(), 201)),
  http.get(api('/rentals/me'), () => ok(makeRentals())),
  http.put(api('/rentals/code'), () => ok(makeCodeValidation())),
  http.put(api('/rentals/note'), () => ok({ message: 'Note added successfully', id: 'rental-1' })),
  http.put(api('/rentals/:id/status'), async ({ params, request }) => {
    const body = (await request.json()) as { status: 'approved' };
    return ok({
      message: 'The rental status has been successfully updated.',
      id: String(params.id),
      status: body.status,
    });
  }),
];

export const rentalsErrors = {
  create: {
    offerNotAvailable: http.post(api('/rentals'), () =>
      fail(400, 'This offer is not proposed for this vehicle', 'OFFER_NOT_AVAILABLE'),
    ),
    startInPast: http.post(api('/rentals'), () =>
      fail(400, 'Start date cannot be in the past', 'START_NOT_IN_PAST'),
    ),
    invalidDays: http.post(api('/rentals'), () =>
      fail(400, 'days must be a whole number of at least 1', 'INVALID_DAYS'),
    ),
    unauthorized: http.post(api('/rentals'), () => fail(401, UNAUTHORIZED)),
    ownVehicle: http.post(api('/rentals'), () =>
      fail(403, 'You cannot rent your own vehicle', 'CANNOT_RENT_OWN_VEHICLE'),
    ),
    notAvailable: http.post(api('/rentals'), () =>
      fail(403, 'Vehicle is not available for rental', 'NOT_AVAILABLE'),
    ),
    notFound: http.post(api('/rentals'), () => fail(404, 'Vehicle not found')),
    alreadyRequested: http.post(api('/rentals'), () =>
      fail(409, 'These days are already requested or rented', 'ALREADY_REQUESTED'),
    ),
    closedOnDates: http.post(api('/rentals'), () =>
      fail(409, 'The vehicle is closed on some of these days', 'VEHICLE_CLOSED_ON_DATES'),
    ),
  },
  findUserRentals: {
    unauthorized: http.get(api('/rentals/me'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.get(api('/rentals/me'), () => fail(403, 'Insufficient permissions')),
  },
  updateStatus: {
    invalidTransition: http.put(api('/rentals/:id/status'), () =>
      fail(400, 'Invalid status transition'),
    ),
    forbidden: http.put(api('/rentals/:id/status'), () =>
      fail(403, 'Can only cancel pending or approved rentals'),
    ),
    notFound: http.put(api('/rentals/:id/status'), () => fail(404, 'Rental not found')),
    alreadyRented: http.put(api('/rentals/:id/status'), () =>
      fail(409, 'Cannot approve rental: vehicle is already rented for these dates'),
    ),
  },
  validateCode: {
    wrongCode: http.put(api('/rentals/code'), () => fail(400, 'Invalid validation code')),
    tooEarly: http.put(api('/rentals/code'), () =>
      fail(403, 'Le code ne peut être validé que 30 minutes avant le début de la location'),
    ),
    notPaid: http.put(api('/rentals/code'), () =>
      fail(403, 'Can only validate code for paid rentals'),
    ),
    notFound: http.put(api('/rentals/code'), () => fail(404, 'Rental not found')),
  },
  addNote: {
    invalid: http.put(api('/rentals/note'), () => fail(400, 'Invalid input data')),
    notCompleted: http.put(api('/rentals/note'), () =>
      fail(403, 'Can only add a note to completed rentals'),
    ),
    notFound: http.put(api('/rentals/note'), () => fail(404, 'Rental not found')),
    alreadyNoted: http.put(api('/rentals/note'), () =>
      fail(409, 'A note has already been given for this rental'),
    ),
  },
};
