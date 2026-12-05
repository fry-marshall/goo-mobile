import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import PayoutAccountsRoute from '@/app/(private)/account/payout-accounts/index';
import PayoutAccountRoute from '@/app/(private)/account/payout-accounts/[id]/index';
import type { PayoutAccountListItemDto } from '@/api/generated/model';
import { useToastStore } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { PAYOUT_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { formatPhone } from '@/lib/phone';
import { api, fail, ok } from '@/test/envelope';
import { makePayoutAccount } from '@/test/factories/user';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const ROUTES = {
  'account/payout-accounts/index': PayoutAccountsRoute,
  'account/payout-accounts/new': () => <Text>Nouveau numéro</Text>,
  'account/payout-accounts/[id]/index': PayoutAccountRoute,
  'account/payout-accounts/[id]/edit': () => <Text>Modifier un numéro</Text>,
};

const WAVE = makePayoutAccount({
  id: 'payout-wave',
  operator: 'wave',
  phone: '+2250707123456',
  vehicles_count: 1,
});
const ORANGE = makePayoutAccount({
  id: 'payout-orange',
  operator: 'orange',
  phone: '+2250505060708',
  vehicles_count: 0,
});

const IN_USE_MESSAGE =
  ACCOUNT_ERROR_MESSAGES.PAYOUT_ACCOUNT_IN_USE ?? PAYOUT_ERROR_MESSAGES.PAYOUT_ACCOUNT_IN_USE;

type User = ReturnType<typeof userEvent.setup>;

function literal(text: string): RegExp {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return new RegExp(text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

/** The payout numbers of the account; DELETE answers with reply (ids are kept). */
function accountsOfApi(accounts: PayoutAccountListItemDto[], reply?: () => Response) {
  let current = accounts;
  const deleted: string[] = [];
  server.use(
    http.get(api('/users/me/payout-accounts'), () => ok(current)),
    http.delete(api('/users/me/payout-accounts/:id'), ({ params }) => {
      deleted.push(String(params.id));
      if (reply) return reply();
      current = current.filter((account) => account.id !== params.id);
      return ok({ message: 'Payout number removed' });
    }),
  );
  return deleted;
}

async function openAccounts() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/account/payout-accounts' });
  expect(await screen.findByText(literal(formatPhone(WAVE.phone)))).toBeOnTheScreen();
  return { user, app };
}

/** Opens the number, touches « Supprimer ce numéro », then confirms. */
async function deleteNumber(user: User, account: PayoutAccountListItemDto) {
  const operator = account.operator === 'wave' ? 'Wave' : 'Orange Money';
  await user.press(
    screen.getByRole('button', { name: `${operator} ${formatPhone(account.phone)}` }),
  );
  await user.press(await screen.findByRole('button', { name: 'Supprimer ce numéro' }));
  await user.press(screen.getByRole('button', { name: 'Oui, supprimer' }));
}

/** Shown on the screen or in the small message at the bottom. */
async function expectMessage(text: string) {
  await waitFor(() =>
    expect(screen.queryByText(text) !== null || useToastStore.getState().message === text).toBe(
      true,
    ),
  );
}

beforeEach(() => {
  setSignedIn();
  useToastStore.getState().hide();
});

describe('10. My account — PayoutAccountsScreen', () => {
  describe('lists operator and number, with "Ajouter un numéro"', () => {
    it('shows each number with its operator', async () => {
      accountsOfApi([WAVE, ORANGE]);
      await openAccounts();

      expect(screen.getByText('Wave')).toBeOnTheScreen();
      expect(screen.getByText('Orange Money')).toBeOnTheScreen();
      expect(screen.getByText(literal(formatPhone(ORANGE.phone)))).toBeOnTheScreen();
    });

    it('"Ajouter un numéro" opens the new number screen', async () => {
      accountsOfApi([WAVE]);
      const { user } = await openAccounts();

      await user.press(screen.getByRole('button', { name: 'Ajouter un numéro' }));

      expect(await screen.findByText('Nouveau numéro')).toBeOnTheScreen();
    });
  });

  describe('opens a number with its chevron, then changes or deletes it there (Shallmar, 5/12)', () => {
    it('shows no « Modifier » nor « Supprimer » on the list', async () => {
      accountsOfApi([WAVE, ORANGE]);
      await openAccounts();

      expect(screen.queryByRole('button', { name: /^Modifier/ })).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /^Supprimer/ })).not.toBeOnTheScreen();
    });

    it('opens the detail of the number touched, and « Modifier » there', async () => {
      accountsOfApi([WAVE, ORANGE]);
      const { user, app } = await openAccounts();

      await user.press(screen.getByRole('button', { name: `Wave ${formatPhone(WAVE.phone)}` }));

      expect(
        await screen.findByText('1 voiture reçoit ses gains sur ce numéro.'),
      ).toBeOnTheScreen();
      expect(app).toHavePathname(`/account/payout-accounts/${WAVE.id}`);

      await user.press(screen.getByRole('button', { name: 'Modifier' }));
      expect(await screen.findByText('Modifier un numéro')).toBeOnTheScreen();
    });
  });

  describe('refuses with a simple message to delete a number linked to a car (409 PAYOUT_ACCOUNT_IN_USE)', () => {
    it('has a simple message for PAYOUT_ACCOUNT_IN_USE', () => {
      expect(IN_USE_MESSAGE).toEqual(expect.any(String));
    });

    it('shows the simple message, never the server text, and keeps the number', async () => {
      const deleted = accountsOfApi([WAVE], () =>
        fail(
          409,
          'This payout number is linked to a vehicle: change the vehicle first',
          'PAYOUT_ACCOUNT_IN_USE',
        ),
      );
      const { user } = await openAccounts();

      await deleteNumber(user, WAVE);

      await waitFor(() => expect(deleted).toEqual(['payout-wave']));
      await expectMessage(IN_USE_MESSAGE ?? 'PAYOUT_ACCOUNT_IN_USE message');
      expect(screen.queryByText(/This payout number is linked to a vehicle/)).not.toBeOnTheScreen();
      expect(screen.getByText(literal(formatPhone(WAVE.phone)))).toBeOnTheScreen();
    });

    it('removes a number no car uses, then says « Numéro supprimé »', async () => {
      const deleted = accountsOfApi([WAVE, ORANGE]);
      const { user } = await openAccounts();

      await deleteNumber(user, ORANGE);

      await waitFor(() => expect(deleted).toEqual(['payout-orange']));
      await expectMessage('Numéro supprimé');
      await waitFor(() =>
        expect(screen.queryByText(literal(formatPhone(ORANGE.phone)))).not.toBeOnTheScreen(),
      );
    });
  });
});
