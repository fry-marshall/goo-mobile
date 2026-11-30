import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import HandoverRoute from '@/app/(private)/owner-rentals/[id]/handover';
import { formatAmount } from '@/lib/format';
import { api, fail, ok } from '@/test/envelope';
import { makeCodeValidation, makeOwnerRental, makeRentals } from '@/test/factories/rental';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';

const requests = trackRequests();

const ROUTES = { 'owner-rentals/[id]/handover': HandoverRoute };

const KOFFI_PAID = makeOwnerRental({
  id: 'rental-koffi',
  status: 'paid',
  request_expires_at: null,
  renter: { display_name: 'Koffi', phone: '+2250101020304' },
  payment: { id: 'payment-1', reference: 'RK-PAY-0001', status: 'success', paid_at: null },
  owner_amount: 63750,
});

function escape(text: string): string {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** "<operator> 07 07 12 34 56", with or without the +225 the phone formatter puts first. */
function payoutSentence(amount: number, operator: string, nationalGroups: string): RegExp {
  return new RegExp(
    `Vous recevez ${escape(formatAmount(amount))} sur votre ${escape(operator)} (\\+225 )?${escape(
      nationalGroups,
    )} dans quelques minutes\\.`,
  );
}

type CodeAnswer = () => Response;

/** PUT /rentals/code answers with reply once `release` is called; the bodies are kept. */
function codeCheckOfApi(reply: CodeAnswer) {
  const bodies: unknown[] = [];
  let release: () => void = () => undefined;
  const answered = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.put(api('/rentals/code'), async ({ request }) => {
      bodies.push(await request.json());
      await answered;
      return reply();
    }),
  );
  return { bodies, release: () => release() };
}

async function openHandover() {
  server.use(http.get(api('/rentals/me'), () => ok(makeRentals({ as_owner: [KOFFI_PAID] }))));
  const user = userEvent.setup();
  await renderRoutes(ROUTES, { initialUrl: '/owner-rentals/rental-koffi/handover' });
  expect(await screen.findByText('Le code de Koffi')).toBeOnTheScreen();
  return user;
}

async function typeCode(user: ReturnType<typeof userEvent.setup>, code: string) {
  for (const digit of code) {
    await user.press(screen.getByRole('button', { name: digit }));
  }
}

beforeEach(() => {
  setSignedIn();
});

describe('8. Answer requests and hand over the keys — HandoverScreen', () => {
  describe('says "On vérifie le code…", then "Tout est bon ! Donnez les clés à Koffi. Vous recevez 63 750 F sur votre <opérateur> <numéro> dans quelques minutes." with the amount and number of the API', () => {
    it('says "On vérifie le code…" while the API checks the code', async () => {
      const check = codeCheckOfApi(() => ok(makeCodeValidation({ id: 'rental-koffi' })));
      const user = await openHandover();

      await typeCode(user, '4821');

      expect(await screen.findByText('On vérifie le code…')).toBeOnTheScreen();
      check.release();
      expect(await screen.findByText(/Tout est bon !/)).toBeOnTheScreen();
    });

    it('says "Tout est bon ! Donnez les clés à Koffi." and what the owner receives on Wave', async () => {
      const check = codeCheckOfApi(() => ok(makeCodeValidation({ id: 'rental-koffi' })));
      check.release();
      const user = await openHandover();

      await typeCode(user, '4821');

      expect(await screen.findByText(/Tout est bon ! Donnez les clés à Koffi\./)).toBeOnTheScreen();
      expect(screen.getByText(payoutSentence(63750, 'Wave', '07 07 12 34 56'))).toBeOnTheScreen();
    });

    it('takes the amount, the operator and the number from the API answer', async () => {
      const check = codeCheckOfApi(() =>
        ok(
          makeCodeValidation({
            id: 'rental-koffi',
            owner_amount: 85000,
            payout: { operator: 'orange', phone: '+2250505060708' },
          }),
        ),
      );
      check.release();
      const user = await openHandover();

      await typeCode(user, '4821');

      expect(
        await screen.findByText(payoutSentence(85000, 'Orange Money', '05 05 06 07 08')),
      ).toBeOnTheScreen();
    });
  });

  describe('turns the boxes red and says "Ce n\'est pas le bon code. Redemandez-le à Koffi." on a wrong code', () => {
    it('says "Ce n\'est pas le bon code. Redemandez-le à Koffi."', async () => {
      const check = codeCheckOfApi(() => fail(400, 'Invalid validation code'));
      check.release();
      const user = await openHandover();

      await typeCode(user, '1111');

      expect(
        await screen.findByText("Ce n'est pas le bon code. Redemandez-le à Koffi."),
      ).toBeOnTheScreen();
      expect(screen.queryByText(/Tout est bon !/)).not.toBeOnTheScreen();
    });

    it('lets the owner type the code again', async () => {
      const check = codeCheckOfApi(() => fail(400, 'Invalid validation code'));
      check.release();
      const user = await openHandover();

      await typeCode(user, '1111');
      await screen.findByText("Ce n'est pas le bon code. Redemandez-le à Koffi.");

      expect(screen.getByRole('button', { name: '1' })).toBeEnabled();
    });
  });

  describe('never checks the code in the app', () => {
    it('sends the typed code and the rental to the API', async () => {
      const check = codeCheckOfApi(() => ok(makeCodeValidation({ id: 'rental-koffi' })));
      check.release();
      const user = await openHandover();

      await typeCode(user, '4821');

      await screen.findByText(/Tout est bon !/);
      expect(check.bodies).toEqual([{ rentalId: 'rental-koffi', code: '4821' }]);
    });

    it('says the keys can be handed over only once the API says yes', async () => {
      const check = codeCheckOfApi(() => ok(makeCodeValidation({ id: 'rental-koffi' })));
      const user = await openHandover();

      await typeCode(user, '4821');
      await screen.findByText('On vérifie le code…');

      expect(screen.queryByText(/Tout est bon !/)).not.toBeOnTheScreen();
      check.release();
      expect(await screen.findByText(/Tout est bon !/)).toBeOnTheScreen();
    });
  });

  describe('sends one request only when touched twice (button disabled while sending)', () => {
    it('greys the keypad while the code is checked', async () => {
      const check = codeCheckOfApi(() => ok(makeCodeValidation({ id: 'rental-koffi' })));
      const user = await openHandover();

      await typeCode(user, '4821');
      await screen.findByText('On vérifie le code…');

      // Greyed or hidden: no key can be touched while the API checks the code.
      expect(screen.queryByRole('button', { name: '1', disabled: false })).not.toBeOnTheScreen();
      check.release();
      await screen.findByText(/Tout est bon !/);
    });

    it('sends the code once, even when keys are touched again while it is checked', async () => {
      const check = codeCheckOfApi(() => ok(makeCodeValidation({ id: 'rental-koffi' })));
      const user = await openHandover();

      await typeCode(user, '4821');
      await screen.findByText('On vérifie le code…');
      for (const key of screen.queryAllByRole('button', { name: '1' })) {
        await user.press(key);
      }
      check.release();

      expect(await screen.findByText(/Tout est bon !/)).toBeOnTheScreen();
      await waitFor(() => expect(check.bodies).toHaveLength(1));
      expect(requestsTo(requests, 'PUT', '/rentals/code')).toHaveLength(1);
    });
  });
});
