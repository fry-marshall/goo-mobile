import { http } from 'msw';

import { api, fail, ok } from '@/test/envelope';
import {
  makeClosedDays,
  makeMyVehicle,
  makeOwnerVehicleDetail,
  makePhotoUpload,
  makeSearch,
  makeVehicleDetail,
  makeVehicleMutation,
} from '@/test/factories/vehicle';

const UNAUTHORIZED = 'Missing or invalid token';

export const vehiclesHandlers = [
  http.post(api('/vehicles'), () => ok(makeVehicleMutation(), 201)),
  http.get(api('/vehicles'), () => ok([])),
  http.get(api('/vehicles/available'), () => ok(makeSearch())),
  http.get(api('/vehicles/latest'), () => ok([])),
  http.get(api('/vehicles/me'), () => ok([makeMyVehicle()])),
  http.get(api('/vehicles/options'), () => ok([])),
  http.get(api('/vehicles/:id'), () => ok(makeVehicleDetail())),
  http.put(api('/vehicles/:id'), () => ok(makeOwnerVehicleDetail())),
  http.delete(api('/vehicles/:id'), () => ok({ message: 'Vehicle deleted successfully' })),
  http.put(api('/vehicles/:id/photos/:slot'), ({ params }) =>
    ok(makePhotoUpload({ slot: params.slot === 'back' ? 'back' : 'front' })),
  ),
  http.put(api('/vehicles/:id/availability'), () => ok(makeClosedDays())),
];

export const vehiclesErrors = {
  create: {
    noOffer: http.post(api('/vehicles'), () =>
      fail(400, 'At least one daily price is required', 'NO_OFFER'),
    ),
    outsideWithoutCityPrice: http.post(api('/vehicles'), () =>
      fail(
        400,
        'A price outside the city needs a price in the city for the same offer',
        'OUTSIDE_WITHOUT_CITY_PRICE',
      ),
    ),
    unauthorized: http.post(api('/vehicles'), () => fail(401, UNAUTHORIZED)),
    identityRequired: http.post(api('/vehicles'), () =>
      fail(403, 'Send your identity document before adding a vehicle', 'IDENTITY_REQUIRED'),
    ),
    payoutNotFound: http.post(api('/vehicles'), () => fail(404, 'Payout number not found')),
    plateInUse: http.post(api('/vehicles'), () =>
      fail(409, 'This license plate is already in use', 'LICENSE_PLATE_IN_USE'),
    ),
  },
  findAvailable: {
    invalidDates: http.get(api('/vehicles/available'), () => fail(400, 'Invalid dates')),
    invalidCoordinates: http.get(api('/vehicles/available'), () =>
      fail(400, 'Invalid coordinates'),
    ),
    invalidDays: http.get(api('/vehicles/available'), () =>
      fail(400, 'days must be a whole number of at least 1', 'INVALID_DAYS'),
    ),
  },
  findAllByUser: {
    unauthorized: http.get(api('/vehicles/me'), () => fail(401, UNAUTHORIZED)),
    forbidden: http.get(api('/vehicles/me'), () => fail(403, 'Insufficient permissions')),
  },
  findOne: {
    notFound: http.get(api('/vehicles/:id'), () => fail(404, 'Vehicle not found')),
  },
  update: {
    noOffer: http.put(api('/vehicles/:id'), () =>
      fail(400, 'At least one daily price is required', 'NO_OFFER'),
    ),
    unauthorized: http.put(api('/vehicles/:id'), () => fail(401, UNAUTHORIZED)),
    notOwner: http.put(api('/vehicles/:id'), () =>
      fail(403, 'You are not authorized to update this vehicle'),
    ),
    notFound: http.put(api('/vehicles/:id'), () => fail(404, 'Vehicle not found')),
    plateInUse: http.put(api('/vehicles/:id'), () =>
      fail(409, 'This license plate is already in use', 'LICENSE_PLATE_IN_USE'),
    ),
  },
  delete: {
    unauthorized: http.delete(api('/vehicles/:id'), () => fail(401, UNAUTHORIZED)),
    notOwner: http.delete(api('/vehicles/:id'), () =>
      fail(403, 'You are not authorized to delete this vehicle'),
    ),
    notFound: http.delete(api('/vehicles/:id'), () => fail(404, 'Vehicle not found')),
    hasUpcomingRentals: http.delete(api('/vehicles/:id'), () =>
      fail(
        409,
        'The vehicle has accepted, paid or ongoing rentals',
        'VEHICLE_HAS_UPCOMING_RENTALS',
      ),
    ),
  },
  uploadPhoto: {
    invalidFile: http.put(api('/vehicles/:id/photos/:slot'), () =>
      fail(400, 'Invalid file type. Allowed: image/jpeg, image/png, image/webp'),
    ),
    tooLarge: http.put(api('/vehicles/:id/photos/:slot'), () => fail(400, 'File too large')),
    unauthorized: http.put(api('/vehicles/:id/photos/:slot'), () => fail(401, UNAUTHORIZED)),
    notOwner: http.put(api('/vehicles/:id/photos/:slot'), () =>
      fail(403, 'You are not the owner of this vehicle'),
    ),
    notFound: http.put(api('/vehicles/:id/photos/:slot'), () => fail(404, 'Vehicle not found')),
  },
  updateAvailability: {
    pastDay: http.put(api('/vehicles/:id/availability'), () =>
      fail(400, 'A closed day cannot be in the past'),
    ),
    unauthorized: http.put(api('/vehicles/:id/availability'), () => fail(401, UNAUTHORIZED)),
    notOwner: http.put(api('/vehicles/:id/availability'), () =>
      fail(403, 'You are not the owner of this vehicle'),
    ),
    notFound: http.put(api('/vehicles/:id/availability'), () => fail(404, 'Vehicle not found')),
    dayRented: http.put(api('/vehicles/:id/availability'), () =>
      fail(409, 'Some of these days are already rented', 'DAY_RENTED'),
    ),
  },
};
