import { ApiError, NETWORK_ERROR, UNKNOWN_ERROR } from '@/api/fetcher';
import { isReportable } from '@/features/monitoring/monitoring';
import { mutationEvent } from '@/features/monitoring/mutation-events';
import { routeName } from '@/features/monitoring/use-screen-tracking';

describe('Crashlytics and Analytics', () => {
  it('names the main steps from the API calls that succeed', () => {
    expect(mutationEvent(['rentalsCreate'], {})).toBe('rental_request_sent');
    expect(mutationEvent(['authSignup'], {})).toBe('sign_up');
    expect(mutationEvent(['vehiclesCreate'], {})).toBe('vehicle_created');
    expect(mutationEvent(['rentalsUpdateStatus'], { id: 'r1', data: { status: 'accepted' } })).toBe(
      'rental_accepted',
    );
    expect(mutationEvent(['usersUpdateMe'], {})).toBeNull();
    expect(mutationEvent(undefined, {})).toBeNull();
  });

  it('reports server errors, not the expected answers of the API', () => {
    expect(isReportable(new ApiError(500, 'boom', UNKNOWN_ERROR))).toBe(true);
    expect(isReportable(new Error('render'))).toBe(true);
    expect(isReportable(new ApiError(409, 'rented', 'DAY_RENTED'))).toBe(false);
    expect(isReportable(new ApiError(0, '', NETWORK_ERROR))).toBe(false);
  });

  it('names a screen by its route, without the groups and never with an id', () => {
    expect(routeName(['(private)', 'rentals', '[id]'])).toBe('/rentals/[id]');
    expect(routeName([])).toBe('/');
  });
});
