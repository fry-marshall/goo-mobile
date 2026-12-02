import { screen, userEvent, within } from '@testing-library/react-native';
import { http } from 'msw';

import EarningsRoute from '@/app/(private)/earnings/index';
import type { OwnerPaymentItemDto, OwnerPaymentsResponseDto } from '@/api/generated/model';
import { formatAmount, formatShortDate } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { api, fail, ok } from '@/test/envelope';
import { makeOwnerPayment, makeOwnerPayments } from '@/test/factories/payment';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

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
  'earnings/index': EarningsRoute,
  'earnings/[id]': () => <Text>Détail du gain</Text>,
};

function literal(text: string): RegExp {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return new RegExp(text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

function earningsOfApi(earnings: Partial<OwnerPaymentsResponseDto>) {
  server.use(http.get(api('/payments/owner'), () => ok(makeOwnerPayments(earnings))));
}

async function openEarnings(now = '2026-11-30T10:00:00.000Z') {
  jest.useFakeTimers({ now: new Date(now), doNotFake: [...REAL_TIMERS] });
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/earnings' });
  return { user, app };
}

/** A pill is a Chip button named "<label>" or "<label> · <count>". */
function pill(label: string) {
  return screen.getByRole('button', { name: new RegExp(`^${label}( · \\d+)?$`) });
}

// openapi.json types destination_number and sent_at as objects; the API sends strings (F6).
const asApiText = (text: string) => text as unknown as OwnerPaymentItemDto['sent_at'];

const KOFFI = makeOwnerPayment({
  id: 'owner-payment-1',
  renter_first_name: 'Koffi',
  amount: 63750,
  status: 'success',
  rental: {
    id: 'rental-2',
    start_date: '2026-11-24T09:00:00.000Z',
    end_date: '2026-11-27T09:00:00.000Z',
    vehicle: { brand: 'Toyota', model: 'Corolla', immatriculation: '1234 AB 01' },
  },
});

const AYA = makeOwnerPayment({
  id: 'owner-payment-2',
  renter_first_name: 'Aya',
  amount: 35500,
  status: 'pending',
  rental: {
    id: 'rental-3',
    start_date: '2026-11-28T09:00:00.000Z',
    end_date: '2026-11-29T09:00:00.000Z',
    vehicle: { brand: 'Kia', model: 'Picanto', immatriculation: '5678 CD 01' },
  },
});

beforeEach(() => {
  setSignedIn();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('9. My earnings — EarningsScreen', () => {
  describe('says "Reçu en novembre · +191 250 F" in green with the monthly total of the API', () => {
    it('says "Reçu en novembre · +191 250 F"', async () => {
      // The listed earning is 63 750 F: the header is monthly_total, never a sum made here.
      earningsOfApi({ payments: [KOFFI], monthly_total: 191250 });
      await openEarnings('2026-11-30T10:00:00.000Z');

      expect(await screen.findByText('Reçu en novembre')).toBeOnTheScreen();
      expect(screen.getByText(literal('+191 250 F'))).toBeOnTheScreen();
    });

    it('names the current month and its total from the API', async () => {
      earningsOfApi({ payments: [KOFFI, AYA], monthly_total: 42000 });
      await openEarnings('2026-12-02T10:00:00.000Z');

      expect(await screen.findByText('Reçu en décembre')).toBeOnTheScreen();
      expect(screen.getByText(literal(`+${formatAmount(42000)}`))).toBeOnTheScreen();
    });
  });

  describe('offers the pills Tout, En attente, Payés', () => {
    it('shows the three pills', async () => {
      earningsOfApi({ payments: [KOFFI, AYA] });
      await openEarnings();

      await screen.findByText(/Koffi/);
      expect(pill('Tout')).toBeOnTheScreen();
      expect(pill('En attente')).toBeOnTheScreen();
      expect(pill('Payés')).toBeOnTheScreen();
    });

    it('"En attente" shows only the earnings not sent yet', async () => {
      earningsOfApi({ payments: [KOFFI, AYA] });
      const { user } = await openEarnings();

      await screen.findByText(/Koffi/);
      await user.press(pill('En attente'));

      expect(await screen.findByText(/Aya/)).toBeOnTheScreen();
      expect(screen.queryByText(/Koffi/)).not.toBeOnTheScreen();
    });

    it('"Payés" shows only the earnings already sent', async () => {
      earningsOfApi({ payments: [KOFFI, AYA] });
      const { user } = await openEarnings();

      await screen.findByText(/Aya/);
      await user.press(pill('Payés'));

      expect(await screen.findByText(/Koffi/)).toBeOnTheScreen();
      expect(screen.queryByText(/Aya/)).not.toBeOnTheScreen();
    });

    it('"Tout" shows every earning again', async () => {
      earningsOfApi({ payments: [KOFFI, AYA] });
      const { user } = await openEarnings();

      await screen.findByText(/Koffi/);
      await user.press(pill('Payés'));
      await user.press(pill('Tout'));

      expect(await screen.findByText(/Aya/)).toBeOnTheScreen();
      expect(screen.getByText(/Koffi/)).toBeOnTheScreen();
    });
  });

  describe('shows the client first name, date, car, "+63 750 F" and state on each row, without method nor number', () => {
    it('shows the first name of the client, the date and the car', async () => {
      earningsOfApi({ payments: [KOFFI] });
      await openEarnings();

      expect(await screen.findByText(/Koffi/)).toBeOnTheScreen();
      expect(
        screen.getByText(literal(formatShortDate('2026-11-24T09:00:00.000Z'))),
      ).toBeOnTheScreen();
      expect(screen.getByText(/Toyota Corolla/)).toBeOnTheScreen();
    });

    it('shows the amount received from the API as "+63 750 F"', async () => {
      earningsOfApi({ payments: [KOFFI] });
      await openEarnings();

      expect(await screen.findByText(literal('+63 750 F'))).toBeOnTheScreen();
    });

    it('shows the amount of the API, never one computed from the price', async () => {
      earningsOfApi({
        payments: [
          makeOwnerPayment({ amount: 61234, rental_total_price: 75000, platform_fee: 11250 }),
        ],
      });
      await openEarnings();

      expect(await screen.findByText(literal(`+${formatAmount(61234)}`))).toBeOnTheScreen();
      expect(screen.queryByText(literal(formatAmount(75000)))).not.toBeOnTheScreen();
    });

    it.each([
      ['success', 'Payé'],
      ['pending', 'En attente'],
    ] as const)('shows the state of a %s earning as "%s"', async (status, label) => {
      earningsOfApi({ payments: [makeOwnerPayment({ status })] });
      await openEarnings();

      await screen.findByText(/Koffi/);
      // The "En attente" pill may carry the same text: the row adds one more.
      const exact = new RegExp(`^${label}$`);
      const inPills = screen.queryAllByRole('button', { name: exact }).length;
      expect(screen.getAllByText(exact).length).toBeGreaterThan(inPills);
    });

    it('does not show the payout method nor the number the money was sent to', async () => {
      earningsOfApi({
        payments: [
          makeOwnerPayment({
            destination_number: asApiText('+2250707123456'),
            sent_at: asApiText('2026-11-24T09:05:00.000Z'),
          }),
        ],
      });
      await openEarnings();

      await screen.findByText(/Koffi/);
      expect(screen.queryByText(/wave|orange|mtn|moov/i)).not.toBeOnTheScreen();
      expect(screen.queryByText(/\+225/)).not.toBeOnTheScreen();
      expect(screen.queryByText(literal(formatPhone('+2250707123456')))).not.toBeOnTheScreen();
    });

    it('a touched earning opens its detail', async () => {
      earningsOfApi({ payments: [makeOwnerPayment({ id: 'owner-payment-9' })] });
      const { user, app } = await openEarnings();

      await user.press(await screen.findByText(/Koffi/));

      expect(await screen.findByText('Détail du gain')).toBeOnTheScreen();
      expect(app).toHavePathname('/earnings/owner-payment-9');
    });
  });

  describe('never uses the words "reversement" nor "commission" (D-016)', () => {
    it('shows neither word', async () => {
      earningsOfApi({ payments: [KOFFI, AYA] });
      await openEarnings();

      await screen.findByText(/Koffi/);
      expect(screen.queryByText(/reversement/i)).not.toBeOnTheScreen();
      expect(screen.queryByText(/commission/i)).not.toBeOnTheScreen();
    });
  });

  describe('handles the states of the data', () => {
    it('shows a message and "Réessayer" when the earnings cannot load', async () => {
      server.use(http.get(api('/payments/owner'), () => fail(500, 'Internal server error')));
      await openEarnings();

      const alert = await screen.findByRole('alert');
      expect(alert).toBeOnTheScreen();
      expect(within(alert).queryByText(/Internal server error/)).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Réessayer' })).toBeOnTheScreen();
    });
  });
});
