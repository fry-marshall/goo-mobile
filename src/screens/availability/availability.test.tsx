import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import AvailabilityRoute from '@/app/(private)/vehicles/[id]/availability';
import type { UpdateVehicleClosedDaysDto } from '@/api/generated/model';
import { api, fail, ok } from '@/test/envelope';
import { makeClosedDays, makeOwnerVehicleDetail } from '@/test/factories/vehicle';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';

// Wednesday 2 December 2026: the calendar opens on December.
const NOW = new Date('2026-12-02T10:00:00.000Z');

// Only the date is fake: the network and the screen keep their real timers.
const REAL_TIMERS = [
  'hrtime',
  'nextTick',
  'performance',
  'queueMicrotask',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'requestIdleCallback',
  'cancelIdleCallback',
  'setImmediate',
  'clearImmediate',
  'setInterval',
  'clearInterval',
  'setTimeout',
  'clearTimeout',
] as const;

const ROUTES = { 'vehicles/[id]/availability': AvailabilityRoute };

type Days = { closedWeekdays?: number[]; closedDays?: string[]; rentedDays?: string[] };

/**
 * The days of the car (GET /vehicles/:id) and the API answer to PUT availability, which
 * echoes the lists it receives with the rented days. PUT bodies are kept.
 */
function daysOfApi({ closedWeekdays = [], closedDays = [], rentedDays = [] }: Days = {}) {
  const bodies: UpdateVehicleClosedDaysDto[] = [];
  server.use(
    http.get(api('/vehicles/:id'), () =>
      ok(
        makeOwnerVehicleDetail({
          closed_weekdays: closedWeekdays,
          closed_days: closedDays,
          rented_days: rentedDays,
        }),
      ),
    ),
    http.put(api('/vehicles/:id/availability'), async ({ request }) => {
      const body = (await request.json()) as UpdateVehicleClosedDaysDto;
      bodies.push(body);
      return ok(
        makeClosedDays({
          closed_weekdays: body.closed_weekdays,
          closed_days: body.closed_days,
          rented_days: rentedDays,
        }),
      );
    }),
  );
  return bodies;
}

/**
 * A day of the calendar is a button named "<day> décembre, <state>": "libre" (light grey),
 * "pas libre" (red) or "louée" (green).
 */
function day(dayOfMonth: number, state?: 'libre' | 'pas libre' | 'louée') {
  const name = new RegExp(`^${dayOfMonth} décembre${state ? `, ${state}$` : ','}`);
  return screen.findByRole('button', { name });
}

