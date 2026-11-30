import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import EarningRoute from '@/app/(private)/earnings/[id]';
import type { OwnerPaymentItemDto } from '@/api/generated/model';
import { formatAmount } from '@/lib/format';
import { sharePdf } from '@/lib/share-file';
import { api, fail, ok } from '@/test/envelope';
import { makeOwnerPayment, makeOwnerPayments } from '@/test/factories/payment';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';

// The share sheet of the phone (expo-file-system + expo-sharing) is native.
jest.mock('@/lib/share-file', () => ({ sharePdf: jest.fn(() => Promise.resolve()) }));

const mockSharePdf = jest.mocked(sharePdf);

const requests = trackRequests();

const ROUTES = { 'earnings/[id]': EarningRoute };

function literal(text: string): RegExp {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return new RegExp(text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

// openapi.json types reference and sent_at as objects; the API sends strings (F6, D-017).
const asApiText = (text: string) => text as unknown as OwnerPaymentItemDto['reference'];

// D-039: with a driver the client pays 40 000 F, GoO keeps 4 500 F, the owner receives 35 500 F.
// 4 500 F is not 15 % of 40 000 F: the screen can only show it by reading the API.
const WITH_DRIVER = makeOwnerPayment({
  id: 'owner-payment-9',
  reference: asApiText('RK-PAY-0009'),
  status: 'success',
  sent_at: asApiText('2026-11-24T09:05:00.000Z'),
  amount: 35500,
  rental_total_price: 40000,
  platform_fee: 4500,
  renter_first_name: 'Koffi',
});

function earningOfApi(earning: OwnerPaymentItemDto) {
  server.use(
    http.get(api('/payments/owner'), () => ok(makeOwnerPayments({ payments: [earning] }))),
  );
}

async function openEarning(id = 'owner-payment-9') {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: `/earnings/${id}` });
  return { user, app };
}

function downloadButton() {
  return screen.findByRole('button', { name: 'Télécharger le reçu' });
}

beforeEach(() => {
  setSignedIn();
});

describe('9. My earnings — EarningDetailScreen', () => {
  describe('shows "Le client a payé / Frais GoO (15 % du prix sans chauffeur) / Vous recevez" from the API (Q4)', () => {
    it('shows what the client paid, from rental_total_price', async () => {
      earningOfApi(WITH_DRIVER);
      await openEarning();

      expect(await screen.findByText('Le client a payé')).toBeOnTheScreen();
      expect(screen.getByText(literal(formatAmount(40000)))).toBeOnTheScreen();
    });

    it('shows "Frais GoO (15 % du prix sans chauffeur)" with platform_fee', async () => {
      earningOfApi(WITH_DRIVER);
      await openEarning();

      expect(
        await screen.findByText(literal('Frais GoO (15 % du prix sans chauffeur)')),
      ).toBeOnTheScreen();
      expect(screen.getByText(literal(formatAmount(4500)))).toBeOnTheScreen();
      // 15 % of 40 000 F would be 6 000 F: never computed here.
      expect(screen.queryByText(literal(formatAmount(6000)))).not.toBeOnTheScreen();
    });

    it('shows "Vous recevez" with the amount of the API', async () => {
      earningOfApi(WITH_DRIVER);
      await openEarning();

      expect(await screen.findByText('Vous recevez')).toBeOnTheScreen();
      expect(screen.getAllByText(literal(formatAmount(35500))).length).toBeGreaterThan(0);
      // 40 000 F × 0,85 would be 34 000 F: never computed here.
      expect(screen.queryByText(literal(formatAmount(34000)))).not.toBeOnTheScreen();
    });

    it('shows the client and the car', async () => {
      earningOfApi(WITH_DRIVER);
      await openEarning();

      expect(await screen.findByText(/Koffi/)).toBeOnTheScreen();
      expect(screen.getByText(/Toyota Corolla/)).toBeOnTheScreen();
    });

    it('never uses the words "reversement" nor "commission" (D-016)', async () => {
      earningOfApi(WITH_DRIVER);
      await openEarning();

      await screen.findByText('Vous recevez');
      expect(screen.queryByText(/reversement/i)).not.toBeOnTheScreen();
      expect(screen.queryByText(/commission/i)).not.toBeOnTheScreen();
    });
  });

  describe('shows the receipt number and "Télécharger le reçu"', () => {
    it('shows the reference as the receipt number (D-017)', async () => {
      earningOfApi(WITH_DRIVER);
      await openEarning();

      expect(await screen.findByText(/RK-PAY-0009/)).toBeOnTheScreen();
      expect(screen.getByText(/N° de reçu/)).toBeOnTheScreen();
    });

    it('offers "Télécharger le reçu" once the money is sent', async () => {
      earningOfApi(WITH_DRIVER);
      await openEarning();

      expect(await downloadButton()).toBeOnTheScreen();
    });

    it('offers no receipt while the money is not sent yet (F6: 409 before)', async () => {
      earningOfApi(makeOwnerPayment({ id: 'owner-payment-9', status: 'pending', reference: null }));
      await openEarning();

      expect(await screen.findByText('Vous recevez')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Télécharger le reçu' })).not.toBeOnTheScreen();
    });

    it('shows a message and "Réessayer" when the download fails, and shares nothing', async () => {
      server.use(
        http.get(api('/payments/owner/:id/receipt'), () => fail(500, 'Internal server error')),
      );
      earningOfApi(WITH_DRIVER);
      const { user } = await openEarning();

      await user.press(await downloadButton());

      expect(await screen.findByRole('alert')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Réessayer' })).toBeOnTheScreen();
      expect(mockSharePdf).not.toHaveBeenCalled();
    });
  });

  describe('downloads a company receipt that shows the company name and the RCCM (D-018)', () => {
    // The PDF, with the company name and the RCCM, is made by the API (F6): the app downloads
    // the owner receipt of this earning and hands it over as it is.
    it('downloads the owner receipt of this earning from the API', async () => {
      earningOfApi(WITH_DRIVER);
      const { user } = await openEarning();

      await user.press(await downloadButton());

      await waitFor(() =>
        expect(requestsTo(requests, 'GET', '/payments/owner/owner-payment-9/receipt')).toHaveLength(
          1,
        ),
      );
      expect(requestsTo(requests, 'GET', '/payments/owner-payment-9/receipt')).toHaveLength(0);
    });

    it('opens the share sheet with the PDF of the API, named after the reference', async () => {
      earningOfApi(WITH_DRIVER);
      const { user } = await openEarning();

      await user.press(await downloadButton());

      await waitFor(() => expect(mockSharePdf).toHaveBeenCalledTimes(1));
      const [fileName, file] = mockSharePdf.mock.calls[0] ?? [];
      expect(fileName).toBe('receipt-RK-PAY-0009.pdf');
      expect(file).toBeInstanceOf(Blob);
    });
  });

  describe('handles the states of the data', () => {
    it('shows a message and "Réessayer" when the earning cannot load', async () => {
      server.use(http.get(api('/payments/owner'), () => fail(500, 'Internal server error')));
      await openEarning();

      expect(await screen.findByRole('alert')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Réessayer' })).toBeOnTheScreen();
    });
  });
});
