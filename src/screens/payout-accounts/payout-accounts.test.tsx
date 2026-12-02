import { screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { http } from 'msw';

import PayoutAccountsRoute from '@/app/(private)/account/payout-accounts/index';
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
  'account/payout-accounts/[id]': () => <Text>Modifier un numéro</Text>,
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

/** Touches "Supprimer" on the first number, then confirms if the app asks. */
async function deleteFirstNumber(user: User) {
  await user.press(screen.getAllByRole('button', { name: /Supprimer/ })[0]!);
  const dialog = screen.queryByRole('alert');
  if (dialog) {
    const buttons = within(dialog).getAllByRole('button', { name: /Supprimer|Oui/ });
    await user.press(buttons[0]!);
  }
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

  it('"Modifier" opens the number to change it', async () => {
    accountsOfApi([WAVE, ORANGE]);
    const { user, app } = await openAccounts();

    await user.press(
      screen.getByRole('button', { name: `Modifier Wave ${formatPhone(WAVE.phone)}` }),
    );

    await waitFor(() => expect(app.getPathname()).toBe(`/account/payout-accounts/${WAVE.id}`));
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

      await deleteFirstNumber(user);

      await waitFor(() => expect(deleted).toEqual(['payout-wave']));
      await expectMessage(IN_USE_MESSAGE ?? 'PAYOUT_ACCOUNT_IN_USE message');
      expect(screen.queryByText(/This payout number is linked to a vehicle/)).not.toBeOnTheScreen();
      expect(screen.getByText(literal(formatPhone(WAVE.phone)))).toBeOnTheScreen();
    });

    it('removes a number no car uses', async () => {
      const deleted = accountsOfApi([WAVE, ORANGE]);
      const { user } = await openAccounts();

      const orangeIndex = screen
        .getAllByText(/07 07 12 34 56|05 05 06 07 08/)
        .findIndex((node) => String(node.props.children).includes('05 05 06 07 08'));
      await user.press(screen.getAllByRole('button', { name: /Supprimer/ })[orangeIndex]!);
      const dialog = screen.queryByRole('alert');
      if (dialog) {
        await user.press(within(dialog).getAllByRole('button', { name: /Supprimer|Oui/ })[0]!);
      }

      await waitFor(() => expect(deleted).toEqual(['payout-orange']));
      await waitFor(() =>
        expect(screen.queryByText(literal(formatPhone(ORANGE.phone)))).not.toBeOnTheScreen(),
      );
    });
  });
});
