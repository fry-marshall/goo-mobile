import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import PayRoute from '@/app/(private)/rentals/[id]/pay';
import { formatAmount } from '@/lib/format';
import { api, ok } from '@/test/envelope';
import { makePaymentAttempt } from '@/test/factories/payment';
import { makeApprovedRenterRental, makeRentals } from '@/test/factories/rental';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const ROUTES = {
  'rentals/[id]/pay': PayRoute,
  'rentals/[id]/checkout': () => <Text>Page Jeko</Text>,
};

const OPERATORS = ['Wave', 'Orange Money', 'MTN Mobile Money', 'Moov Money', 'Djamo'] as const;

function plain(text: string): string {
  return text.replace(/\s/g, ' ');
}

/** Keeps every body sent to POST /payments/rentals/:rentalId, with its rental id. */
function captureAttempts(
  reply: () => Response | Promise<Response> = () => ok(makePaymentAttempt(), 201),
) {
  const attempts: { rentalId: string; body: unknown }[] = [];
  server.use(
    http.post(api('/payments/rentals/:rentalId'), async ({ params, request }) => {
      attempts.push({ rentalId: String(params.rentalId), body: await request.json() });
      return reply();
    }),
  );
  return attempts;
}

async function openPay() {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/rentals/rental-1/pay' });
  return { user, router };
}

beforeEach(() => {
  setSignedIn();
  server.use(
    http.get(api('/rentals/me'), () =>
      ok(makeRentals({ as_renter: [makeApprovedRenterRental({ total_price: 60000 })] })),
    ),
  );
});

describe('4. Rent a car — PaySheetScreen', () => {
  describe('offers Wave, Orange Money, MTN Mobile Money, Moov Money and Djamo, then opens the Jeko page', () => {
    it('says "Payer 60 000 F avec" with the total of the API', async () => {
      await openPay();

      expect(await screen.findByText(plain(`Payer ${formatAmount(60000)} avec`))).toBeOnTheScreen();
    });

    it.each(OPERATORS)('offers %s', async (operator) => {
      await openPay();

      expect(await screen.findByRole('button', { name: operator })).toBeOnTheScreen();
    });

    it('asks the API for a payment with the chosen operator', async () => {
      const attempts = captureAttempts();
      const { user } = await openPay();

      await user.press(await screen.findByRole('button', { name: 'Orange Money' }));

      await waitFor(() => expect(attempts).toHaveLength(1));
      expect(attempts[0]).toEqual({ rentalId: 'rental-1', body: { payment_method: 'orange' } });
    });

    it('opens the Jeko page of the API with the reference of the attempt', async () => {
      captureAttempts(() =>
        ok(
          makePaymentAttempt({
            reference: 'RK-PAY-0042',
            payment_method: 'djamo',
            redirect_url: 'https://pay.jeko.test/checkout/RK-PAY-0042',
          }),
          201,
        ),
      );
      const { user, router } = await openPay();

      await user.press(await screen.findByRole('button', { name: 'Djamo' }));

      await waitFor(() => expect(router.getPathname()).toBe('/rentals/rental-1/checkout'));
      expect(router.getSearchParams()).toEqual(
        expect.objectContaining({
          url: 'https://pay.jeko.test/checkout/RK-PAY-0042',
          reference: 'RK-PAY-0042',
        }),
      );
    });

    it('starts one payment attempt at a time', async () => {
      let release: () => void = () => {};
      const answered = new Promise<void>((resolve) => {
        release = resolve;
      });
      const attempts = captureAttempts(async () => {
        await answered;
        return ok(makePaymentAttempt(), 201);
      });
      const { user, router } = await openPay();

      await user.press(await screen.findByRole('button', { name: 'Wave' }));
      await waitFor(() => expect(attempts).toHaveLength(1));

      // The operators give way to « Connexion à Wave… » until Jeko answers.
      expect(screen.queryByRole('button', { name: 'Moov Money' })).not.toBeOnTheScreen();
      expect(attempts).toHaveLength(1);

      release();
      await waitFor(() => expect(router.getPathname()).toBe('/rentals/rental-1/checkout'));
    });
  });

  it('says "Connexion à Wave…" while Jeko opens its page', async () => {
    let release: () => void = () => {};
    const answered = new Promise<void>((resolve) => {
      release = resolve;
    });
    captureAttempts(async () => {
      await answered;
      return ok(makePaymentAttempt(), 201);
    });
    const { user } = await openPay();

    await user.press(await screen.findByRole('button', { name: 'Wave' }));

    expect(await screen.findByText('Connexion à Wave…')).toBeOnTheScreen();
    expect(screen.getByText(/jusqu'à 30 secondes/)).toBeOnTheScreen();
    release();
  });

  it('gives the operators back when the API refuses, with the reason', async () => {
    captureAttempts(() => new Response(null, { status: 500 }));
    const { user } = await openPay();

    await user.press(await screen.findByRole('button', { name: 'Wave' }));

    expect(await screen.findByRole('alert')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Orange Money' })).toBeOnTheScreen();
  });
});
