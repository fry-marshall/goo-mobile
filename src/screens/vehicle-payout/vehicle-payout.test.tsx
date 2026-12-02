import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import PayoutRoute from '@/app/(private)/vehicles/new/payout';
import type { PayoutAccountListItemDto } from '@/api/generated/model';
import { useNewVehicleStore } from '@/features/vehicles/new-vehicle-store';
import { formatPhone } from '@/lib/phone';
import { api, ok } from '@/test/envelope';
import { makePayoutAccount, makeUser } from '@/test/factories/user';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const requests = trackRequests();

const ROUTES = {
  'vehicles/new/payout': PayoutRoute,
  'vehicles/new/identity': () => <Text>Votre pièce d&apos;identité</Text>,
  'vehicles/new/photos': () => <Text>Les photos</Text>,
};

const CHOICE = /^(button|radio)$/;
const OPERATORS = ['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money'] as const;

function literal(text: string): RegExp {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

/** The payout numbers of the account; POST bodies are kept. */
function accountsOfApi(accounts: PayoutAccountListItemDto[]) {
  const created: unknown[] = [];
  server.use(
    http.get(api('/users/me'), () => ok(makeUser({ phone: '+2250707123456' }))),
    http.get(api('/users/me/payout-accounts'), () => ok(accounts)),
    http.post(api('/users/me/payout-accounts'), async ({ request }) => {
      const body = (await request.json()) as { operator: string; phone: string };
      created.push(body);
      return ok({ id: 'payout-new', ...body }, 201);
    }),
  );
  return created;
}

async function openPayout() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/vehicles/new/payout' });
  await screen.findByText('Où recevoir vos gains ?');
  return { user, app };
}

beforeEach(() => {
  setSignedIn();
  useNewVehicleStore.getState().reset();
});

describe('6. Put your car on GoO — VehiclePayoutScreen', () => {
  describe('offers Wave, Orange Money, MTN MoMo or Moov Money with a number pre-filled with the account number', () => {
    it.each(OPERATORS)('offers %s the first time', async (operator) => {
      accountsOfApi([]);
      await openPayout();

      expect(await screen.findByRole(CHOICE, { name: operator })).toBeOnTheScreen();
    });

    it('pre-fills the number of the account', async () => {
      accountsOfApi([]);
      await openPayout();

      expect(await screen.findByPlaceholderText('07 00 00 00 00')).toHaveDisplayValue(
        /07\s?07\s?12\s?34\s?56/,
      );
    });

    it('saves the operator and the number, and keeps it for the car', async () => {
      const created = accountsOfApi([]);
      const { user, app } = await openPayout();

      await user.press(await screen.findByRole(CHOICE, { name: 'Orange Money' }));
      await user.press(screen.getByRole('button', { name: 'Continuer' }));

      await waitFor(() =>
        expect(created).toEqual([{ operator: 'orange', phone: '+2250707123456' }]),
      );
      await waitFor(() => expect(useNewVehicleStore.getState().payoutAccountId).toBe('payout-new'));
      await waitFor(() => expect(app.getPathname()).not.toBe('/vehicles/new/payout'));
    });

    it('keeps "Continuer" grey until an operator is chosen', async () => {
      accountsOfApi([]);
      await openPayout();

      await screen.findByRole(CHOICE, { name: 'Wave' });
      expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled();
    });
  });

  describe('the next times, lets the owner pick one of their numbers or add one', () => {
    const WAVE = makePayoutAccount({
      id: 'payout-wave',
      operator: 'wave',
      phone: '+2250707123456',
    });
    const ORANGE = makePayoutAccount({
      id: 'payout-orange',
      operator: 'orange',
      phone: '+2250505060708',
    });

    it('lists the numbers of the account', async () => {
      accountsOfApi([WAVE, ORANGE]);
      await openPayout();

      expect(await screen.findByText(literal(formatPhone(ORANGE.phone)))).toBeOnTheScreen();
      expect(screen.getByText(literal(formatPhone(WAVE.phone)))).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: /^Ajouter un/ })).toBeOnTheScreen();
    });

    it('keeps the picked number for the car, without creating one', async () => {
      const created = accountsOfApi([WAVE, ORANGE]);
      const { user, app } = await openPayout();

      await user.press(
        await screen.findByRole(CHOICE, { name: literal(formatPhone(ORANGE.phone)) }),
      );
      await user.press(screen.getByRole('button', { name: 'Continuer' }));

      await waitFor(() => expect(app.getPathname()).not.toBe('/vehicles/new/payout'));
      expect(useNewVehicleStore.getState().payoutAccountId).toBe('payout-orange');
      expect(created).toEqual([]);
      expect(requestsTo(requests, 'POST', '/users/me/payout-accounts')).toEqual([]);
    });

    it('"Ajouter un numéro" offers the operators and the number again', async () => {
      accountsOfApi([WAVE]);
      const { user } = await openPayout();

      await user.press(await screen.findByRole('button', { name: /^Ajouter un/ }));

      expect(await screen.findByRole(CHOICE, { name: 'Moov Money' })).toBeOnTheScreen();
      expect(screen.getByPlaceholderText('07 00 00 00 00')).toBeOnTheScreen();
    });
  });
});
