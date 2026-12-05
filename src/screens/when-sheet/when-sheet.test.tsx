import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { Link } from 'expo-router';
import { http } from 'msw';

import WhenSheetRoute from '@/app/(public)/search/when';
import { EMPTY_FILTERS, useSearchStore } from '@/features/search/search-store';
import { formatShortDate } from '@/lib/format';
import { api, ok } from '@/test/envelope';
import { makeVehicleDetail } from '@/test/factories/vehicle';
import { renderRoutes } from '@/test/routes';
import { server } from '@/test/server';

const NOW = new Date('2026-11-30T10:00:00.000Z');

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

const ROUTES = {
  'search/index': () => <Link href="/search/when">Ouvrir le choix des jours</Link>,
  'search/when': WhenSheetRoute,
  'cars/[id]': () => <Link href="/search/when?vehicleId=vehicle-corolla">Changer les jours</Link>,
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A day tile or a calendar day, named by its date ("30 nov."). */
function dayName(day: string): RegExp {
  return new RegExp(`(^|\\s)${escapeRegExp(formatShortDate(`${day}T09:00:00.000Z`))}`);
}

const PLUS = /^\+$|de plus|ajouter/i;
const MINUS = /^[−-]$|de moins|enlever/i;

function expectNotChoosable(name: RegExp) {
  const day = screen.queryByRole('button', { name });
  if (day) expect(day).toBeDisabled();
}

async function openSheet(from: 'list' | 'car' = 'list') {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, {
    initialUrl: from === 'list' ? '/search' : '/cars/vehicle-corolla',
  });
  await user.press(
    screen.getByText(from === 'list' ? 'Ouvrir le choix des jours' : 'Changer les jours'),
  );
  await screen.findByRole('header', { name: 'Vous prenez la voiture quel jour ?' });
  return { user, router };
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: [...REAL_TIMERS] });
  useSearchStore.setState({
    startDate: null,
    days: 1,
    place: null,
    filters: EMPTY_FILTERS,
    sort: null,
  });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('2. Find a car — WhenSheetScreen', () => {
  describe('offers 7 tiles (today to D+6) and "Autre date"', () => {
    it('offers today to D+6 and "Autre date"', async () => {
      await openSheet();

      for (const day of [
        '2026-11-30',
        '2026-12-01',
        '2026-12-02',
        '2026-12-03',
        '2026-12-04',
        '2026-12-05',
        '2026-12-06',
      ]) {
        expect(screen.getByRole('button', { name: dayName(day) })).toBeEnabled();
      }
      expect(screen.queryByRole('button', { name: dayName('2026-12-07') })).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: /Autre date/ })).toBeOnTheScreen();
    });

    it('"Autre date" opens the month calendar with "Revenir aux jours proches"', async () => {
      const { user } = await openSheet();

      await user.press(screen.getByRole('button', { name: /Autre date/ }));

      expect(await screen.findByRole('button', { name: dayName('2026-12-15') })).toBeEnabled();
      await user.press(screen.getByRole('button', { name: 'Revenir aux jours proches' }));

      expect(await screen.findByRole('button', { name: /Autre date/ })).toBeOnTheScreen();
    });
  });

  describe('never offers a past day, nor, on a car page, a day that is closed, requested or rented', () => {
    it('never offers yesterday', async () => {
      await openSheet();

      expect(screen.getByRole('button', { name: dayName('2026-11-30') })).toBeEnabled();
      expectNotChoosable(dayName('2026-11-29'));
    });

    it('never offers a past day in the month calendar', async () => {
      const { user } = await openSheet();

      await user.press(screen.getByRole('button', { name: /Autre date/ }));
      await screen.findByRole('button', { name: 'Revenir aux jours proches' });

      expectNotChoosable(dayName('2026-11-29'));
      expectNotChoosable(dayName('2026-11-02'));
    });

    it('on a car page, never offers a blocked day of the API', async () => {
      server.use(
        http.get(api('/vehicles/:id'), () =>
          ok(makeVehicleDetail({ blocked_days: ['2026-12-02', '2026-12-03'] })),
        ),
      );
      await openSheet('car');

      expect(await screen.findByRole('button', { name: dayName('2026-12-01') })).toBeEnabled();
      expectNotChoosable(dayName('2026-12-02'));
      expectNotChoosable(dayName('2026-12-03'));
      expect(screen.getByRole('button', { name: dayName('2026-12-04') })).toBeEnabled();
    });
  });

  describe('on a car page, never keeps the car over a blocked day (recette 2/12, s11)', () => {
    it('stops the days the day before a closed day', async () => {
      server.use(
        http.get(api('/vehicles/:id'), () =>
          ok(makeVehicleDetail({ blocked_days: ['2026-12-03'] })),
        ),
      );
      const { user } = await openSheet('car');
      // The tiles wait for the car's closed days before they can be chosen.
      await waitFor(() =>
        expect(screen.getByRole('button', { name: dayName('2026-12-01') })).toBeEnabled(),
      );
      await user.press(screen.getByRole('button', { name: dayName('2026-12-01') }));

      await user.press(await screen.findByRole('button', { name: PLUS }));

      expect(screen.getByText('2 jours')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: PLUS })).toBeDisabled();
    });
  });

  describe('starts the counter at 1 day and follows it with "Vous la rendez le …"', () => {
    it('asks for the number of days, 1 by default, with the return day', async () => {
      const { user } = await openSheet();

      await user.press(screen.getByRole('button', { name: dayName('2026-12-02') }));

      expect(await screen.findByText('Vous la gardez combien de jours ?')).toBeOnTheScreen();
      expect(screen.getByText('1 jour')).toBeOnTheScreen();
      expect(screen.getByText(/Vous la rendez le .*3 déc\./)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: MINUS })).toBeDisabled();
    });

    it('moves the return day with the counter; the return day is never chosen', async () => {
      const { user } = await openSheet();
      await user.press(screen.getByRole('button', { name: dayName('2026-12-02') }));

      await user.press(await screen.findByRole('button', { name: PLUS }));
      await user.press(screen.getByRole('button', { name: PLUS }));

      expect(screen.getByText('3 jours')).toBeOnTheScreen();
      expect(screen.getByText(/Vous la rendez le .*5 déc\./)).toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: MINUS }));

      expect(screen.getByText('2 jours')).toBeOnTheScreen();
      expect(screen.getByText(/Vous la rendez le .*4 déc\./)).toBeOnTheScreen();
    });

    it('applies the start at 9:00 and the days once validated', async () => {
      const { user, router } = await openSheet();
      await user.press(screen.getByRole('button', { name: dayName('2026-12-02') }));
      await user.press(await screen.findByRole('button', { name: PLUS }));

      await user.press(screen.getByRole('button', { name: /^(Valider|Voir les voitures)$/ }));

      expect(await screen.findByText('Ouvrir le choix des jours')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search');
      expect(useSearchStore.getState().startDate).toBe('2026-12-02T09:00:00.000Z');
      expect(useSearchStore.getState().days).toBe(2);
    });
  });

  describe('asks the day and the number of days in one sheet (Shallmar, 5/12)', () => {
    it('keeps the chosen day orange and shows the − / + right under the days', async () => {
      const { user } = await openSheet();
      expect(screen.queryByText('Vous la gardez combien de jours ?')).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Voir les voitures' })).not.toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: dayName('2026-12-04') }));

      expect(screen.getByRole('button', { name: dayName('2026-12-04') })).toBeSelected();
      expect(
        screen.getByRole('header', { name: 'Vous prenez la voiture quel jour ?' }),
      ).toBeOnTheScreen();
      expect(screen.getByText('Vous la gardez combien de jours ?')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: PLUS })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Voir les voitures' })).toBeOnTheScreen();
    });

    it('changes the day without losing the number of days', async () => {
      const { user } = await openSheet();
      await user.press(screen.getByRole('button', { name: dayName('2026-12-02') }));
      await user.press(screen.getByRole('button', { name: PLUS }));

      await user.press(screen.getByRole('button', { name: dayName('2026-12-04') }));

      expect(screen.getByText('2 jours')).toBeOnTheScreen();
      expect(screen.getByText(/Vous la rendez le .*6 déc\./)).toBeOnTheScreen();
    });
  });

  describe('changes nothing in the list when the sheet is closed without validating', () => {
    it('keeps the day and the days of the list after "Fermer"', async () => {
      useSearchStore.setState({ startDate: '2026-12-01T09:00:00.000Z', days: 1 });
      const { user, router } = await openSheet();
      await user.press(screen.getByRole('button', { name: dayName('2026-12-04') }));
      await user.press(await screen.findByRole('button', { name: PLUS }));

      await user.press(screen.getByRole('button', { name: 'Fermer' }));

      expect(await screen.findByText('Ouvrir le choix des jours')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/search');
      expect(useSearchStore.getState().startDate).toBe('2026-12-01T09:00:00.000Z');
      expect(useSearchStore.getState().days).toBe(1);
    });

    it('opens with no day selected, even after a first choice (Shallmar, 5/12)', async () => {
      useSearchStore.setState({ startDate: '2026-12-01T09:00:00.000Z', days: 1 });
      await openSheet();

      expect(screen.getByRole('button', { name: dayName('2026-12-01') })).not.toBeSelected();
    });
  });
});
