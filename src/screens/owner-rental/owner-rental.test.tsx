import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';
import { Linking } from 'react-native';

import OwnerRentalRoute from '@/app/(private)/owner-rentals/[id]/index';
import type { RentalAsOwnerItemDto } from '@/api/generated/model';
import { formatAmount } from '@/lib/format';
import { api, ok } from '@/test/envelope';
import { makeOwnerRental, makeRentals } from '@/test/factories/rental';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';

const ROUTES = { 'owner-rentals/[id]/index': OwnerRentalRoute };

const KOFFI_PHONE = '+2250101020304';

function literal(text: string): RegExp {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return new RegExp(text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

const APPROVED = makeOwnerRental({
  id: 'rental-koffi',
  status: 'approved',
  request_expires_at: null,
  payment_deadline_at: '2026-11-26T14:00:00.000Z',
  renter: { display_name: 'Yao' },
});

const PAID = makeOwnerRental({
  id: 'rental-koffi',
  status: 'paid',
  request_expires_at: null,
  payment: { id: 'payment-1', reference: 'RK-PAY-0001', status: 'success', paid_at: null },
  renter: { display_name: 'Koffi', phone: KOFFI_PHONE },
});

const IN_PROGRESS = makeOwnerRental({
  ...PAID,
  status: 'in_progress',
  end_date: '2026-11-29T09:00:00.000Z',
  owner_amount: 63750,
  owner_payment: { id: 'owner-payment-1', status: 'success', sent_at: null },
});

/** The owner's rental; "completed" sticks once the API took it (PUT bodies are kept). */
function ownerRentalOfApi(rental: RentalAsOwnerItemDto) {
  let current = rental;
  const statusBodies: { id: string; body: unknown }[] = [];
  server.use(
    http.get(api('/rentals/me'), () => ok(makeRentals({ as_owner: [current] }))),
    http.put(api('/rentals/:id/status'), async ({ params, request }) => {
      const body = (await request.json()) as { status: 'completed' };
      statusBodies.push({ id: String(params.id), body });
      current = { ...current, status: body.status };
      return ok({
        message: 'The rental status has been successfully updated.',
        id: String(params.id),
        status: body.status,
      });
    }),
  );
  return statusBodies;
}

async function openOwnerRental() {
  const user = userEvent.setup();
  await renderRoutes(ROUTES, { initialUrl: '/owner-rentals/rental-koffi' });
  return user;
}

beforeEach(() => {
  setSignedIn();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('8. Answer requests and hand over the keys — OwnerRentalScreen', () => {
  describe('shows the client number with Appeler and WhatsApp only once paid', () => {
    it('shows the number of Koffi once the rental is paid', async () => {
      ownerRentalOfApi(PAID);
      await openOwnerRental();

      expect(await screen.findByText(/01 01 02 03 04/)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: /Appeler/ })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: /WhatsApp/ })).toBeOnTheScreen();
    });

    it('"Appeler" calls the number of Koffi', async () => {
      ownerRentalOfApi(PAID);
      const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      const user = await openOwnerRental();

      await user.press(await screen.findByRole('button', { name: /Appeler/ }));

      expect(openURL).toHaveBeenCalledWith(`tel:${KOFFI_PHONE}`);
    });

    it('"WhatsApp" opens WhatsApp to the number of Koffi', async () => {
      ownerRentalOfApi(PAID);
      jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
      const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      const user = await openOwnerRental();

      await user.press(await screen.findByRole('button', { name: /WhatsApp/ }));

      await waitFor(() => expect(openURL).toHaveBeenCalledTimes(1));
      expect(openURL.mock.calls[0]?.[0]).toMatch(/2250101020304/);
    });

    it('shows no number, no Appeler and no WhatsApp before the rental is paid', async () => {
      ownerRentalOfApi(APPROVED);
      await openOwnerRental();

      expect(await screen.findByText(/Yao/)).toBeOnTheScreen();
      expect(screen.queryByText(/01 01 02 03 04/)).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /Appeler/ })).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /WhatsApp/ })).not.toBeOnTheScreen();
    });
  });

  describe('"La voiture est rendue" completes the rental and says "Location terminée · Koffi a rendu votre voiture. Vous avez déjà reçu vos 63 750 F."', () => {
    it('shows "Koffi a votre voiture" and "La voiture est rendue" during the rental', async () => {
      ownerRentalOfApi(IN_PROGRESS);
      await openOwnerRental();

      expect(await screen.findByText(/Koffi a votre voiture/)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'La voiture est rendue' })).toBeOnTheScreen();
    });

    it('asks "Koffi vous a rendu la voiture ?" first; "Pas encore" sends nothing', async () => {
      const bodies = ownerRentalOfApi(IN_PROGRESS);
      const user = await openOwnerRental();

      await user.press(await screen.findByRole('button', { name: 'La voiture est rendue' }));
      expect(
        await screen.findByRole('header', { name: 'Koffi vous a rendu la voiture ?' }),
      ).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Pas encore' }));

      expect(bodies).toEqual([]);
      expect(screen.getByRole('button', { name: 'La voiture est rendue' })).toBeOnTheScreen();
    });

    it('completes the rental through the API', async () => {
      const bodies = ownerRentalOfApi(IN_PROGRESS);
      const user = await openOwnerRental();

      await user.press(await screen.findByRole('button', { name: 'La voiture est rendue' }));
      await user.press(await screen.findByRole('button', { name: 'Oui, elle est rendue' }));

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(bodies).toEqual([{ id: 'rental-koffi', body: { status: 'completed' } }]);
    });

    it('says "Location terminée · Koffi a rendu votre voiture. Vous avez déjà reçu vos 63 750 F."', async () => {
      ownerRentalOfApi(IN_PROGRESS);
      const user = await openOwnerRental();

      await user.press(await screen.findByRole('button', { name: 'La voiture est rendue' }));
      await user.press(await screen.findByRole('button', { name: 'Oui, elle est rendue' }));

      expect(await screen.findByText(/Location terminée/)).toBeOnTheScreen();
      expect(
        screen.getByText(
          literal(`Koffi a rendu votre voiture. Vous avez déjà reçu vos ${formatAmount(63750)}.`),
        ),
      ).toBeOnTheScreen();
    });

    it('sends one request only when "La voiture est rendue" is touched twice', async () => {
      const bodies = ownerRentalOfApi(IN_PROGRESS);
      const user = await openOwnerRental();

      await user.press(await screen.findByRole('button', { name: 'La voiture est rendue' }));
      const yes = await screen.findByRole('button', { name: 'Oui, elle est rendue' });
      await user.press(yes);
      await user.press(yes);

      expect(await screen.findByText(/Location terminée/)).toBeOnTheScreen();
      expect(bodies).toHaveLength(1);
    });
  });
});