async function openAvailability() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/vehicles/vehicle-corolla/availability' });
  await screen.findByText('Quand est-elle libre ?');
  return { user, app };
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: [...REAL_TIMERS] });
  setSignedIn();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('7. Manage your cars — AvailabilityScreen', () => {
  describe('offers "Toujours libre", "Le week-end seulement" and "Pas ce week-end"', () => {
    it.each(['Toujours libre', 'Le week-end seulement', 'Pas ce week-end'])(
      'offers "%s"',
      async (label) => {
        daysOfApi();
        await openAvailability();

        expect(await screen.findByRole('button', { name: label })).toBeOnTheScreen();
      },
    );

    it('"Le week-end seulement" closes Monday to Friday for good', async () => {
      const bodies = daysOfApi();
      const { user } = await openAvailability();

      await user.press(await screen.findByRole('button', { name: 'Le week-end seulement' }));

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect([...(bodies[0]?.closed_weekdays ?? [])].sort()).toEqual([1, 2, 3, 4, 5]);
      expect(await day(9, 'pas libre')).toBeOnTheScreen();
      expect(await day(12, 'libre')).toBeOnTheScreen();
    });

    it('"Pas ce week-end" closes Saturday 5 and Sunday 6 December', async () => {
      const bodies = daysOfApi();
      const { user } = await openAvailability();

      await user.press(await screen.findByRole('button', { name: 'Pas ce week-end' }));

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect([...(bodies[0]?.closed_days ?? [])].sort()).toEqual(['2026-12-05', '2026-12-06']);
      expect(await day(5, 'pas libre')).toBeOnTheScreen();
      expect(await day(6, 'pas libre')).toBeOnTheScreen();
    });

    it('closes every Sunday for good with « Dimanche »', async () => {
      const bodies = daysOfApi();
      const { user } = await openAvailability();

      await user.press(await screen.findByRole('button', { name: 'Dimanche' }));

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(bodies[0]?.closed_weekdays).toEqual([0]);
      expect(await day(6, 'pas libre')).toBeOnTheScreen();
      expect(await day(13, 'pas libre')).toBeOnTheScreen();
      expect(await day(7, 'libre')).toBeOnTheScreen();
    });

    it('opens Sundays again when « Dimanche » is pressed a second time', async () => {
      const bodies = daysOfApi({ closedWeekdays: [0] });
      const { user } = await openAvailability();

      await user.press(await screen.findByRole('button', { name: 'Dimanche' }));

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(bodies[0]?.closed_weekdays).toEqual([]);
    });

    it('"Toujours libre" opens every day', async () => {
      const bodies = daysOfApi({ closedWeekdays: [1, 2], closedDays: ['2026-12-12'] });
      const { user } = await openAvailability();

      await user.press(await screen.findByRole('button', { name: 'Toujours libre' }));

      await waitFor(() => expect(bodies).toEqual([{ closed_weekdays: [], closed_days: [] }]));
      expect(await day(12, 'libre')).toBeOnTheScreen();
    });

    // Decision of Shallmar (30/11): closing a weekday that holds a rented day closes the other
    // days of that weekday; the rental stays.
    it('closes Monday to Friday around a rented Wednesday, which stays rented', async () => {
      const bodies = daysOfApi({ rentedDays: ['2026-12-09'] });
      const { user } = await openAvailability();

      await user.press(await screen.findByRole('button', { name: 'Le week-end seulement' }));

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(await day(9, 'louée')).toBeOnTheScreen();
      expect(await day(16, 'pas libre')).toBeOnTheScreen();
    });
  });

  describe('closes or opens a day when it is touched', () => {
    it('shows the days of the API: free, closed and rented', async () => {
      daysOfApi({ closedDays: ['2026-12-10'], rentedDays: ['2026-12-15'] });
      await openAvailability();

      expect(await day(8, 'libre')).toBeOnTheScreen();
      expect(await day(10, 'pas libre')).toBeOnTheScreen();
      expect(await day(15, 'louée')).toBeOnTheScreen();
    });

    it('closes a free day', async () => {
      const bodies = daysOfApi();
      const { user } = await openAvailability();

      await user.press(await day(10, 'libre'));

      await waitFor(() =>
        expect(bodies).toEqual([{ closed_weekdays: [], closed_days: ['2026-12-10'] }]),
      );
      expect(await day(10, 'pas libre')).toBeOnTheScreen();
    });

    it('opens a closed day', async () => {
      const bodies = daysOfApi({ closedDays: ['2026-12-10', '2026-12-11'] });
      const { user } = await openAvailability();

      await user.press(await day(10, 'pas libre'));

      await waitFor(() =>
        expect(bodies).toEqual([{ closed_weekdays: [], closed_days: ['2026-12-11'] }]),
      );
      expect(await day(10, 'libre')).toBeOnTheScreen();
    });
  });

  describe('never closes a rented day: 409 DAY_RENTED shows a simple message', () => {
    it('keeps a rented day rented and says it simply', async () => {
      daysOfApi({ rentedDays: ['2026-12-15'] });
      server.use(
        http.put(api('/vehicles/:id/availability'), () =>
          fail(409, 'Some of these days are already rented', 'DAY_RENTED'),
        ),
      );
      const { user } = await openAvailability();

      await user.press(await day(15, 'louée'));

      expect(await screen.findByRole('alert')).toBeOnTheScreen();
      expect(screen.queryByText(/Some of these days/)).not.toBeOnTheScreen();
      expect(await day(15, 'louée')).toBeOnTheScreen();
    });

    it('says it simply when the day was rented in the meantime, and shows it free again', async () => {
      daysOfApi();
      server.use(
        http.put(api('/vehicles/:id/availability'), () =>
          fail(409, 'Some of these days are already rented', 'DAY_RENTED'),
        ),
      );
      const { user } = await openAvailability();

      await user.press(await day(10, 'libre'));

      expect(await screen.findByRole('alert')).toBeOnTheScreen();
      expect(screen.queryByText(/Some of these days/)).not.toBeOnTheScreen();
      expect(
        screen.queryByRole('button', { name: /^10 décembre, pas libre$/ }),
      ).not.toBeOnTheScreen();
    });
  });
});
