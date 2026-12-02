import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import CodeRoute from '@/app/(private)/rentals/[id]/code';
import type { UserRentalsResponseDto } from '@/api/generated/model';
import { formatPhone } from '@/lib/phone';
import { api, ok } from '@/test/envelope';
import {
  makeApprovedRenterRental,
  makeOwnerRental,
  makePaidRenterRental,
  makeRentals,
} from '@/test/factories/rental';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const requests = trackRequests();

const ROUTES = {
  index: () => <Text>Accueil</Text>,
  'rentals/[id]': () => <Text>Ma location</Text>,
  'rentals/[id]/code': CodeRoute,
};

const OWNER_PHONE = '+2250101020304';
const ADDRESS = 'Rue des Jardins, Cocody, Abidjan';

function rentalsOfApi(rentals: Partial<UserRentalsResponseDto>) {
  server.use(http.get(api('/rentals/me'), () => ok(makeRentals(rentals))));
}

function literal(text: string): RegExp {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

/** The 4 digits, written as one text or one label (the digits may sit in 4 boxes). */
function queryCode(code: string) {
  const spaced = new RegExp(code.split('').join('\\s*'));
  return screen.queryByText(spaced) ?? screen.queryByLabelText(spaced);
}

/** Waits for the rentals of the API, then for the screen to drop the code. */
async function expectNoCodeScreen() {
  await waitFor(() => expect(requestsTo(requests, 'GET', '/rentals/me')).not.toEqual([]));
  await waitFor(() => expect(screen.queryByText(/Montrez ce code/)).not.toBeOnTheScreen());
}

async function openCode(id = 'rental-1') {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: `/rentals/${id}/code` });
  return { user, router };
}

beforeEach(() => {
  setSignedIn();
});

describe('4. Rent a car — ShowCodeScreen', () => {
  describe('shows the 4-digit code, the owner number and the exact address only once paid, and only to the renter', () => {
    it('shows the code of the API once paid', async () => {
      rentalsOfApi({ as_renter: [makePaidRenterRental({ validation_code: '4821' })] });
      await openCode();

      expect(await screen.findByText('Montrez ce code à Kouassi')).toBeOnTheScreen();
      expect(queryCode('4821')).toBeOnTheScreen();
      expect(
        screen.getByText(/Quand vous avez les clés en main\. Jamais par SMS ni WhatsApp\./),
      ).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: "J'ai les clés" })).toBeOnTheScreen();
    });

    it('shows the number of the owner and the exact address once paid', async () => {
      rentalsOfApi({
        as_renter: [
          makePaidRenterRental({
            owner: { display_name: 'Kouassi', phone: OWNER_PHONE },
            pickup: { address: ADDRESS, latitude: 5.3599, longitude: -3.9877 },
          }),
        ],
      });
      await openCode();

      expect(await screen.findByText(literal(formatPhone(OWNER_PHONE)))).toBeOnTheScreen();
      expect(screen.getByText(literal(ADDRESS))).toBeOnTheScreen();
    });

    it('shows the code of this rental, with its owner', async () => {
      rentalsOfApi({
        as_renter: [
          makePaidRenterRental({
            id: 'rental-7',
            validation_code: '9035',
            owner: { display_name: 'Ibrahim', phone: OWNER_PHONE },
          }),
        ],
      });
      await openCode('rental-7');

      expect(await screen.findByText('Montrez ce code à Ibrahim')).toBeOnTheScreen();
      expect(queryCode('9035')).toBeOnTheScreen();
    });

    it('shows no code, number or address before the payment', async () => {
      // Even if a field came back too early, the app waits for "paid".
      rentalsOfApi({
        as_renter: [
          makeApprovedRenterRental({
            validation_code: '4821',
            owner: { display_name: 'Kouassi', phone: OWNER_PHONE },
            pickup: { address: ADDRESS, latitude: 5.3599, longitude: -3.9877 },
          }),
        ],
      });
      await openCode();

      await expectNoCodeScreen();
      expect(queryCode('4821')).not.toBeOnTheScreen();
      expect(screen.queryByText(literal(formatPhone(OWNER_PHONE)))).not.toBeOnTheScreen();
      expect(screen.queryByText(literal(ADDRESS))).not.toBeOnTheScreen();
    });

    it('shows no code to the owner of the car', async () => {
      rentalsOfApi({ as_owner: [makeOwnerRental({ id: 'rental-2', status: 'paid' })] });
      await openCode('rental-2');

      await expectNoCodeScreen();
      expect(queryCode('4821')).not.toBeOnTheScreen();
    });
  });
});
