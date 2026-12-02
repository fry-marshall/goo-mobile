import { screen, userEvent } from '@testing-library/react-native';
import { http } from 'msw';

import PaymentsRoute from '@/app/(private)/payments/index';
import type { RenterPaymentsResponseDto } from '@/api/generated/model';
import { formatAmount } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { api, fail, ok } from '@/test/envelope';
import { makeRenterPayment, makeRenterPayments } from '@/test/factories/payment';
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
  'payments/index': PaymentsRoute,
  'payments/[id]': () => <Text>Détail du paiement</Text>,
};

function literal(text: string): RegExp {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return new RegExp(text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

function paymentsOfApi(payments: Partial<RenterPaymentsResponseDto>) {
  server.use(http.get(api('/payments/me'), () => ok(makeRenterPayments(payments))));
}

async function openPayments(now = '2026-11-30T10:00:00.000Z') {
  jest.useFakeTimers({ now: new Date(now), doNotFake: [...REAL_TIMERS] });
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/payments' });
  return { user, app };
}

beforeEach(() => {
  setSignedIn();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('5. My rentals and my payments — MyPaymentsScreen', () => {
  describe('says "Payé en novembre · 158 000 F" with monthly_total from the API', () => {
    it('says "Payé en novembre · 158 000 F"', async () => {
      // The listed payment is 25 000 F: the header is monthly_total, never a sum made here.
      paymentsOfApi({ payments: [makeRenterPayment({ amount: 25000 })], monthly_total: 158000 });
      await openPayments('2026-11-30T10:00:00.000Z');

      expect(await screen.findByText('Payé en novembre')).toBeOnTheScreen();
      expect(screen.getByText(literal('158 000 F'))).toBeOnTheScreen();
    });

    it('names the current month and its total from the API', async () => {
      paymentsOfApi({ monthly_total: 42000 });
      await openPayments('2026-12-02T10:00:00.000Z');

      expect(await screen.findByText('Payé en décembre')).toBeOnTheScreen();
      expect(screen.getByText(literal(`${formatAmount(42000)}`))).toBeOnTheScreen();
    });
  });

  describe('lists each payment with its car, date, amount and state', () => {
    it('shows the car, the amount and the state of a payment', async () => {
      paymentsOfApi({ payments: [makeRenterPayment({ amount: 61234, status: 'success' })] });
      await openPayments();

      expect(await screen.findByText(/Toyota Corolla/)).toBeOnTheScreen();
      expect(screen.getByText(literal(formatAmount(61234)))).toBeOnTheScreen();
      expect(screen.getByText(/Payé$/)).toBeOnTheScreen();
    });

    it('a touched payment opens its detail', async () => {
      paymentsOfApi({ payments: [makeRenterPayment({ id: 'payment-9' })] });
      const { user, app } = await openPayments();

      await user.press(await screen.findByText(/Toyota Corolla/));

      expect(await screen.findByText('Détail du paiement')).toBeOnTheScreen();
      expect(app).toHavePathname('/payments/payment-9');
    });
  });

  describe('shows no payment method nor number in the list', () => {
    it.each([
      ['wave', 'Wave'],
      ['orange', 'Orange'],
      ['mtn', 'MTN'],
      ['moov', 'Moov'],
      ['djamo', 'Djamo'],
    ] as const)('does not show the method %s', async (method, label) => {
      paymentsOfApi({ payments: [makeRenterPayment({ payment_method: method })] });
      await openPayments();

      await screen.findByText(/Toyota Corolla/);
      expect(screen.queryByText(new RegExp(label, 'i'))).not.toBeOnTheScreen();
    });

    it('does not show any phone number', async () => {
      paymentsOfApi({ payments: [makeRenterPayment()] });
      await openPayments();

      await screen.findByText(/Toyota Corolla/);
      expect(screen.queryByText(/\+225/)).not.toBeOnTheScreen();
      expect(screen.queryByText(literal(formatPhone('+2250707123456')))).not.toBeOnTheScreen();
    });
  });

  describe('handles the states of the data', () => {
    it('shows a message and "Réessayer" when the payments cannot load', async () => {
      server.use(http.get(api('/payments/me'), () => fail(500, 'Internal server error')));
      await openPayments();

      expect(await screen.findByRole('alert')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Réessayer' })).toBeOnTheScreen();
    });
  });
});
