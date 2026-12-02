import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import IdentityRoute from '@/app/(private)/account/identity';
import type { UserMeResponseDto } from '@/api/generated/model';
import type { PickedImage } from '@/features/images/compress-image';
import { api, ok } from '@/test/envelope';
import { makeCompany, makeUser } from '@/test/factories/user';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

jest.mock('@/features/images/compress-image', () => ({
  IMAGE_MAX_SIZE: 1600,
  IMAGE_QUALITY: 0.7,
  pickAndCompressImage: jest.fn(),
  pickPhoto: jest.fn(),
}));

const Images = jest.requireMock<{ pickAndCompressImage: jest.Mock; pickPhoto: jest.Mock }>(
  '@/features/images/compress-image',
);

const ROUTES = {
  'account/identity': IdentityRoute,
  'account/index': () => <Text>Mon compte</Text>,
};

const ONLY_GOO = 'Seul GoO la voit, pour vérifier votre compte. Les clients ne la voient jamais.';

type SentForm = { fields: string[]; rccm: string | null };

function picked(name: string): PickedImage {
  return { uri: `file:///cache/${name}`, name, type: 'image/jpeg' };
}

/** GET /users/me answers this user; the fields of each PUT /users/me form are kept. */
function apiWith(me: UserMeResponseDto) {
  const sent: SentForm[] = [];
  server.use(
    http.get(api('/users/me'), () => ok(me)),
    http.put(api('/users/me'), async ({ request }) => {
      const form = await request.formData();
      // Node's FormData (MSW) is not the React Native type the app compiles against.
      const fields = form as unknown as {
        keys: () => IterableIterator<string>;
        get: (name: string) => unknown;
      };
      const rccm = fields.get('rccm');
      sent.push({
        fields: [...fields.keys()].sort(),
        rccm: typeof rccm === 'string' ? rccm : null,
      });
      return ok({ id: me.id, picture: null, rccm: null, rccm_document: null });
    }),
  );
  return sent;
}

async function openIdentity() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/account/identity' });
  return { user, app };
}

beforeEach(() => {
  jest.clearAllMocks();
  Images.pickPhoto.mockImplementation(async () => picked('document.jpg'));
  setSignedIn();
});

describe('10. My account — IdentityScreen', () => {
  describe('asks for front and back, with "Seul GoO la voit. Les clients ne la voient jamais."', () => {
    it('asks a person for the front and the back, and says only GoO sees it', async () => {
      apiWith(makeUser({ identity_status: 'missing' }));
      await openIdentity();

      expect(await screen.findByRole('button', { name: /Recto/ })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: /Verso/ })).toBeOnTheScreen();
      expect(screen.getByText(new RegExp(ONLY_GOO.replace(/\./g, '\\.')))).toBeOnTheScreen();
    });

    it('keeps "Envoyer" grey until both sides are taken', async () => {
      apiWith(makeUser({ identity_status: 'missing' }));
      const { user } = await openIdentity();

      await user.press(await screen.findByRole('button', { name: /Recto/ }));

      expect(screen.getByRole('button', { name: 'Envoyer' })).toBeDisabled();
    });

    it('sends the front and the back to the API', async () => {
      const sent = apiWith(makeUser({ identity_status: 'missing' }));
      const { user } = await openIdentity();

      await user.press(await screen.findByRole('button', { name: /Recto/ }));
      await user.press(screen.getByRole('button', { name: /Verso/ }));
      await user.press(screen.getByRole('button', { name: 'Envoyer' }));

      await waitFor(() =>
        expect(sent).toEqual([
          { fields: ['identity_document_back', 'identity_document_front'], rccm: null },
        ]),
      );
    });
  });

  describe('lets a company give the RCCM number and the photo of the register, both optional (D-014)', () => {
    const COMPANY = makeCompany({ company_name: 'Babi Location', rccm_status: 'missing' });

    it('asks a company for the RCCM number and the photo of the register, not for an ID', async () => {
      apiWith(COMPANY);
      await openIdentity();

      expect(await screen.findByLabelText('Numéro RCCM')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: /Photo du registre/ })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /Recto/ })).not.toBeOnTheScreen();
    });

    it('sends the RCCM number alone, without the photo', async () => {
      const sent = apiWith(COMPANY);
      const { user } = await openIdentity();

      await user.type(await screen.findByLabelText('Numéro RCCM'), 'CI-ABJ-2026-B-12345');
      await user.press(screen.getByRole('button', { name: 'Envoyer' }));

      await waitFor(() =>
        expect(sent).toEqual([{ fields: ['rccm'], rccm: 'CI-ABJ-2026-B-12345' }]),
      );
    });

    it('sends the photo of the register alone, without the number', async () => {
      const sent = apiWith(COMPANY);
      const { user } = await openIdentity();

      await user.press(await screen.findByRole('button', { name: /Photo du registre/ }));
      await user.press(screen.getByRole('button', { name: 'Envoyer' }));

      await waitFor(() => expect(sent).toEqual([{ fields: ['rccm_document'], rccm: null }]));
    });

    it('sends the number and the photo together', async () => {
      const sent = apiWith(COMPANY);
      const { user } = await openIdentity();

      await user.type(await screen.findByLabelText('Numéro RCCM'), 'CI-ABJ-2026-B-12345');
      await user.press(screen.getByRole('button', { name: /Photo du registre/ }));
      await user.press(screen.getByRole('button', { name: 'Envoyer' }));

      await waitFor(() =>
        expect(sent).toEqual([{ fields: ['rccm', 'rccm_document'], rccm: 'CI-ABJ-2026-B-12345' }]),
      );
    });
  });
});
