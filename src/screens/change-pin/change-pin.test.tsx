import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import ChangePinRoute from '@/app/(private)/account/pin';
import { useToastStore } from '@/components/toast';
import { ACCOUNT_ERROR_MESSAGES } from '@/features/account/messages';
import { AUTH_ERROR_MESSAGES } from '@/features/auth/messages';
import { useSessionStore } from '@/features/session/session-store';
import { api, fail, ok } from '@/test/envelope';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const ROUTES = {
  'account/pin': ChangePinRoute,
  'account/index': () => <Text>Mon compte</Text>,
};

const SUCCESS = 'Votre code secret est changé';
// The account may word it its own way; otherwise the sign-in message applies.
const WRONG_PIN_MESSAGE = ACCOUNT_ERROR_MESSAGES.WRONG_PIN ?? AUTH_ERROR_MESSAGES.WRONG_PIN ?? '';

type User = ReturnType<typeof userEvent.setup>;

/** PUT /users/me/pin answers with reply; the bodies are kept. */
function pinOfApi(reply: () => Response) {
  const bodies: unknown[] = [];
  server.use(
    http.put(api('/users/me/pin'), async ({ request }) => {
      bodies.push(await request.json());
      return reply();
    }),
  );
  return bodies;
}

async function typeDigits(user: User, code: string) {
  for (const digit of code) {
    await user.press(screen.getByRole('button', { name: digit }));
  }
}

/** Current code, new code, new code again. */
async function changePin(user: User, current: string, next: string) {
  expect(await screen.findByText('Votre code actuel')).toBeOnTheScreen();
  await typeDigits(user, current);
  expect(await screen.findByText('Votre nouveau code')).toBeOnTheScreen();
  await typeDigits(user, next);
  expect(await screen.findByText(/retap/i)).toBeOnTheScreen();
  await typeDigits(user, next);
}

/** Shown on the screen or in the small message at the bottom. */
async function expectMessage(text: string) {
  await waitFor(() =>
    expect(screen.queryByText(text) !== null || useToastStore.getState().message === text).toBe(
      true,
    ),
  );
}

async function openChangePin() {
  const user = userEvent.setup();
  await renderRoutes(ROUTES, { initialUrl: '/account/pin' });
  return user;
}

beforeEach(() => {
  setSignedIn();
  useToastStore.getState().hide();
});

describe('10. My account — ChangePinScreen', () => {
  describe('refuses a wrong current code with a simple message', () => {
    it('sends the current and the new code to the API', async () => {
      const bodies = pinOfApi(() => ok({ message: 'PIN changed' }));
      const user = await openChangePin();

      await changePin(user, '4825', '7391');

      await waitFor(() => expect(bodies).toEqual([{ current_pin: '4825', new_pin: '7391' }]));
    });

    it('shows a simple message, never the server text, on 401 WRONG_PIN', async () => {
      pinOfApi(() => fail(401, 'Wrong PIN', 'WRONG_PIN'));
      const user = await openChangePin();

      await changePin(user, '0000', '7391');

      await expectMessage(WRONG_PIN_MESSAGE);
      expect(screen.queryByText('Wrong PIN')).not.toBeOnTheScreen();
      expect(screen.queryByText(SUCCESS)).not.toBeOnTheScreen();
      expect(useToastStore.getState().message).not.toBe(SUCCESS);
    });

    it('keeps the session open after a wrong current code', async () => {
      pinOfApi(() => fail(401, 'Wrong PIN', 'WRONG_PIN'));
      const user = await openChangePin();

      await changePin(user, '0000', '7391');

      await expectMessage(WRONG_PIN_MESSAGE);
      expect(useSessionStore.getState().status).toBe('signedIn');
    });
  });

  it('says "Votre code secret est changé" on success', async () => {
    pinOfApi(() => ok({ message: 'PIN changed' }));
    const user = await openChangePin();

    await changePin(user, '4825', '7391');

    await expectMessage(SUCCESS);
  });
});
