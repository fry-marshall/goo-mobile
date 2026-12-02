import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import PaidRoute from '@/app/(private)/rentals/[id]/paid';
import type { PaymentVerifiedResponseDtoStatus } from '@/api/generated/model';
import { PAYMENT_NOT_DONE_MESSAGE } from '@/features/rentals/messages';
import { api, ok } from '@/test/envelope';
import { makePaymentVerified } from '@/test/factories/payment';
import {
  makeApprovedRenterRental,
  makePaidRenterRental,
  makeRentals,
} from '@/test/factories/rental';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const requests = trackRequests();

const ROUTES = {
  index: () => <Text>Accueil</Text>,
  'rentals/[id]/paid': PaidRoute,
  'rentals/[id]/pay': () => <Text>Payer avec</Text>,
};

// The poll runs every 3 s (PAYMENT_POLL_INTERVAL_MS).
const POLL_WAIT = { timeout: 8000 };

/**
 * GET /payments/verify answers "pending" for the first calls, then the final status;
 * GET /rentals/me keeps the rental approved until the API has confirmed the payment.
 */
function paymentOfApi(final: PaymentVerifiedResponseDtoStatus, pendingCalls = 1) {
  let calls = 0;
  let confirmed = false;
  server.use(
    http.get(api('/payments/verify'), () => {
      calls += 1;
      const status = calls <= pendingCalls ? 'pending' : final;
      if (status === 'success') confirmed = true;
      return ok(makePaymentVerified({ status }));
    }),
    http.get(api('/rentals/me'), () =>
      ok(
        makeRentals({
          as_renter: [confirmed ? makePaidRenterRental() : makeApprovedRenterRental()],
        }),
      ),
    ),
  );
}

async function openResult(query = '') {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, {
    initialUrl: `/rentals/rental-1/paid?reference=RK-PAY-0001${query}`,
  });
  return { user, router };
}

beforeEach(() => {
  setSignedIn();
});

describe('4. Rent a car — PaymentResultScreen', () => {
  describe('shows "Payé" only after the API confirms the payment, not on the Jeko return alone', () => {
    it('asks the API about the attempt of the Jeko return', async () => {
      paymentOfApi('success');
      await openResult();

      await waitFor(() => expect(requestsTo(requests, 'GET', '/payments/verify')).not.toEqual([]));
      const [verify] = requestsTo(requests, 'GET', '/payments/verify');
      expect(verify?.url.searchParams.get('reference')).toBe('RK-PAY-0001');
    });

    it('does not say "Payé" while the API says pending', async () => {
      paymentOfApi('success', 99);
      await openResult();

      await waitFor(() => expect(requestsTo(requests, 'GET', '/payments/verify')).not.toEqual([]));
      expect(screen.queryByText(/Payé/)).not.toBeOnTheScreen();
    });

    it('says "Payé" and "La Toyota Corolla est à vous" once the API confirms', async () => {
      paymentOfApi('success');
      await openResult();

      expect(await screen.findByText(/Payé/, {}, POLL_WAIT)).toBeOnTheScreen();
      expect(screen.getByText(/La Toyota Corolla est à vous/)).toBeOnTheScreen();
    }, 15000);
  });

  describe('goes back to "À payer" with a simple message after a failed or cancelled payment', () => {
    it.each(['failed', 'cancelled'] as const)(
      'shows the message and never "Payé" when the payment is %s',
      async (final) => {
        paymentOfApi(final);
        await openResult();

        expect(await screen.findByText(PAYMENT_NOT_DONE_MESSAGE, {}, POLL_WAIT)).toBeOnTheScreen();
        expect(screen.queryByText(/Payé/)).not.toBeOnTheScreen();
      },
      15000,
    );

    it('offers to pay again', async () => {
      paymentOfApi('failed');
      const { user, router } = await openResult();

      await user.press(await screen.findByRole('button', { name: 'Payer' }, POLL_WAIT));

      await waitFor(() => expect(router.getPathname()).toBe('/rentals/rental-1/pay'));
    }, 15000);
  });

  describe('never leaves the payer stuck on "en cours" after cancelling on Jeko (Shallmar, 2/12)', () => {
    it('says "Validez sur votre téléphone" with "Choisir un autre moyen" and "Plus tard" while pending', async () => {
      paymentOfApi('pending');
      await openResult('&method=wave');

      expect(await screen.findByText('Validez sur votre téléphone')).toBeOnTheScreen();
      expect(screen.getByText(/^Wave vous demande de valider/)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Choisir un autre moyen' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Plus tard' })).toBeOnTheScreen();
    });

    it("says the payment did not go through when Jeko's page was closed", async () => {
      paymentOfApi('pending');
      const { user, router } = await openResult('&closed=1');

      expect(await screen.findByText(PAYMENT_NOT_DONE_MESSAGE)).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Payer' }));

      await waitFor(() => expect(router.getPathname()).toBe('/rentals/rental-1/pay'));
    });
  });

  it.todo('stops waiting at the API deadline and offers to try again');
});
