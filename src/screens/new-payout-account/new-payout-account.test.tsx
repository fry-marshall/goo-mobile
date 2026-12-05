import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import NewPayoutAccountRoute from '@/app/(private)/account/payout-accounts/new';
import EditPayoutAccountRoute from '@/app/(private)/account/payout-accounts/[id]/edit';
import { useToastStore } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { PAYOUT_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { api, fail, ok } from '@/test/envelope';
import { makePayoutAccount, makeUser } from '@/test/factories/user';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const ROUTES = {
  'account/payout-accounts/new': NewPayoutAccountRoute,
  'account/payout-accounts/[id]/edit': EditPayoutAccountRoute,
  'account/payout-accounts/index': () => <Text>Liste des numéros</Text>,
};

const CHOICE = /^(button|radio)$/;
const ADD = /^Ajouter/;
const EXISTS_MESSAGE =
  ACCOUNT_ERROR_MESSAGES.PAYOUT_ACCOUNT_EXISTS ?? PAYOUT_ERROR_MESSAGES.PAYOUT_ACCOUNT_EXISTS ?? '';

/** POST /users/me/payout-accounts answers with reply; the bodies are kept. */
function createOfApi(reply?: () => Response) {
  const bodies: unknown[] = [];
  server.use(
    http.get(api('/users/me'), () => ok(makeUser({ phone: '+2250707123456' }))),
    http.post(api('/users/me/payout-accounts'), async ({ request }) => {
      const body = (await request.json()) as { operator: string; phone: string };
      bodies.push(body);
      return reply ? reply() : ok({ id: 'payout-new', ...body }, 201);
    }),
  );
  return bodies;
}

async function openNewNumber() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/account/payout-accounts/new' });
  expect(await screen.findByRole(CHOICE, { name: 'Wave' })).toBeOnTheScreen();
  return { user, app };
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

describe('10. My account — NewPayoutAccountScreen', () => {
  describe('adds an operator and an Ivorian number, and says "Numéro ajouté"', () => {
    it.each(['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money'])('offers %s', async (operator) => {
      createOfApi();
      await openNewNumber();

      expect(screen.getByRole(CHOICE, { name: operator })).toBeOnTheScreen();
    });

    it('sends the operator and the number as +225, then says "Numéro ajouté"', async () => {
      const bodies = createOfApi();
      const { user, app } = await openNewNumber();

      await user.press(screen.getByRole(CHOICE, { name: 'Orange Money' }));
      const input = screen.getByPlaceholderText('07 00 00 00 00');
      await user.clear(input);
      await user.type(input, '0505060708');
      await user.press(screen.getByRole('button', { name: ADD }));

      await waitFor(() =>
        expect(bodies).toEqual([{ operator: 'orange', phone: '+2250505060708' }]),
      );
      await expectMessage('Numéro ajouté');
      await waitFor(() => expect(app.getPathname()).not.toBe('/account/payout-accounts/new'));
    });
  });

  describe('refuses a number already registered with a simple message (409)', () => {
    it('shows a simple message, never the server text, and stays on the screen', async () => {
      createOfApi(() =>
        fail(409, 'This payout number is already registered', 'PAYOUT_ACCOUNT_EXISTS'),
      );
      const { user, app } = await openNewNumber();

      await user.press(screen.getByRole(CHOICE, { name: 'Wave' }));
      const input = screen.getByPlaceholderText('07 00 00 00 00');
      await user.clear(input);
      await user.type(input, '0707123456');
      await user.press(screen.getByRole('button', { name: ADD }));

      await expectMessage(EXISTS_MESSAGE);
      expect(screen.queryByText('This payout number is already registered')).not.toBeOnTheScreen();
      expect(app.getPathname()).toBe('/account/payout-accounts/new');
    });
  });
});

describe('10. My account — change a payout number', () => {
  const WAVE = makePayoutAccount({ id: 'payout-wave', operator: 'wave', phone: '+2250707123456' });

  /** PUT /users/me/payout-accounts/:id answers with reply; ids and bodies are kept. */
  function updateOfApi(reply?: () => Response) {
    const calls: { id: string; body: unknown }[] = [];
    server.use(
      http.get(api('/users/me'), () => ok(makeUser({ phone: '+2250101010101' }))),
      http.get(api('/users/me/payout-accounts'), () => ok([WAVE])),
      http.put(api('/users/me/payout-accounts/:id'), async ({ params, request }) => {
        const body = (await request.json()) as { operator: string; phone: string };
        calls.push({ id: String(params.id), body });
        return reply ? reply() : ok({ id: String(params.id), ...body });
      }),
    );
    return calls;
  }

  async function openEdit(id = WAVE.id) {
    const user = userEvent.setup();
    const app = await renderRoutes(ROUTES, { initialUrl: `/account/payout-accounts/${id}/edit` });
    return { user, app };
  }

  it('shows the number filled in, with its operator chosen', async () => {
    updateOfApi();
    await openEdit();

    expect(await screen.findByRole(CHOICE, { name: 'Wave' })).toBeSelected();
    expect(screen.getByText('Modifier le numéro')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('07 00 00 00 00')).toHaveDisplayValue('07 07 12 34 56');
  });

  it('sends the new operator and number on the same id, then says "Numéro modifié"', async () => {
    const calls = updateOfApi();
    const { user, app } = await openEdit();

    await user.press(await screen.findByRole(CHOICE, { name: 'Orange Money' }));
    const input = screen.getByPlaceholderText('07 00 00 00 00');
    await user.clear(input);
    await user.type(input, '0505060708');
    await user.press(screen.getByRole('button', { name: 'Enregistrer' }));

    await waitFor(() =>
      expect(calls).toEqual([
        { id: WAVE.id, body: { operator: 'orange', phone: '+2250505060708' } },
      ]),
    );
    await expectMessage('Numéro modifié');
    await waitFor(() =>
      expect(app.getPathname()).not.toBe(`/account/payout-accounts/${WAVE.id}/edit`),
    );
  });

  it('refuses a number already registered with a simple message', async () => {
    updateOfApi(() =>
      fail(409, 'This payout number is already registered', 'PAYOUT_ACCOUNT_EXISTS'),
    );
    const { user } = await openEdit();

    await user.press(await screen.findByRole('button', { name: 'Enregistrer' }));

    await expectMessage(EXISTS_MESSAGE);
    expect(screen.queryByText('This payout number is already registered')).toBeNull();
  });

  it('says the number no longer exists for an unknown id', async () => {
    updateOfApi();
    await openEdit('payout-unknown');

    expect(await screen.findByText("Ce numéro n'existe plus")).toBeOnTheScreen();
  });
});
