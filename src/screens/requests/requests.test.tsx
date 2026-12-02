import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import RequestsRoute from '@/app/(private)/requests/index';
import type { RentalAsOwnerItemDto } from '@/api/generated/model';
import { useToastStore } from '@/components/toast';
import { formatAmount, formatShortDate } from '@/lib/format';
import { api, ok } from '@/test/envelope';
import { makeOwnerRental, makeRentals } from '@/test/factories/rental';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';

const requests = trackRequests();

const ROUTES = { 'requests/index': RequestsRoute };

function literal(text: string): RegExp {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return new RegExp(text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

const KOFFI = makeOwnerRental({
  id: 'rental-koffi',
  renter: { display_name: 'Koffi' },
  start_date: '2026-11-28T09:00:00.000Z',
  end_date: '2026-12-01T09:00:00.000Z',
  owner_amount: 63750,
});
const AYA = makeOwnerRental({
  id: 'rental-aya',
  renter: { display_name: 'Aya' },
  start_date: '2026-12-03T09:00:00.000Z',
  end_date: '2026-12-07T09:00:00.000Z',
  days: 4,
  total_price: 100000,
  platform_fee: 15000,
  owner_amount: 85000,
});
const MARC = makeOwnerRental({
  id: 'rental-marc',
  renter: { display_name: 'Marc' },
  start_date: '2026-12-10T09:00:00.000Z',
  end_date: '2026-12-11T09:00:00.000Z',
  days: 1,
  total_price: 25000,
  platform_fee: 3750,
  owner_amount: 21250,
});
// Already accepted: not a request to answer any more.
const PAID = makeOwnerRental({
  id: 'rental-paid',
  status: 'paid',
  renter: { display_name: 'Ibrahim', phone: '+2250101020304' },
  owner_amount: 120000,
});

/** The owner's rentals; an answered request leaves the pending ones (PUT bodies are kept). */
function ownerRentalsOfApi(ownerRentals: RentalAsOwnerItemDto[]) {
  let current = ownerRentals;
  const statusBodies: { id: string; body: unknown }[] = [];
  server.use(
    http.get(api('/rentals/me'), () => ok(makeRentals({ as_owner: current }))),
    http.put(api('/rentals/:id/status'), async ({ params, request }) => {
      const body = (await request.json()) as { status: 'approved' | 'rejected' };
      statusBodies.push({ id: String(params.id), body });
      current = current.map((rental) =>
        rental.id === params.id ? { ...rental, status: body.status } : rental,
      );
      return ok({
        message: 'The rental status has been successfully updated.',
        id: String(params.id),
        status: body.status,
      });
    }),
  );
  return statusBodies;
}

async function openRequests() {
  const user = userEvent.setup();
  await renderRoutes(ROUTES, { initialUrl: '/requests' });
  await screen.findByText('Koffi');
  return user;
}

beforeEach(() => {
  setSignedIn();
  useToastStore.getState().hide();
});

describe('8. Answer requests and hand over the keys — RequestsScreen', () => {
  describe('sorts the requests by owner_amount, biggest first, with first name, dates, "✕" and "Oui"', () => {
    it('puts the request that brings the owner the most first (owner_amount of the API)', async () => {
      ownerRentalsOfApi([KOFFI, MARC, AYA]);
      await openRequests();

      const names = screen.getAllByText(/^(Aya|Koffi|Marc)$/).map((node) => node.props.children);
      expect(names).toEqual(['Aya', 'Koffi', 'Marc']);
    });

    it('shows what the owner receives on each row, from the API', async () => {
      ownerRentalsOfApi([KOFFI, MARC, AYA]);
      await openRequests();

      expect(screen.getByText(literal(formatAmount(85000)))).toBeOnTheScreen();
      expect(screen.getByText(literal(formatAmount(63750)))).toBeOnTheScreen();
      expect(screen.getByText(literal(formatAmount(21250)))).toBeOnTheScreen();
    });

    it('shows the dates of each request', async () => {
      ownerRentalsOfApi([KOFFI, AYA]);
      await openRequests();

      expect(screen.getByText(literal(formatShortDate(KOFFI.start_date)))).toBeOnTheScreen();
      expect(screen.getByText(literal(formatShortDate(AYA.start_date)))).toBeOnTheScreen();
    });

    it('gives each request a "✕" and a "Oui"', async () => {
      ownerRentalsOfApi([KOFFI, MARC, AYA]);
      await openRequests();

      expect(screen.getAllByText('✕')).toHaveLength(3);
      expect(screen.getAllByRole('button', { name: 'Oui' })).toHaveLength(3);
    });

    it('lists only the requests waiting for an answer', async () => {
      ownerRentalsOfApi([KOFFI, PAID]);
      await openRequests();

      expect(screen.queryByText('Ibrahim')).not.toBeOnTheScreen();
      expect(screen.getAllByRole('button', { name: 'Oui' })).toHaveLength(1);
    });
  });

  describe('asks to confirm, then answers without a reason; the row leaves with a toast', () => {
    async function confirm(user: ReturnType<typeof userEvent.setup>, label: string) {
      await user.press(await screen.findByRole('button', { name: label }));
    }

    it(`"Oui" asks "Accepter la demande d'Aya ?" before sending anything`, async () => {
      const bodies = ownerRentalsOfApi([KOFFI, AYA]);
      const user = await openRequests();

      await user.press(screen.getAllByRole('button', { name: 'Oui' })[0]!);

      expect(
        await screen.findByRole('header', { name: "Accepter la demande d'Aya ?" }),
      ).toBeOnTheScreen();
      expect(bodies).toEqual([]);
    });

    it(`"Oui, accepter" accepts without a reason, removes the row and says "Demande d'Aya acceptée"`, async () => {
      const bodies = ownerRentalsOfApi([KOFFI, AYA]);
      const user = await openRequests();

      await user.press(screen.getAllByRole('button', { name: 'Oui' })[0]!);
      await confirm(user, 'Oui, accepter');

      await waitFor(() => expect(screen.queryByText('Aya')).not.toBeOnTheScreen());
      expect(screen.getByText('Koffi')).toBeOnTheScreen();
      expect(bodies).toEqual([{ id: 'rental-aya', body: { status: 'approved' } }]);
      expect(screen.queryByRole('textbox')).not.toBeOnTheScreen();
      expect(useToastStore.getState().message).toBe("Demande d'Aya acceptée");
    });

    it('"Annuler" closes the confirmation and keeps the request', async () => {
      const bodies = ownerRentalsOfApi([KOFFI, AYA]);
      const user = await openRequests();

      await user.press(screen.getAllByRole('button', { name: 'Oui' })[0]!);
      await confirm(user, 'Annuler');

      expect(screen.getByText('Aya')).toBeOnTheScreen();
      expect(bodies).toEqual([]);
    });

    it('"✕" asks to confirm, then refuses and says "Demande de Koffi refusée"', async () => {
      const bodies = ownerRentalsOfApi([KOFFI, AYA]);
      const user = await openRequests();

      await user.press(screen.getAllByText('✕')[1]!);
      expect(
        await screen.findByRole('header', { name: 'Refuser la demande de Koffi ?' }),
      ).toBeOnTheScreen();
      await confirm(user, 'Oui, refuser');

      await waitFor(() => expect(screen.queryByText('Koffi')).not.toBeOnTheScreen());
      expect(screen.getByText('Aya')).toBeOnTheScreen();
      expect(bodies).toEqual([{ id: 'rental-koffi', body: { status: 'rejected' } }]);
      expect(useToastStore.getState().message).toBe('Demande de Koffi refusée');
    });

    it('sends one answer only when "Oui, accepter" is touched twice', async () => {
      ownerRentalsOfApi([KOFFI]);
      const user = await openRequests();

      await user.press(screen.getByRole('button', { name: 'Oui' }));
      const yes = await screen.findByRole('button', { name: 'Oui, accepter' });
      await user.press(yes);
      await user.press(yes);

      expect(await screen.findByText('Tout est répondu')).toBeOnTheScreen();
      expect(requestsTo(requests, 'PUT', '/rentals/rental-koffi/status').length).toBe(1);
    });
  });

  it('says "Tout est répondu" when everything is answered', async () => {
    ownerRentalsOfApi([AYA]);
    const user = userEvent.setup();
    await renderRoutes(ROUTES, { initialUrl: '/requests' });

    await user.press(await screen.findByRole('button', { name: 'Oui' }));
    await user.press(await screen.findByRole('button', { name: 'Oui, accepter' }));

    expect(await screen.findByText('Tout est répondu')).toBeOnTheScreen();
  });

  it('says "Tout est répondu" when no request is waiting', async () => {
    ownerRentalsOfApi([PAID]);
    await renderRoutes(ROUTES, { initialUrl: '/requests' });

    expect(await screen.findByText('Tout est répondu')).toBeOnTheScreen();
  });

  it('sends the answer to the API, which tells the client', async () => {
    ownerRentalsOfApi([KOFFI]);
    const user = await openRequests();

    await user.press(screen.getByRole('button', { name: 'Oui' }));
    await user.press(await screen.findByRole('button', { name: 'Oui, accepter' }));

    expect(await screen.findByText('Tout est répondu')).toBeOnTheScreen();
    expect(requestsTo(requests, 'PUT', '/rentals/rental-koffi/status')).toHaveLength(1);
  });
});
