import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import ApprovedRoute from '@/app/(private)/rentals/[id]/approved';
import type { RentalAsRenterItemDto } from '@/api/generated/model';
import { formatAmount } from '@/lib/format';
import { api, ok } from '@/test/envelope';
import { makeApprovedRenterRental, makeRentals } from '@/test/factories/rental';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const ROUTES = {
  index: () => <Text>Accueil</Text>,
  'rentals/[id]/approved': ApprovedRoute,
  'rentals/[id]/pay': () => <Text>Payer avec</Text>,
};

// RNTL normalises the no-break spaces of formatAmount into plain spaces.
function plain(text: string): string {
  return text.replace(/\s/g, ' ');
}

function rentalOfApi(rental: RentalAsRenterItemDto) {
  server.use(http.get(api('/rentals/me'), () => ok(makeRentals({ as_renter: [rental] }))));
}

async function openDialog(id = 'rental-1') {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: `/rentals/${id}/approved` });
  return { user, router };
}

beforeEach(() => {
  setSignedIn();
});

describe('4. Rent a car — ApprovedDialogScreen', () => {
  describe('says "Kouassi a dit oui ! Payez 25 000 F maintenant pour garder la voiture" with Payer and Plus tard', () => {
    it('shows the first name of the owner and the total of the API', async () => {
      rentalOfApi(makeApprovedRenterRental({ total_price: 25000 }));
      await openDialog();

      expect(await screen.findByText('Kouassi a dit oui !')).toBeOnTheScreen();
      expect(
        screen.getByText(plain(`Payez ${formatAmount(25000)} maintenant pour garder la voiture.`)),
      ).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Payer' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Plus tard' })).toBeOnTheScreen();
    });

    it('takes the name and the amount of this rental', async () => {
      rentalOfApi(
        makeApprovedRenterRental({
          id: 'rental-9',
          total_price: 60000,
          owner: { display_name: 'Ibrahim' },
        }),
      );
      await openDialog('rental-9');

      expect(await screen.findByText('Ibrahim a dit oui !')).toBeOnTheScreen();
      expect(
        screen.getByText(plain(`Payez ${formatAmount(60000)} maintenant pour garder la voiture.`)),
      ).toBeOnTheScreen();
      expect(screen.queryByText(/Kouassi/)).not.toBeOnTheScreen();
    });

    it('"Payer" opens the choice of the payment', async () => {
      rentalOfApi(makeApprovedRenterRental());
      const { user, router } = await openDialog();

      await user.press(await screen.findByRole('button', { name: 'Payer' }));

      await waitFor(() => expect(router.getPathname()).toBe('/rentals/rental-1/pay'));
    });

    it('"Plus tard" closes the window without paying', async () => {
      rentalOfApi(makeApprovedRenterRental());
      const { user, router } = await openDialog();

      await user.press(await screen.findByRole('button', { name: 'Plus tard' }));

      await waitFor(() => expect(router.getPathname()).toBe('/'));
    });
  });
});
